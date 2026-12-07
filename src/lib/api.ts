// Browser client for the shop API (api/main.ts). Neon Postgres and Object
// Storage sit behind it; no database or storage credentials reach the browser.
// The session is an HttpOnly cookie, sent automatically (same origin).
import type {
  AdminSession,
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

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api/${path}`, {
      method,
      credentials: 'same-origin',
      cache: 'no-store',
      headers: body === undefined ? undefined : { 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 'មិនអាចភ្ជាប់ទៅម៉ាស៊ីនមេបានទេ សូមពិនិត្យអ៊ីនធឺណិត');
  }
  const text = await res.text();
  let data: unknown = null;
  try { data = text ? JSON.parse(text) : null; } catch { /* not JSON */ }
  if (!res.ok) {
    const msg = (data as { error?: string } | null)?.error ?? `កំហុស HTTP ${res.status}`;
    throw new ApiError(res.status, msg);
  }
  return data as T;
}

export interface Bootstrap {
  session: AdminSession | null;
  settings: ShopSettings | null;
  categories: Category[];
  products: Product[];
  // Present only when signed in as staff:
  orders?: Order[];
  customers?: Customer[];
  expenses?: Expense[];
  stockMovements?: StockMovement[];
  staff?: StaffUser[];
  inquiries?: ContactInquiry[];
}

export type ProductInput = Omit<Product, 'id' | 'createdAt' | 'updatedAt'>;

// Result of the automatic low-stock Telegram alerts a stock change triggered.
export interface TelegramReport {
  sent: number;
  failed: number;
  error?: string;
}

export type TelegramMessageType = 'test' | 'summary' | 'report';

export const api = {
  bootstrap: () => call<Bootstrap>('GET', 'bootstrap'),

  login: (email: string, password: string) =>
    call<{ session: AdminSession }>('POST', 'auth/login', { email, password }),
  logout: () => call<{ ok: true }>('POST', 'auth/logout', {}),

  placeOrder: (input: {
    customerName: string;
    customerPhone: string;
    deliveryAddress: string;
    note: string;
    paymentMethod: PaymentMethod;
    items: { productId: string; quantity: number; spiceOption: string }[];
  }) => call<{ order: Order }>('POST', 'orders', input),
  trackOrder: (code: string) => call<{ order: Order }>('GET', `orders/track?code=${encodeURIComponent(code)}`),
  setOrderStatus: (id: string, status: OrderStatus) =>
    call<{ order: Order; telegram?: TelegramReport }>('PATCH', `orders/${encodeURIComponent(id)}/status`, { status }),

  createProduct: (p: ProductInput) => call<{ product: Product }>('POST', 'products', p),
  updateProduct: (id: string, p: Partial<ProductInput>) =>
    call<{ product: Product; telegram?: TelegramReport }>('PATCH', `products/${encodeURIComponent(id)}`, p),
  deleteProduct: (id: string) => call<{ ok: true }>('DELETE', `products/${encodeURIComponent(id)}`),

  createCategory: (c: Omit<Category, 'id' | 'createdAt'>) => call<{ category: Category }>('POST', 'categories', c),
  updateCategory: (id: string, c: Partial<Omit<Category, 'id' | 'createdAt'>>) =>
    call<{ category: Category }>('PATCH', `categories/${encodeURIComponent(id)}`, c),
  deleteCategory: (id: string) => call<{ ok: true }>('DELETE', `categories/${encodeURIComponent(id)}`),

  adjustStock: (productId: string, delta: number, reason: string) =>
    call<{ product: Product; movement: StockMovement; telegram?: TelegramReport }>('POST', 'stock/adjust', { productId, delta, reason }),

  createCustomer: (c: Omit<Customer, 'id' | 'createdAt'>) => call<{ customer: Customer }>('POST', 'customers', c),
  createExpense: (e: Omit<Expense, 'id' | 'createdBy'>) => call<{ expense: Expense }>('POST', 'expenses', e),
  deleteExpense: (id: string) => call<{ ok: true }>('DELETE', `expenses/${encodeURIComponent(id)}`),

  createStaff: (s: { name: string; email: string; phone: string; role: UserRole; active: boolean; password: string }) =>
    call<{ staff: StaffUser }>('POST', 'staff', s),
  updateStaff: (id: string, s: Partial<{ name: string; phone: string; role: UserRole; active: boolean; password: string }>) =>
    call<{ staff: StaffUser }>('PATCH', `staff/${encodeURIComponent(id)}`, s),
  deleteStaff: (id: string) => call<{ ok: true }>('DELETE', `staff/${encodeURIComponent(id)}`),

  updateSettings: (s: Partial<ShopSettings>) => call<{ settings: ShopSettings }>('PUT', 'settings', s),
  createInquiry: (q: Omit<ContactInquiry, 'id' | 'createdAt'>) => call<{ inquiry: ContactInquiry }>('POST', 'inquiries', q),
  resetDemo: () => call<{ ok: true }>('POST', 'admin/reset-demo', {}),
  // The bot token stays on the server; the browser only names the message.
  sendTelegram: (type: TelegramMessageType) => call<{ ok: true; count: number }>('POST', 'notify', { type }),
};

// Product image upload to Neon Object Storage (staff only).
export async function uploadImage(file: File): Promise<{ key: string; url: string }> {
  const res = await fetch('/api/upload', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'content-type': file.type },
    body: file,
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, data?.error ?? `កំហុស HTTP ${res.status}`);
  return data;
}
