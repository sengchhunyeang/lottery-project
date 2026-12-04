// Database rows -> the JSON shapes the app already uses (src/types.ts).
// Keep the SELECT column lists here so every route returns the same shape.
import type { Db } from './db.js';

const iso = (d: Date | string) => (d instanceof Date ? d.toISOString() : d);

export const CATEGORY_COLS = 'id, name, slug, description, created_at';
export function category(r: any) {
  return { id: r.id, name: r.name, slug: r.slug, description: r.description, createdAt: iso(r.created_at) };
}

export const PRODUCT_COLS = `id, sku, name, category_id, price_khr, cost_khr, stock, low_stock_threshold,
  unit, description, spice_options, image_url, featured, active, created_at, updated_at`;
export function product(r: any) {
  return {
    id: r.id,
    sku: r.sku,
    name: r.name,
    categoryId: r.category_id,
    priceKhr: r.price_khr,
    costKhr: r.cost_khr,
    stock: r.stock,
    lowStockThreshold: r.low_stock_threshold,
    unit: r.unit,
    description: r.description,
    spiceOptions: r.spice_options,
    imageUrl: r.image_url,
    featured: r.featured,
    active: r.active,
    createdAt: iso(r.created_at),
    updatedAt: iso(r.updated_at),
  };
}
// What shoppers see: no cost price.
export function publicProduct(r: any) {
  const p = product(r);
  return { ...p, costKhr: 0 };
}

export const CUSTOMER_COLS = 'id, name, phone, address, note, created_at';
export function customer(r: any) {
  return { id: r.id, name: r.name, phone: r.phone, address: r.address, note: r.note, createdAt: iso(r.created_at) };
}

export const ORDER_COLS = `id, code, customer_id, customer_name, customer_phone, delivery_address, note,
  payment_method, status, subtotal_khr, delivery_fee_khr, total_khr, created_at, updated_at`;
export function order(r: any, items: any[]) {
  return {
    id: r.id,
    code: r.code,
    customerId: r.customer_id ?? '',
    customerName: r.customer_name,
    customerPhone: r.customer_phone,
    deliveryAddress: r.delivery_address,
    note: r.note,
    paymentMethod: r.payment_method,
    status: r.status,
    items: items.map(orderItem),
    subtotalKhr: r.subtotal_khr,
    deliveryFeeKhr: r.delivery_fee_khr,
    totalKhr: r.total_khr,
    createdAt: iso(r.created_at),
    updatedAt: iso(r.updated_at),
  };
}
function orderItem(r: any) {
  return {
    productId: r.product_id,
    productName: r.product_name,
    sku: r.sku,
    unitPriceKhr: r.unit_price_khr,
    unitCostKhr: r.unit_cost_khr,
    quantity: r.quantity,
    spiceOption: r.spice_option,
    imageUrl: r.image_url,
  };
}

// Loads orders with their lines in two queries (no N+1).
export async function loadOrders(db: Db, where = 'true', params: unknown[] = []) {
  const { rows } = await db.query(`select ${ORDER_COLS} from orders where ${where} order by created_at desc, code desc`, params);
  if (rows.length === 0) return [];
  const ids = rows.map((r) => r.id);
  const { rows: items } = await db.query(
    'select * from order_items where order_id = any($1) order by order_id, line_no',
    [ids]
  );
  const byOrder = new Map<string, any[]>();
  for (const it of items) {
    const list = byOrder.get(it.order_id) ?? [];
    list.push(it);
    byOrder.set(it.order_id, list);
  }
  return rows.map((r) => order(r, byOrder.get(r.id) ?? []));
}

export const MOVEMENT_COLS = 'id, product_id, product_name, delta, resulting_stock, reason, created_by, created_at';
export function movement(r: any) {
  return {
    id: r.id,
    productId: r.product_id,
    productName: r.product_name,
    delta: r.delta,
    resultingStock: r.resulting_stock,
    reason: r.reason,
    createdBy: r.created_by,
    createdAt: iso(r.created_at),
  };
}

export const EXPENSE_COLS = 'id, title, category, amount_khr, date, note, created_by';
export function expense(r: any) {
  return {
    id: r.id,
    title: r.title,
    category: r.category,
    amountKhr: r.amount_khr,
    date: r.date,
    note: r.note,
    createdBy: r.created_by,
  };
}

export const STAFF_COLS = 'id, name, email, phone, role, active, created_at, password_hash is not null as has_password';
export function staffMember(r: any) {
  return {
    id: r.id,
    name: r.name,
    email: r.email,
    phone: r.phone,
    role: r.role,
    active: r.active,
    hasPassword: r.has_password,
    createdAt: iso(r.created_at),
  };
}

export const INQUIRY_COLS = 'id, name, phone, subject, message, created_at';
export function inquiry(r: any) {
  return { id: r.id, name: r.name, phone: r.phone, subject: r.subject, message: r.message, createdAt: iso(r.created_at) };
}

export const SETTINGS_COLS = `shop_name, tagline, phone, email, address, opening_hours, currency, exchange_rate,
  delivery_fee_khr, free_delivery_threshold_khr, default_low_stock_threshold, delivery_zones`;
export function settings(r: any) {
  return {
    shopName: r.shop_name,
    tagline: r.tagline,
    phone: r.phone,
    email: r.email,
    address: r.address,
    openingHours: r.opening_hours,
    currency: r.currency,
    exchangeRate: r.exchange_rate,
    deliveryFeeKhr: r.delivery_fee_khr,
    freeDeliveryThresholdKhr: r.free_delivery_threshold_khr,
    defaultLowStockThreshold: r.default_low_stock_threshold,
    deliveryZones: r.delivery_zones,
  };
}
