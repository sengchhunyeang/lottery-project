import type {
  CartItem,
  CurrencyMode,
  Expense,
  ExpenseCategory,
  Order,
  OrderStatus,
  PaymentMethod,
  Product,
  ShopSettings,
  UserRole,
} from '../types';

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: 'កំពុងរង់ចាំ',
  confirmed: 'បានបញ្ជាក់',
  delivering: 'កំពុងដឹកជញ្ជូន',
  completed: 'បានបញ្ចប់',
  cancelled: 'បានបោះបង់',
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cod: 'បង់ប្រាក់ពេលទទួលទំនិញ (COD)',
  aba_khqr: 'ABA KHQR',
  wing: 'Wing Bank',
};

export const USER_ROLE_LABELS: Record<UserRole, string> = {
  admin: 'អ្នកគ្រប់គ្រងប្រព័ន្ធ (Admin)',
  cashier: 'អ្នកគិតលុយ (Cashier)',
  stock_manager: 'អ្នកគ្រប់គ្រងស្តុក (Stock)',
  delivery: 'អ្នកដឹកជញ្ជូន (Delivery)',
};

export const EXPENSE_CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  raw_materials: 'វត្ថុធាតុដើម (ចាបស្រស់)',
  charcoal_gas: 'ធ្យូង និងហ្គាស',
  spices_oil: 'គ្រឿងទេស និងប្រេងឆា',
  packaging: 'ប្រអប់ និងសម្ភារៈវេចខ្ចប់',
  delivery: 'ថ្លៃដឹកជញ្ជូន',
  utilities_rent: 'ទឹក ភ្លើង និងជួលទីតាំង',
  other: 'ចំណាយផ្សេងៗ',
};

export function formatMoney(
  amountKhr: number,
  currency: CurrencyMode = 'KHR',
  exchangeRate = 4100
): string {
  const safeAmount = Number.isFinite(amountKhr) ? amountKhr : 0;
  if (currency === 'USD') {
    const usd = safeAmount / Math.max(exchangeRate, 1);
    return `$${usd.toFixed(2)}`;
  }
  return `${Math.round(safeAmount).toLocaleString('en-US')} ៛`;
}

export function formatDualMoney(
  amountKhr: number,
  currency: CurrencyMode = 'KHR',
  exchangeRate = 4100
): { primary: string; secondary: string } {
  const primary = formatMoney(amountKhr, currency, exchangeRate);
  const secondary = formatMoney(
    amountKhr,
    currency === 'KHR' ? 'USD' : 'KHR',
    exchangeRate
  );
  return { primary, secondary };
}

export type StockHealth = 'in_stock' | 'low_stock' | 'out_of_stock';

export function getStockHealth(product: Pick<Product, 'stock' | 'lowStockThreshold'>): StockHealth {
  if (product.stock <= 0) return 'out_of_stock';
  if (product.stock <= product.lowStockThreshold) return 'low_stock';
  return 'in_stock';
}

export function getStockHealthLabel(health: StockHealth): string {
  switch (health) {
    case 'out_of_stock':
      return 'អស់ស្តុក';
    case 'low_stock':
      return 'ស្តុកជិតអស់';
    case 'in_stock':
      return 'មានក្នុងស្តុក';
  }
}

export interface CartTotals {
  itemCount: number;
  subtotalKhr: number;
  deliveryFeeKhr: number;
  totalKhr: number;
  freeDeliveryRemainingKhr: number;
  qualifiesForFreeDelivery: boolean;
}

export function calculateCartTotals(
  cart: CartItem[],
  products: Product[],
  settings: Pick<ShopSettings, 'deliveryFeeKhr' | 'freeDeliveryThresholdKhr'>
): CartTotals {
  const productMap = new Map(products.map((p) => [p.id, p]));
  let itemCount = 0;
  let subtotalKhr = 0;

  for (const item of cart) {
    const product = productMap.get(item.productId);
    if (!product || item.quantity <= 0) continue;
    itemCount += item.quantity;
    subtotalKhr += product.priceKhr * item.quantity;
  }

  if (itemCount === 0) {
    return {
      itemCount: 0,
      subtotalKhr: 0,
      deliveryFeeKhr: 0,
      totalKhr: 0,
      freeDeliveryRemainingKhr: settings.freeDeliveryThresholdKhr,
      qualifiesForFreeDelivery: false,
    };
  }

  const qualifiesForFreeDelivery = subtotalKhr >= settings.freeDeliveryThresholdKhr;
  const deliveryFeeKhr = qualifiesForFreeDelivery ? 0 : settings.deliveryFeeKhr;
  const freeDeliveryRemainingKhr = Math.max(0, settings.freeDeliveryThresholdKhr - subtotalKhr);

  return {
    itemCount,
    subtotalKhr,
    deliveryFeeKhr,
    totalKhr: subtotalKhr + deliveryFeeKhr,
    freeDeliveryRemainingKhr,
    qualifiesForFreeDelivery,
  };
}

export function generateOrderCode(existingOrders: Pick<Order, 'code'>[], year = 2026): string {
  const prefix = `CH-${year}-`;
  let maxNum = 1000;
  for (const order of existingOrders) {
    if (order.code.startsWith(prefix)) {
      const parsed = Number.parseInt(order.code.slice(prefix.length), 10);
      if (Number.isFinite(parsed) && parsed > maxNum) {
        maxNum = parsed;
      }
    }
  }
  return `${prefix}${maxNum + 1}`;
}

export interface CheckoutValidationErrors {
  customerName?: string;
  customerPhone?: string;
  deliveryAddress?: string;
}

export function validateCheckoutForm(input: {
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
}): CheckoutValidationErrors {
  const errors: CheckoutValidationErrors = {};
  const name = input.customerName.trim();
  const phone = input.customerPhone.replace(/\s+/g, '');
  const address = input.deliveryAddress.trim();

  if (name.length < 2) {
    errors.customerName = 'សូមបញ្ចូលឈ្មោះអតិថិជនយ៉ាងតិច ២ តួអក្សរ។';
  }
  if (!/^0\d{7,9}$/.test(phone) && !/^\+855\d{8,9}$/.test(phone)) {
    errors.customerPhone = 'សូមបញ្ចូលលេខទូរស័ព្ទកម្ពុជាត្រឹមត្រូវ (ឧ. 012 345 678)។';
  }
  if (address.length < 6) {
    errors.deliveryAddress = 'សូមបញ្ចូលអាសយដ្ឋានដឹកជញ្ជូនឱ្យបានច្បាស់លាស់។';
  }

  return errors;
}

export interface ProductValidationErrors {
  name?: string;
  sku?: string;
  categoryId?: string;
  priceKhr?: string;
  costKhr?: string;
  stock?: string;
}

export function validateProductForm(input: {
  name: string;
  sku: string;
  categoryId: string;
  priceKhr: number;
  costKhr: number;
  stock: number;
}): ProductValidationErrors {
  const errors: ProductValidationErrors = {};
  if (input.name.trim().length < 2) {
    errors.name = 'សូមបញ្ចូលឈ្មោះផលិតផល។';
  }
  if (!/^[A-Za-z0-9\-_]{3,24}$/.test(input.sku.trim())) {
    errors.sku = 'លេខកូដ SKU ត្រូវមាន ៣-២៤ តួអក្សរឡាតាំង ឬលេខ (ឧ. CH-ANG-01)។';
  }
  if (!input.categoryId.trim()) {
    errors.categoryId = 'សូមជ្រើសរើសប្រភេទផលិតផល។';
  }
  if (!Number.isFinite(input.priceKhr) || input.priceKhr <= 0) {
    errors.priceKhr = 'តម្លៃលក់ត្រូវធំជាង ០។';
  }
  if (!Number.isFinite(input.costKhr) || input.costKhr < 0) {
    errors.costKhr = 'ថ្លៃដើមមិនអាចតិចជាង ០ បានទេ។';
  }
  if (!Number.isFinite(input.stock) || input.stock < 0) {
    errors.stock = 'ចំនួនស្តុកមិនអាចតិចជាង ០ បានទេ។';
  }
  return errors;
}

export const ORDER_TIMELINE_STEPS: OrderStatus[] = [
  'pending',
  'confirmed',
  'delivering',
  'completed',
];

export function getOrderStepIndex(status: OrderStatus): number {
  if (status === 'cancelled') return -1;
  return ORDER_TIMELINE_STEPS.indexOf(status);
}

export interface FinancialSummary {
  revenueKhr: number;
  cogsKhr: number;
  expensesKhr: number;
  grossProfitKhr: number;
  netProfitKhr: number;
  orderCount: number;
  completedOrderCount: number;
}

export function summarizeFinancials(
  orders: Order[],
  expenses: Expense[]
): FinancialSummary {
  const activeOrders = orders.filter((o) => o.status !== 'cancelled');
  let revenueKhr = 0;
  let cogsKhr = 0;
  let completedOrderCount = 0;

  for (const order of activeOrders) {
    revenueKhr += order.totalKhr;
    if (order.status === 'completed') completedOrderCount += 1;
    for (const item of order.items) {
      cogsKhr += item.unitCostKhr * item.quantity;
    }
  }

  const expensesKhr = expenses.reduce((sum, e) => sum + e.amountKhr, 0);
  const grossProfitKhr = revenueKhr - cogsKhr;
  const netProfitKhr = grossProfitKhr - expensesKhr;

  return {
    revenueKhr,
    cogsKhr,
    expensesKhr,
    grossProfitKhr,
    netProfitKhr,
    orderCount: activeOrders.length,
    completedOrderCount,
  };
}

export interface PeriodBucket {
  label: string;
  key: string;
  revenueKhr: number;
  expensesKhr: number;
  ordersCount: number;
}

export function aggregatePeriodSeries(
  orders: Order[],
  expenses: Expense[],
  mode: 'daily' | 'monthly',
  referenceDateIso = '2026-12-02'
): PeriodBucket[] {
  const activeOrders = orders.filter((o) => o.status !== 'cancelled');
  const buckets: PeriodBucket[] = [];

  if (mode === 'daily') {
    const ref = new Date(`${referenceDateIso}T00:00:00`);
    for (let offset = 6; offset >= 0; offset -= 1) {
      const d = new Date(ref);
      d.setDate(ref.getDate() - offset);
      const key = d.toISOString().slice(0, 10);
      const label = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
      buckets.push({ key, label, revenueKhr: 0, expensesKhr: 0, ordersCount: 0 });
    }
    const bucketMap = new Map(buckets.map((b) => [b.key, b]));
    for (const order of activeOrders) {
      const key = order.createdAt.slice(0, 10);
      const b = bucketMap.get(key);
      if (b) {
        b.revenueKhr += order.totalKhr;
        b.ordersCount += 1;
      }
    }
    for (const exp of expenses) {
      const key = exp.date.slice(0, 10);
      const b = bucketMap.get(key);
      if (b) {
        b.expensesKhr += exp.amountKhr;
      }
    }
    return buckets;
  }

  // Monthly: last 6 months ending at referenceDateIso
  const ref = new Date(`${referenceDateIso}T00:00:00`);
  for (let offset = 5; offset >= 0; offset -= 1) {
    const d = new Date(ref.getFullYear(), ref.getMonth() - offset, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = `ខែ ${d.getMonth() + 1}/${String(d.getFullYear()).slice(2)}`;
    buckets.push({ key, label, revenueKhr: 0, expensesKhr: 0, ordersCount: 0 });
  }
  const bucketMap = new Map(buckets.map((b) => [b.key, b]));
  for (const order of activeOrders) {
    const key = order.createdAt.slice(0, 7);
    const b = bucketMap.get(key);
    if (b) {
      b.revenueKhr += order.totalKhr;
      b.ordersCount += 1;
    }
  }
  for (const exp of expenses) {
    const key = exp.date.slice(0, 7);
    const b = bucketMap.get(key);
    if (b) {
      b.expensesKhr += exp.amountKhr;
    }
  }
  return buckets;
}

export interface TopProductRow {
  productId: string;
  productName: string;
  sku: string;
  unitsSold: number;
  revenueKhr: number;
  profitKhr: number;
}

export function computeTopProducts(orders: Order[]): TopProductRow[] {
  const map = new Map<string, TopProductRow>();
  for (const order of orders) {
    if (order.status === 'cancelled') continue;
    for (const item of order.items) {
      const existing = map.get(item.productId) ?? {
        productId: item.productId,
        productName: item.productName,
        sku: item.sku,
        unitsSold: 0,
        revenueKhr: 0,
        profitKhr: 0,
      };
      existing.unitsSold += item.quantity;
      existing.revenueKhr += item.unitPriceKhr * item.quantity;
      existing.profitKhr += (item.unitPriceKhr - item.unitCostKhr) * item.quantity;
      map.set(item.productId, existing);
    }
  }
  return Array.from(map.values()).sort((a, b) => b.revenueKhr - a.revenueKhr);
}

export function buildOrdersCsv(orders: Order[]): string {
  const header = ['OrderCode', 'Date', 'Customer', 'Phone', 'Status', 'Payment', 'SubtotalKHR', 'DeliveryKHR', 'TotalKHR'];
  const escape = (val: string | number) => `"${String(val).replace(/"/g, '""')}"`;
  const rows = orders.map((o) =>
    [
      o.code,
      o.createdAt.slice(0, 10),
      o.customerName,
      o.customerPhone,
      ORDER_STATUS_LABELS[o.status],
      PAYMENT_METHOD_LABELS[o.paymentMethod],
      o.subtotalKhr,
      o.deliveryFeeKhr,
      o.totalKhr,
    ]
      .map(escape)
      .join(',')
  );
  return [header.join(','), ...rows].join('\n');
}
