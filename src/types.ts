export type CurrencyMode = 'KHR' | 'USD';

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'delivering'
  | 'completed'
  | 'cancelled';

export type PaymentMethod = 'cod' | 'aba_khqr' | 'wing';

export type UserRole = 'admin' | 'cashier' | 'stock_manager' | 'delivery';

export type ExpenseCategory =
  | 'raw_materials'
  | 'charcoal_gas'
  | 'spices_oil'
  | 'packaging'
  | 'delivery'
  | 'utilities_rent'
  | 'other';

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  createdAt: string;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  categoryId: string;
  priceKhr: number;
  costKhr: number;
  stock: number;
  lowStockThreshold: number;
  unit: string;
  description: string;
  spiceOptions: string[];
  imageUrl: string;
  featured: boolean;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CartItem {
  productId: string;
  quantity: number;
  spiceOption: string;
}

export interface OrderItem {
  productId: string;
  productName: string;
  sku: string;
  unitPriceKhr: number;
  unitCostKhr: number;
  quantity: number;
  spiceOption: string;
  imageUrl: string;
}

export interface Order {
  id: string;
  code: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  note: string;
  paymentMethod: PaymentMethod;
  status: OrderStatus;
  items: OrderItem[];
  subtotalKhr: number;
  deliveryFeeKhr: number;
  totalKhr: number;
  createdAt: string;
  updatedAt: string;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  address: string;
  note: string;
  createdAt: string;
}

export interface Expense {
  id: string;
  title: string;
  category: ExpenseCategory;
  amountKhr: number;
  date: string;
  note: string;
  createdBy: string;
}

export interface StockMovement {
  id: string;
  productId: string;
  productName: string;
  delta: number;
  resultingStock: number;
  reason: string;
  createdBy: string;
  createdAt: string;
}

export interface StaffUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  active: boolean;
  /** False when the account has no password yet (cannot sign in). */
  hasPassword?: boolean;
  createdAt: string;
}

export interface ShopSettings {
  shopName: string;
  tagline: string;
  phone: string;
  email: string;
  address: string;
  openingHours: string;
  currency: CurrencyMode;
  exchangeRate: number;
  deliveryFeeKhr: number;
  freeDeliveryThresholdKhr: number;
  defaultLowStockThreshold: number;
  deliveryZones: string[];
}

export interface ContactInquiry {
  id: string;
  name: string;
  phone: string;
  subject: string;
  message: string;
  createdAt: string;
}

export interface AdminSession {
  userId: string;
  name: string;
  email: string;
  role: UserRole;
}
