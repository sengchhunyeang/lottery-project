// Demo data (src/data/seed.ts) -> database. Used by `npm run db:seed` and by
// the admin "reset demo data" button.
import type { PoolClient } from 'pg';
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
} from '../../src/data/seed.js';
import { hashPassword } from './auth.js';

// Replaces menu, orders, customers, stock history, expenses, messages and
// settings with the demo data. Staff and sessions are left alone.
export async function resetBusinessData(db: PoolClient): Promise<void> {
  await db.query(`truncate order_items, orders, stock_movements, expenses, inquiries, customers, products, categories`);

  const s = SEED_SETTINGS;
  await db.query(
    `insert into settings (id, shop_name, tagline, phone, email, address, opening_hours, currency, exchange_rate,
                           delivery_fee_khr, free_delivery_threshold_khr, default_low_stock_threshold, delivery_zones)
     values (1, $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
     on conflict (id) do update set shop_name = excluded.shop_name, tagline = excluded.tagline,
       phone = excluded.phone, email = excluded.email, address = excluded.address,
       opening_hours = excluded.opening_hours, currency = excluded.currency,
       exchange_rate = excluded.exchange_rate, delivery_fee_khr = excluded.delivery_fee_khr,
       free_delivery_threshold_khr = excluded.free_delivery_threshold_khr,
       default_low_stock_threshold = excluded.default_low_stock_threshold,
       delivery_zones = excluded.delivery_zones, updated_at = now()`,
    [s.shopName, s.tagline, s.phone, s.email, s.address, s.openingHours, s.currency, s.exchangeRate,
     s.deliveryFeeKhr, s.freeDeliveryThresholdKhr, s.defaultLowStockThreshold, s.deliveryZones]
  );

  for (const c of SEED_CATEGORIES) {
    await db.query(
      'insert into categories (id, name, slug, description, created_at) values ($1, $2, $3, $4, $5)',
      [c.id, c.name, c.slug, c.description, c.createdAt]
    );
  }
  for (const p of SEED_PRODUCTS) {
    await db.query(
      `insert into products (id, sku, name, category_id, price_khr, cost_khr, stock, low_stock_threshold, unit,
                             description, spice_options, image_url, featured, active, created_at, updated_at)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)`,
      [p.id, p.sku, p.name, p.categoryId, p.priceKhr, p.costKhr, p.stock, p.lowStockThreshold, p.unit,
       p.description, p.spiceOptions, p.imageUrl, p.featured, p.active, p.createdAt, p.updatedAt]
    );
  }
  // Demo products that start low count as already alerted (see stockAlerts.ts).
  await db.query(
    'update products set low_alert_sent = stock <= low_stock_threshold, out_alert_sent = stock = 0'
  );
  for (const c of SEED_CUSTOMERS) {
    await db.query(
      `insert into customers (id, name, phone, address, note, created_at) values ($1, $2, $3, $4, $5, $6)
       on conflict (phone_key) do nothing`,
      [c.id, c.name, c.phone, c.address, c.note, c.createdAt]
    );
  }
  for (const o of SEED_ORDERS) {
    await db.query(
      `insert into orders (id, code, customer_id, customer_name, customer_phone, delivery_address, note,
                           payment_method, status, subtotal_khr, delivery_fee_khr, total_khr, created_at, updated_at)
       values ($1, $2, (select id from customers where id = $3), $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)`,
      [o.id, o.code, o.customerId, o.customerName, o.customerPhone, o.deliveryAddress, o.note, o.paymentMethod,
       o.status, o.subtotalKhr, o.deliveryFeeKhr, o.totalKhr, o.createdAt, o.updatedAt]
    );
    let line = 0;
    for (const it of o.items) {
      await db.query(
        `insert into order_items (order_id, line_no, product_id, product_name, sku, unit_price_khr, unit_cost_khr,
                                  quantity, spice_option, image_url)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
        [o.id, ++line, it.productId, it.productName, it.sku, it.unitPriceKhr, it.unitCostKhr, it.quantity,
         it.spiceOption, it.imageUrl]
      );
    }
  }
  for (const sm of SEED_STOCK_MOVEMENTS) {
    await db.query(
      `insert into stock_movements (id, product_id, product_name, delta, resulting_stock, reason, created_by, created_at)
       values ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [sm.id, sm.productId, sm.productName, sm.delta, sm.resultingStock, sm.reason, sm.createdBy, sm.createdAt]
    );
  }
  for (const e of SEED_EXPENSES) {
    await db.query(
      `insert into expenses (id, title, category, amount_khr, date, note, created_by)
       values ($1, $2, $3, $4, $5, $6, $7)`,
      [e.id, e.title, e.category, e.amountKhr, e.date.slice(0, 10), e.note, e.createdBy]
    );
  }
  for (const q of SEED_INQUIRIES) {
    await db.query(
      'insert into inquiries (id, name, phone, subject, message, created_at) values ($1, $2, $3, $4, $5, $6)',
      [q.id, q.name, q.phone, q.subject, q.message, q.createdAt]
    );
  }
}

// Demo staff, all with the given password. Existing accounts are untouched.
export async function seedStaff(db: PoolClient, password: string): Promise<number> {
  const hash = await hashPassword(password);
  let added = 0;
  for (const s of SEED_STAFF) {
    const { rowCount } = await db.query(
      `insert into staff (id, name, email, phone, role, active, password_hash, created_at)
       values ($1, $2, $3, $4, $5, $6, $7, $8) on conflict do nothing`,
      [s.id, s.name, s.email, s.phone, s.role, s.active, hash, s.createdAt]
    );
    added += rowCount ?? 0;
  }
  return added;
}
