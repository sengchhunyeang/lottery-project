import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { SEED_SETTINGS } from '../data/seed';
import { api, ApiError, type Bootstrap, type ProductInput, type TelegramMessageType, type TelegramReport } from '../lib/api';
import type {
  AdminSession,
  CartItem,
  Category,
  ContactInquiry,
  Customer,
  Expense,
  Order,
  OrderStatus,
  PaymentMethod,
  Product,
  ShopSettings,
  StaffUser,
  StockMovement,
  UserRole,
} from '../types';

// Data lives in Neon Postgres behind /api. This browser keeps only the cart
// and the codes of orders it placed (for "track my order").
const CART_KEY = 'chaphouy_cart_v1';
const MY_ORDERS_KEY = 'chaphouy_my_orders_v1';
const STAFF_REFRESH_MS = 30_000; // staff see new orders without reloading

export interface ToastItem {
  id: string;
  message: string;
  tone: 'success' | 'info' | 'error';
}

// loading: first fetch in flight · online: data from the server · offline: server unreachable
export type SyncStatus = 'loading' | 'online' | 'offline';

interface ServerState {
  settings: ShopSettings;
  categories: Category[];
  products: Product[];
  orders: Order[];
  customers: Customer[];
  expenses: Expense[];
  stockMovements: StockMovement[];
  staff: StaffUser[];
  inquiries: ContactInquiry[];
  adminSession: AdminSession | null;
}

interface PlaceOrderInput {
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  note: string;
  paymentMethod: PaymentMethod;
}

interface StoreContextValue extends ServerState {
  cart: CartItem[];
  syncStatus: SyncStatus;
  /** True once the first load finished (session known). */
  ready: boolean;
  toasts: ToastItem[];
  dismissToast: (id: string) => void;
  notify: (message: string, tone?: ToastItem['tone']) => void;
  refresh: () => Promise<void>;
  // Cart (this browser)
  addToCart: (productId: string, quantity?: number, spiceOption?: string) => void;
  updateCartQuantity: (productId: string, spiceOption: string, quantity: number) => void;
  removeFromCart: (productId: string, spiceOption: string) => void;
  clearCart: () => void;
  // Public
  placeOrder: (input: PlaceOrderInput) => Promise<Order | null>;
  submitInquiry: (input: Omit<ContactInquiry, 'id' | 'createdAt'>) => Promise<boolean>;
  myOrderCodes: string[];
  // Staff sign-in
  loginAdmin: (email: string, password: string) => Promise<boolean>;
  logoutAdmin: () => Promise<void>;
  // Back office (each resolves to true on success)
  addProduct: (product: ProductInput) => Promise<Product | null>;
  updateProduct: (id: string, updates: Partial<ProductInput>) => Promise<boolean>;
  deleteProduct: (id: string) => Promise<boolean>;
  addCategory: (cat: Omit<Category, 'id' | 'createdAt'>) => Promise<boolean>;
  updateCategory: (id: string, updates: Partial<Omit<Category, 'id' | 'createdAt'>>) => Promise<boolean>;
  deleteCategory: (id: string) => Promise<boolean>;
  adjustStock: (productId: string, delta: number, reason: string) => Promise<boolean>;
  updateOrderStatus: (orderId: string, status: OrderStatus) => Promise<boolean>;
  addCustomer: (input: Omit<Customer, 'id' | 'createdAt'>) => Promise<boolean>;
  addExpense: (input: Omit<Expense, 'id' | 'createdBy'>) => Promise<boolean>;
  deleteExpense: (id: string) => Promise<boolean>;
  addStaff: (input: { name: string; email: string; phone: string; role: UserRole; active: boolean; password: string }) => Promise<boolean>;
  updateStaff: (id: string, updates: Partial<{ name: string; phone: string; role: UserRole; active: boolean; password: string }>) => Promise<boolean>;
  deleteStaff: (id: string) => Promise<boolean>;
  updateSettings: (updates: Partial<ShopSettings>) => Promise<boolean>;
  resetDemoData: () => Promise<boolean>;
  // Telegram (bot token lives on the server)
  sendTelegram: (type: TelegramMessageType) => Promise<boolean>;
}

const EMPTY: ServerState = {
  settings: SEED_SETTINGS,
  categories: [],
  products: [],
  orders: [],
  customers: [],
  expenses: [],
  stockMovements: [],
  staff: [],
  inquiries: [],
  adminSession: null,
};

function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeLocal(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // storage full or blocked: the cart just won't survive a reload
  }
}

function fromBootstrap(b: Bootstrap): ServerState {
  return {
    settings: { ...SEED_SETTINGS, ...(b.settings ?? {}) },
    categories: b.categories,
    products: b.products,
    orders: b.orders ?? [],
    customers: b.customers ?? [],
    expenses: b.expenses ?? [],
    stockMovements: b.stockMovements ?? [],
    staff: b.staff ?? [],
    inquiries: b.inquiries ?? [],
    adminSession: b.session,
  };
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [server, setServer] = useState<ServerState>(EMPTY);
  const [cart, setCart] = useState<CartItem[]>(() => readLocal<CartItem[]>(CART_KEY, []));
  const [myOrderCodes, setMyOrderCodes] = useState<string[]>(() => readLocal<string[]>(MY_ORDERS_KEY, []));
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('loading');
  const [ready, setReady] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => writeLocal(CART_KEY, cart), [cart]);
  useEffect(() => writeLocal(MY_ORDERS_KEY, myOrderCodes), [myOrderCodes]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback((message: string, tone: ToastItem['tone'] = 'success') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  // ---- loading -----------------------------------------------------------
  const loading = useRef<Promise<void> | null>(null);
  const refresh = useCallback(() => {
    // Calls made while a load is running share it.
    loading.current ??= api
      .bootstrap()
      .then((b) => {
        const next = fromBootstrap(b);
        setServer(next);
        // Drop cart lines for products that are gone or no longer sold, and
        // fix a spice level the product no longer offers.
        setCart((prev) =>
          prev.flatMap((c) => {
            const p = next.products.find((x) => x.id === c.productId && x.active);
            if (!p) return [];
            if (p.spiceOptions.length > 0 && !p.spiceOptions.includes(c.spiceOption)) {
              return [{ ...c, spiceOption: p.spiceOptions[0] }];
            }
            return [c];
          })
        );
        setSyncStatus('online');
      })
      .catch((err) => {
        console.warn('[store] load failed', err);
        setSyncStatus('offline');
      })
      .finally(() => {
        loading.current = null;
        setReady(true);
      });
    return loading.current;
  }, []);

  useEffect(() => {
    void refresh();
    const onVisible = () => {
      if (document.visibilityState === 'visible') void refresh();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [refresh]);

  const isStaff = Boolean(server.adminSession);
  useEffect(() => {
    if (!isStaff) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') void refresh();
    }, STAFF_REFRESH_MS);
    return () => window.clearInterval(timer);
  }, [isStaff, refresh]);

  // Stock changes report the low-stock alerts they sent. The change itself
  // already succeeded; a Telegram failure only gets a toast and a log line.
  const reportTelegram = useCallback((t: TelegramReport | undefined) => {
    if (!t) return;
    if (t.failed > 0) {
      console.error('[telegram] stock alert failed:', t.error);
      notify(`ផ្ញើការជូនដំណឹង Telegram មិនបាន: ${t.error ?? ''}`, 'error');
    } else if (t.sent > 0) {
      notify(`📨 បានផ្ញើការជូនដំណឹងស្តុកទៅ Telegram (${t.sent})`, 'info');
    }
  }, [notify]);

  // Runs a server change; on success reloads the data and shows `message`.
  // On failure shows the server's (Khmer) error and resolves to null.
  const run = useCallback(async <T,>(fn: () => Promise<T>, message?: string, tone: ToastItem['tone'] = 'success'): Promise<T | null> => {
    try {
      const result = await fn();
      await refresh();
      if (message) notify(message, tone);
      reportTelegram((result as { telegram?: TelegramReport } | null)?.telegram);
      return result;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      notify(msg, 'error');
      if (err instanceof ApiError && err.status === 401) void refresh(); // session expired
      return null;
    }
  }, [notify, refresh, reportTelegram]);

  // ---- cart (this browser only) -----------------------------------------
  const addToCart = useCallback((productId: string, quantity = 1, spiceOption?: string) => {
    const product = server.products.find((p) => p.id === productId);
    if (!product || product.stock <= 0) return;
    const chosenSpice = spiceOption || product.spiceOptions[0] || 'ធម្មតា';
    setCart((prev) => {
      const idx = prev.findIndex((i) => i.productId === productId && i.spiceOption === chosenSpice);
      const next = [...prev];
      if (idx >= 0) {
        next[idx] = { ...next[idx], quantity: Math.min(product.stock, next[idx].quantity + quantity) };
      } else {
        next.push({ productId, quantity: Math.min(product.stock, Math.max(1, quantity)), spiceOption: chosenSpice });
      }
      return next;
    });
    notify('បានបន្ថែមចូលរទេះទិញរួចរាល់');
  }, [server.products, notify]);

  const updateCartQuantity = useCallback((productId: string, spiceOption: string, quantity: number) => {
    const maxStock = server.products.find((p) => p.id === productId)?.stock ?? 99;
    setCart((prev) =>
      quantity <= 0
        ? prev.filter((i) => !(i.productId === productId && i.spiceOption === spiceOption))
        : prev.map((i) =>
            i.productId === productId && i.spiceOption === spiceOption
              ? { ...i, quantity: Math.min(maxStock, quantity) }
              : i
          )
    );
  }, [server.products]);

  const removeFromCart = useCallback((productId: string, spiceOption: string) => {
    setCart((prev) => prev.filter((i) => !(i.productId === productId && i.spiceOption === spiceOption)));
    notify('បានដកផលិតផលចេញពីរទេះ', 'info');
  }, [notify]);

  const clearCart = useCallback(() => setCart([]), []);

  // ---- public ------------------------------------------------------------
  const placeOrder = useCallback(async (input: PlaceOrderInput): Promise<Order | null> => {
    if (cart.length === 0) return null;
    const result = await run(
      () => api.placeOrder({ ...input, items: cart.map(({ productId, quantity, spiceOption }) => ({ productId, quantity, spiceOption })) }),
      'បានបញ្ជាក់ការបញ្ជាទិញដោយជោគជ័យ'
    );
    if (!result) return null;
    const order = result.order;
    setCart([]);
    setMyOrderCodes((prev) => [order.code, ...prev.filter((c) => c !== order.code)].slice(0, 20));
    // Shoppers don't load the order list; keep their own order for the success page.
    setServer((prev) => (prev.orders.some((o) => o.id === order.id) ? prev : { ...prev, orders: [order, ...prev.orders] }));
    return order;
  }, [cart, run]);

  const submitInquiry = useCallback(async (input: Omit<ContactInquiry, 'id' | 'createdAt'>) => {
    const r = await run(() => api.createInquiry(input), 'បានផ្ញើសារទំនាក់ទំនងរួចរាល់! ក្រុមការងារនឹងឆ្លើយតបឆាប់ៗ។');
    return r !== null;
  }, [run]);

  // ---- staff sign-in -------------------------------------------------------
  const loginAdmin = useCallback(async (email: string, password: string) => {
    const r = await run(() => api.login(email, password), 'ចូលប្រើប្រព័ន្ធអ្នកលក់បានជោគជ័យ');
    return r !== null;
  }, [run]);

  const logoutAdmin = useCallback(async () => {
    await run(() => api.logout(), 'បានចាកចេញពីប្រព័ន្ធអ្នកលក់', 'info');
  }, [run]);

  // ---- back office ---------------------------------------------------------
  const ok = (r: unknown) => r !== null;

  const addProduct = useCallback(async (p: ProductInput) => {
    const r = await run(() => api.createProduct(p), 'បានបន្ថែមផលិតផលថ្មីរួចរាល់');
    return r ? r.product : null;
  }, [run]);
  const updateProduct = useCallback(async (id: string, p: Partial<ProductInput>) =>
    ok(await run(() => api.updateProduct(id, p), 'បានរក្សាទុកការកែប្រែផលិតផល')), [run]);
  const deleteProduct = useCallback(async (id: string) => {
    const done = ok(await run(() => api.deleteProduct(id), 'បានលុបផលិតផលចេញពីបញ្ជី', 'info'));
    if (done) setCart((prev) => prev.filter((c) => c.productId !== id));
    return done;
  }, [run]);

  const addCategory = useCallback(async (c: Omit<Category, 'id' | 'createdAt'>) =>
    ok(await run(() => api.createCategory(c), 'បានបន្ថែមប្រភេទផលិតផលថ្មី')), [run]);
  const updateCategory = useCallback(async (id: string, c: Partial<Omit<Category, 'id' | 'createdAt'>>) =>
    ok(await run(() => api.updateCategory(id, c), 'បានកែប្រែប្រភេទផលិតផល')), [run]);
  const deleteCategory = useCallback(async (id: string) =>
    ok(await run(() => api.deleteCategory(id), 'បានលុបប្រភេទផលិតផល', 'info')), [run]);

  const adjustStock = useCallback(async (productId: string, delta: number, reason: string) =>
    ok(await run(() => api.adjustStock(productId, delta, reason), 'បានធ្វើបច្ចុប្បន្នភាពចំនួនស្តុក')), [run]);

  const updateOrderStatus = useCallback(async (orderId: string, status: OrderStatus) =>
    ok(await run(() => api.setOrderStatus(orderId, status), 'បានប្តូរស្ថានភាពការបញ្ជាទិញរួចរាល់')), [run]);

  const addCustomer = useCallback(async (c: Omit<Customer, 'id' | 'createdAt'>) =>
    ok(await run(() => api.createCustomer(c), 'បានបន្ថែមអតិថិជនថ្មី')), [run]);

  const addExpense = useCallback(async (e: Omit<Expense, 'id' | 'createdBy'>) =>
    ok(await run(() => api.createExpense(e), 'បានកត់ត្រាចំណាយថ្មីរួចរាល់')), [run]);
  const deleteExpense = useCallback(async (id: string) =>
    ok(await run(() => api.deleteExpense(id), 'បានលុបកំណត់ត្រាចំណាយ', 'info')), [run]);

  const addStaff = useCallback(async (s: Parameters<StoreContextValue['addStaff']>[0]) =>
    ok(await run(() => api.createStaff(s), 'បានបន្ថែមបុគ្គលិកថ្មី')), [run]);
  const updateStaff = useCallback(async (id: string, s: Parameters<StoreContextValue['updateStaff']>[1]) =>
    ok(await run(() => api.updateStaff(id, s), 'បានធ្វើបច្ចុប្បន្នភាពបុគ្គលិក')), [run]);
  const deleteStaff = useCallback(async (id: string) =>
    ok(await run(() => api.deleteStaff(id), 'បានដកបុគ្គលិកចេញពីបញ្ជី', 'info')), [run]);

  const updateSettings = useCallback(async (s: Partial<ShopSettings>) =>
    ok(await run(() => api.updateSettings(s), 'បានរក្សាទុកការកំណត់ហាងរួចរាល់')), [run]);

  const resetDemoData = useCallback(async () => {
    const done = ok(await run(() => api.resetDemo(), 'បានស្តារទិន្នន័យគំរូដើមឡើងវិញ', 'info'));
    if (done) setCart([]);
    return done;
  }, [run]);

  const sendTelegram = useCallback(async (type: TelegramMessageType) => {
    const r = await run(() => api.sendTelegram(type));
    if (r) {
      notify(type === 'test'
        ? 'បានផ្ញើសារសាកល្បងទៅ Telegram'
        : type === 'report'
        ? 'បានផ្ញើរបាយការណ៍ចំណូល និងចំណាយទៅ Telegram'
        : `បានផ្ញើសង្ខេបស្តុកទៅ Telegram (${r.count} មុខ)`);
    } else {
      console.error('[telegram] send failed:', type);
    }
    return r !== null;
  }, [run, notify]);

  const value = useMemo<StoreContextValue>(() => ({
    ...server,
    cart,
    syncStatus,
    ready,
    toasts,
    dismissToast,
    notify,
    refresh,
    addToCart,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    placeOrder,
    submitInquiry,
    myOrderCodes,
    loginAdmin,
    logoutAdmin,
    addProduct,
    updateProduct,
    deleteProduct,
    addCategory,
    updateCategory,
    deleteCategory,
    adjustStock,
    updateOrderStatus,
    addCustomer,
    addExpense,
    deleteExpense,
    addStaff,
    updateStaff,
    deleteStaff,
    updateSettings,
    resetDemoData,
    sendTelegram,
  }), [
    server, cart, syncStatus, ready, toasts, dismissToast, notify, refresh, addToCart, updateCartQuantity,
    removeFromCart, clearCart, placeOrder, submitInquiry, myOrderCodes, loginAdmin, logoutAdmin, addProduct,
    updateProduct, deleteProduct, addCategory, updateCategory, deleteCategory, adjustStock, updateOrderStatus,
    addCustomer, addExpense, deleteExpense, addStaff, updateStaff, deleteStaff, updateSettings, resetDemoData, sendTelegram,
  ]);

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
