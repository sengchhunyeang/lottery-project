import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  SEED_CATEGORIES,
  SEED_CUSTOMERS,
  SEED_EXPENSES,
  SEED_INQUIRIES,
  SEED_ORDERS,
  SEED_PRODUCTS,
  SEED_SETTINGS,
  SEED_STAFF,
  SEED_STOCK_MOVEMENTS,
} from '../data/seed';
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
import { calculateCartTotals, generateOrderCode } from '../utils/commerce';

const STORAGE_KEY = 'chaphouy_pos_mockup_v2';

interface PersistedState {
  categories: Category[];
  products: Product[];
  cart: CartItem[];
  orders: Order[];
  customers: Customer[];
  expenses: Expense[];
  stockMovements: StockMovement[];
  staff: StaffUser[];
  settings: ShopSettings;
  inquiries: ContactInquiry[];
  adminSession: AdminSession | null;
}

export interface ToastItem {
  id: string;
  message: string;
  tone: 'success' | 'info' | 'error';
}

function getInitialState(): PersistedState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      if (Array.isArray(parsed.products) && Array.isArray(parsed.categories)) {
        return {
          categories: parsed.categories,
          products: parsed.products,
          cart: Array.isArray(parsed.cart) ? parsed.cart : [],
          orders: Array.isArray(parsed.orders) ? parsed.orders : SEED_ORDERS,
          customers: Array.isArray(parsed.customers) ? parsed.customers : SEED_CUSTOMERS,
          expenses: Array.isArray(parsed.expenses) ? parsed.expenses : SEED_EXPENSES,
          stockMovements: Array.isArray(parsed.stockMovements) ? parsed.stockMovements : SEED_STOCK_MOVEMENTS,
          staff: Array.isArray(parsed.staff) ? parsed.staff : SEED_STAFF,
          settings: { ...SEED_SETTINGS, ...(parsed.settings ?? {}) },
          inquiries: Array.isArray(parsed.inquiries) ? parsed.inquiries : SEED_INQUIRIES,
          adminSession: parsed.adminSession ?? null,
        };
      }
    }
  } catch {
    // Fall back to deterministic seed
  }
  return {
    categories: SEED_CATEGORIES,
    products: SEED_PRODUCTS,
    cart: [],
    orders: SEED_ORDERS,
    customers: SEED_CUSTOMERS,
    expenses: SEED_EXPENSES,
    stockMovements: SEED_STOCK_MOVEMENTS,
    staff: SEED_STAFF,
    settings: SEED_SETTINGS,
    inquiries: SEED_INQUIRIES,
    adminSession: null,
  };
}

interface PlaceOrderInput {
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  note: string;
  paymentMethod: PaymentMethod;
}

interface StoreContextValue extends PersistedState {
  toasts: ToastItem[];
  dismissToast: (id: string) => void;
  notify: (message: string, tone?: ToastItem['tone']) => void;
  // Cart
  addToCart: (productId: string, quantity?: number, spiceOption?: string) => void;
  updateCartQuantity: (productId: string, spiceOption: string, quantity: number) => void;
  removeFromCart: (productId: string, spiceOption: string) => void;
  clearCart: () => void;
  // Public Checkout & Contact
  placeOrder: (input: PlaceOrderInput) => Order | null;
  submitInquiry: (input: Omit<ContactInquiry, 'id' | 'createdAt'>) => void;
  // Admin Auth
  loginAdmin: (email: string, roleOverride?: UserRole) => void;
  logoutAdmin: () => void;
  // Admin Products
  addProduct: (product: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>) => Product;
  updateProduct: (id: string, updates: Partial<Omit<Product, 'id' | 'createdAt'>>) => void;
  deleteProduct: (id: string) => void;
  // Admin Categories
  addCategory: (cat: Omit<Category, 'id' | 'createdAt'>) => void;
  updateCategory: (id: string, updates: Partial<Omit<Category, 'id' | 'createdAt'>>) => void;
  deleteCategory: (id: string) => boolean;
  // Admin Inventory
  adjustStock: (productId: string, delta: number, reason: string) => void;
  // Admin Orders
  updateOrderStatus: (orderId: string, status: OrderStatus) => void;
  // Admin Customers
  addCustomer: (input: Omit<Customer, 'id' | 'createdAt'>) => void;
  // Admin Expenses
  addExpense: (input: Omit<Expense, 'id' | 'createdBy'>) => void;
  deleteExpense: (id: string) => void;
  // Admin Staff
  addStaff: (input: Omit<StaffUser, 'id' | 'createdAt'>) => void;
  updateStaff: (id: string, updates: Partial<Omit<StaffUser, 'id' | 'createdAt'>>) => void;
  deleteStaff: (id: string) => void;
  // Admin Settings
  updateSettings: (updates: Partial<ShopSettings>) => void;
  resetDemoData: () => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedState>(getInitialState);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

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

  const addToCart = useCallback((productId: string, quantity = 1, spiceOption?: string) => {
    setState((prev) => {
      const product = prev.products.find((p) => p.id === productId);
      if (!product || product.stock <= 0) return prev;
      const chosenSpice = spiceOption || product.spiceOptions[0] || 'ធម្មតា';
      const existingIdx = prev.cart.findIndex(
        (item) => item.productId === productId && item.spiceOption === chosenSpice
      );
      const nextCart = [...prev.cart];
      if (existingIdx >= 0) {
        const nextQty = Math.min(product.stock, nextCart[existingIdx].quantity + quantity);
        nextCart[existingIdx] = { ...nextCart[existingIdx], quantity: nextQty };
      } else {
        nextCart.push({
          productId,
          quantity: Math.min(product.stock, Math.max(1, quantity)),
          spiceOption: chosenSpice,
        });
      }
      return { ...prev, cart: nextCart };
    });
    notify('បានបន្ថែមចូលរទេះទិញរួចរាល់');
  }, [notify]);

  const updateCartQuantity = useCallback((productId: string, spiceOption: string, quantity: number) => {
    setState((prev) => {
      const product = prev.products.find((p) => p.id === productId);
      const maxStock = product ? product.stock : 99;
      if (quantity <= 0) {
        return {
          ...prev,
          cart: prev.cart.filter(
            (i) => !(i.productId === productId && i.spiceOption === spiceOption)
          ),
        };
      }
      return {
        ...prev,
        cart: prev.cart.map((i) =>
          i.productId === productId && i.spiceOption === spiceOption
            ? { ...i, quantity: Math.min(maxStock, quantity) }
            : i
        ),
      };
    });
  }, []);

  const removeFromCart = useCallback((productId: string, spiceOption: string) => {
    setState((prev) => ({
      ...prev,
      cart: prev.cart.filter(
        (i) => !(i.productId === productId && i.spiceOption === spiceOption)
      ),
    }));
    notify('បានដកផលិតផលចេញពីរទេះ', 'info');
  }, [notify]);

  const clearCart = useCallback(() => {
    setState((prev) => ({ ...prev, cart: [] }));
  }, []);

  const placeOrder = useCallback((input: PlaceOrderInput): Order | null => {
    let createdOrder: Order | null = null;
    setState((prev) => {
      if (prev.cart.length === 0) return prev;
      const productMap = new Map(prev.products.map((p) => [p.id, p]));
      const items = prev.cart
        .map((c) => {
          const p = productMap.get(c.productId);
          if (!p) return null;
          return {
            productId: p.id,
            productName: p.name,
            sku: p.sku,
            unitPriceKhr: p.priceKhr,
            unitCostKhr: p.costKhr,
            quantity: c.quantity,
            spiceOption: c.spiceOption,
            imageUrl: p.imageUrl,
          };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null);

      if (items.length === 0) return prev;

      const totals = calculateCartTotals(prev.cart, prev.products, prev.settings);
      const nowIso = new Date().toISOString();
      const orderCode = generateOrderCode(prev.orders, 2026);

      // Find or create customer
      const cleanPhone = input.customerPhone.replace(/\s+/g, '');
      const existingCustomer = prev.customers.find(
        (c) => c.phone.replace(/\s+/g, '') === cleanPhone
      );
      let nextCustomers = prev.customers;
      let customerId = existingCustomer?.id;
      if (!existingCustomer) {
        customerId = `cust-${Date.now()}`;
        nextCustomers = [
          {
            id: customerId,
            name: input.customerName.trim(),
            phone: input.customerPhone.trim(),
            address: input.deliveryAddress.trim(),
            note: input.note.trim(),
            createdAt: nowIso,
          },
          ...prev.customers,
        ];
      }

      const order: Order = {
        id: `ord-${Date.now()}`,
        code: orderCode,
        customerId: customerId!,
        customerName: input.customerName.trim(),
        customerPhone: input.customerPhone.trim(),
        deliveryAddress: input.deliveryAddress.trim(),
        note: input.note.trim(),
        paymentMethod: input.paymentMethod,
        status: 'pending',
        items,
        subtotalKhr: totals.subtotalKhr,
        deliveryFeeKhr: totals.deliveryFeeKhr,
        totalKhr: totals.totalKhr,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      createdOrder = order;

      // Deduct stock and log movement
      const newMovements: StockMovement[] = [];
      const nextProducts = prev.products.map((p) => {
        const boughtQty = items
          .filter((i) => i.productId === p.id)
          .reduce((sum, i) => sum + i.quantity, 0);
        if (boughtQty <= 0) return p;
        const nextStock = Math.max(0, p.stock - boughtQty);
        newMovements.push({
          id: `sm-${Date.now()}-${p.id}`,
          productId: p.id,
          productName: p.name,
          delta: -boughtQty,
          resultingStock: nextStock,
          reason: `លក់ចេញតាមការបញ្ជាទិញ ${orderCode}`,
          createdBy: 'ប្រព័ន្ធស្វ័យប្រវត្តិ',
          createdAt: nowIso,
        });
        return { ...p, stock: nextStock, updatedAt: nowIso };
      });

      return {
        ...prev,
        cart: [],
        orders: [order, ...prev.orders],
        customers: nextCustomers,
        products: nextProducts,
        stockMovements: [...newMovements, ...prev.stockMovements],
      };
    });

    if (createdOrder) {
      notify('បានបញ្ជាក់ការបញ្ជាទិញដោយជោគជ័យ');
    }
    return createdOrder;
  }, [notify]);

  const submitInquiry = useCallback((input: Omit<ContactInquiry, 'id' | 'createdAt'>) => {
    const newInquiry: ContactInquiry = {
      ...input,
      id: `inq-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      inquiries: [newInquiry, ...prev.inquiries],
    }));
    notify('បានផ្ញើសារទំនាក់ទំនងរួចរាល់! ក្រុមការងារនឹងឆ្លើយតបឆាប់ៗ។');
  }, [notify]);

  const loginAdmin = useCallback((email: string, roleOverride?: UserRole) => {
    setState((prev) => {
      const matched = prev.staff.find(
        (s) => s.email.toLowerCase() === email.trim().toLowerCase() && s.active
      );
      const session: AdminSession = matched
        ? {
            userId: matched.id,
            name: matched.name,
            email: matched.email,
            role: roleOverride ?? matched.role,
          }
        : {
            userId: 'staff-1',
            name: 'ហេង សុវណ្ណ',
            email: email.trim() || 'admin@chaphouy-pp.kh',
            role: roleOverride ?? 'admin',
          };
      return { ...prev, adminSession: session };
    });
    notify('ចូលប្រើប្រព័ន្ធអ្នកលក់បានជោគជ័យ');
  }, [notify]);

  const logoutAdmin = useCallback(() => {
    setState((prev) => ({ ...prev, adminSession: null }));
    notify('បានចាកចេញពីប្រព័ន្ធអ្នកលក់', 'info');
  }, [notify]);

  const addProduct = useCallback((input: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>): Product => {
    const nowIso = new Date().toISOString();
    const product: Product = {
      ...input,
      id: `prod-${Date.now()}`,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    setState((prev) => ({
      ...prev,
      products: [product, ...prev.products],
      stockMovements: [
        {
          id: `sm-${Date.now()}`,
          productId: product.id,
          productName: product.name,
          delta: product.stock,
          resultingStock: product.stock,
          reason: 'បន្ថែមផលិតផលថ្មី',
          createdBy: prev.adminSession?.name ?? 'Admin',
          createdAt: nowIso,
        },
        ...prev.stockMovements,
      ],
    }));
    notify('បានបន្ថែមផលិតផលថ្មីរួចរាល់');
    return product;
  }, [notify]);

  const updateProduct = useCallback((id: string, updates: Partial<Omit<Product, 'id' | 'createdAt'>>) => {
    const nowIso = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      products: prev.products.map((p) => (p.id === id ? { ...p, ...updates, updatedAt: nowIso } : p)),
    }));
    notify('បានរក្សាទុកការកែប្រែផលិតផល');
  }, [notify]);

  const deleteProduct = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      products: prev.products.filter((p) => p.id !== id),
      cart: prev.cart.filter((c) => c.productId !== id),
    }));
    notify('បានលុបផលិតផលចេញពីបញ្ជី', 'info');
  }, [notify]);

  const addCategory = useCallback((cat: Omit<Category, 'id' | 'createdAt'>) => {
    const newCat: Category = {
      ...cat,
      id: `cat-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({ ...prev, categories: [...prev.categories, newCat] }));
    notify('បានបន្ថែមប្រភេទផលិតផលថ្មី');
  }, [notify]);

  const updateCategory = useCallback((id: string, updates: Partial<Omit<Category, 'id' | 'createdAt'>>) => {
    setState((prev) => ({
      ...prev,
      categories: prev.categories.map((c) => (c.id === id ? { ...c, ...updates } : c)),
    }));
    notify('បានកែប្រែប្រភេទផលិតផល');
  }, [notify]);

  const deleteCategory = useCallback((id: string): boolean => {
    let blocked = false;
    setState((prev) => {
      if (prev.products.some((p) => p.categoryId === id)) {
        blocked = true;
        return prev;
      }
      return { ...prev, categories: prev.categories.filter((c) => c.id !== id) };
    });
    if (blocked) {
      notify('មិនអាចលុបប្រភេទដែលកំពុងមានផលិតផលប្រើប្រាស់បានទេ', 'error');
      return false;
    }
    notify('បានលុបប្រភេទផលិតផល', 'info');
    return true;
  }, [notify]);

  const adjustStock = useCallback((productId: string, delta: number, reason: string) => {
    const nowIso = new Date().toISOString();
    setState((prev) => {
      const target = prev.products.find((p) => p.id === productId);
      if (!target) return prev;
      const nextStock = Math.max(0, target.stock + delta);
      const movement: StockMovement = {
        id: `sm-${Date.now()}`,
        productId,
        productName: target.name,
        delta,
        resultingStock: nextStock,
        reason: reason.trim() || (delta >= 0 ? 'បន្ថែមស្តុក' : 'កាត់ស្តុក'),
        createdBy: prev.adminSession?.name ?? 'Admin',
        createdAt: nowIso,
      };
      return {
        ...prev,
        products: prev.products.map((p) =>
          p.id === productId ? { ...p, stock: nextStock, updatedAt: nowIso } : p
        ),
        stockMovements: [movement, ...prev.stockMovements],
      };
    });
    notify('បានធ្វើបច្ចុប្បន្នភាពចំនួនស្តុក');
  }, [notify]);

  const updateOrderStatus = useCallback((orderId: string, status: OrderStatus) => {
    const nowIso = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((o) =>
        o.id === orderId ? { ...o, status, updatedAt: nowIso } : o
      ),
    }));
    notify('បានប្តូរស្ថានភាពការបញ្ជាទិញរួចរាល់');
  }, [notify]);

  const addCustomer = useCallback((input: Omit<Customer, 'id' | 'createdAt'>) => {
    const customer: Customer = {
      ...input,
      id: `cust-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({ ...prev, customers: [customer, ...prev.customers] }));
    notify('បានបន្ថែមអតិថិជនថ្មី');
  }, [notify]);

  const addExpense = useCallback((input: Omit<Expense, 'id' | 'createdBy'>) => {
    setState((prev) => ({
      ...prev,
      expenses: [
        {
          ...input,
          id: `exp-${Date.now()}`,
          createdBy: prev.adminSession?.name ?? 'Admin',
        },
        ...prev.expenses,
      ],
    }));
    notify('បានកត់ត្រាចំណាយថ្មីរួចរាល់');
  }, [notify]);

  const deleteExpense = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      expenses: prev.expenses.filter((e) => e.id !== id),
    }));
    notify('បានលុបកំណត់ត្រាចំណាយ', 'info');
  }, [notify]);

  const addStaff = useCallback((input: Omit<StaffUser, 'id' | 'createdAt'>) => {
    const member: StaffUser = {
      ...input,
      id: `staff-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({ ...prev, staff: [...prev.staff, member] }));
    notify('បានបន្ថែមបុគ្គលិកថ្មី');
  }, [notify]);

  const updateStaff = useCallback((id: string, updates: Partial<Omit<StaffUser, 'id' | 'createdAt'>>) => {
    setState((prev) => ({
      ...prev,
      staff: prev.staff.map((s) => (s.id === id ? { ...s, ...updates } : s)),
    }));
    notify('បានធ្វើបច្ចុប្បន្នភាពបុគ្គលិក');
  }, [notify]);

  const deleteStaff = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      staff: prev.staff.filter((s) => s.id !== id),
    }));
    notify('បានដកបុគ្គលិកចេញពីបញ្ជី', 'info');
  }, [notify]);

  const updateSettings = useCallback((updates: Partial<ShopSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...updates },
    }));
    notify('បានរក្សាទុកការកំណត់ហាងរួចរាល់');
  }, [notify]);

  const resetDemoData = useCallback(() => {
    window.localStorage.removeItem(STORAGE_KEY);
    setState({
      categories: SEED_CATEGORIES,
      products: SEED_PRODUCTS,
      cart: [],
      orders: SEED_ORDERS,
      customers: SEED_CUSTOMERS,
      expenses: SEED_EXPENSES,
      stockMovements: SEED_STOCK_MOVEMENTS,
      staff: SEED_STAFF,
      settings: SEED_SETTINGS,
      inquiries: SEED_INQUIRIES,
      adminSession: {
        userId: 'staff-1',
        name: 'ហេង សុវណ្ណ',
        email: 'admin@chaphouy-pp.kh',
        role: 'admin',
      },
    });
    notify('បានស្តារទិន្នន័យគំរូដើមឡើងវិញ', 'info');
  }, [notify]);

  const value = useMemo<StoreContextValue>(() => ({
    ...state,
    toasts,
    dismissToast,
    notify,
    addToCart,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    placeOrder,
    submitInquiry,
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
  }), [
    state,
    toasts,
    dismissToast,
    notify,
    addToCart,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    placeOrder,
    submitInquiry,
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
  ]);

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
