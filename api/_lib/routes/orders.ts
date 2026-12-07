// Orders: public checkout and tracking, staff status changes.
import { requireStaff } from '../auth.js';
import { getPool, newId, tx } from '../db.js';
import { HttpError, int, json, oneOf, readJson, str } from '../http.js';
import { waitUntil } from '@vercel/functions';
import { loadOrders } from '../mappers.js';
import { appBaseUrl } from '../telegram.js';
import { checkStockAlerts, sendStockAlerts, type PendingAlert } from '../stockAlerts.js';

const PAYMENT_METHODS = ['cod', 'aba_khqr', 'wing'] as const;
const STATUSES = ['pending', 'confirmed', 'delivering', 'completed', 'cancelled'] as const;
const SYSTEM_USER = 'ប្រព័ន្ធស្វ័យប្រវត្តិ';

// POST /api/orders: place an order from the cart. Prices, delivery fee, stock
// and the order code are all decided here, never trusted from the browser.
export async function placeOrder(request: Request): Promise<Response> {
  const body = await readJson(request);
  const customerName = str(body, 'customerName', { min: 2, max: 100 });
  const customerPhone = str(body, 'customerPhone', { max: 20 });
  const phoneDigits = customerPhone.replace(/\s+/g, '');
  if (!/^0\d{7,9}$/.test(phoneDigits) && !/^\+855\d{8,9}$/.test(phoneDigits)) {
    throw new HttpError(400, 'សូមបញ្ចូលលេខទូរស័ព្ទកម្ពុជាត្រឹមត្រូវ (ឧ. 012 345 678)។');
  }
  const deliveryAddress = str(body, 'deliveryAddress', { min: 6, max: 300 });
  const note = str(body, 'note', { optional: true, max: 500 });
  const paymentMethod = oneOf(body, 'paymentMethod', PAYMENT_METHODS);

  const rawItems = body.items;
  if (!Array.isArray(rawItems) || rawItems.length === 0) throw new HttpError(400, 'រទេះទិញទទេ');
  if (rawItems.length > 50) throw new HttpError(400, 'មុខទំនិញច្រើនពេក');
  const lines = rawItems.map((it) => {
    const o = (it ?? {}) as Record<string, unknown>;
    return {
      productId: str(o, 'productId', { max: 80 }),
      quantity: int(o, 'quantity', { min: 1, max: 99 }),
      spiceOption: str(o, 'spiceOption', { optional: true, max: 60 }),
    };
  });

  const created = await tx(async (db) => {
    // Lock the products in a fixed order so two checkouts cannot oversell
    // or deadlock each other.
    const ids = [...new Set(lines.map((l) => l.productId))].sort();
    const { rows: products } = await db.query(
      `select id, sku, name, price_khr, cost_khr, stock, spice_options, image_url, active
         from products where id = any($1) order by id for update`,
      [ids]
    );
    const byId = new Map(products.map((p) => [p.id, p]));
    const wanted = new Map<string, number>();
    for (const l of lines) {
      const p = byId.get(l.productId);
      if (!p || !p.active) throw new HttpError(409, 'មានផលិតផលក្នុងរទេះដែលលែងលក់ហើយ សូមពិនិត្យរទេះម្តងទៀត');
      wanted.set(p.id, (wanted.get(p.id) ?? 0) + l.quantity);
      if (l.spiceOption && p.spice_options.length > 0 && !p.spice_options.includes(l.spiceOption)) {
        throw new HttpError(400, `កម្រិតហឹរ "${l.spiceOption}" មិនមានសម្រាប់ ${p.name}`);
      }
    }
    for (const [id, qty] of wanted) {
      const p = byId.get(id)!;
      if (p.stock < qty) throw new HttpError(409, `${p.name} នៅសល់តែ ${p.stock} ប៉ុណ្ណោះ`);
    }

    const { rows: [s] } = await db.query('select delivery_fee_khr, free_delivery_threshold_khr from settings where id = 1');
    const subtotal = lines.reduce((sum, l) => sum + byId.get(l.productId)!.price_khr * l.quantity, 0);
    const deliveryFee = subtotal >= s.free_delivery_threshold_khr ? 0 : s.delivery_fee_khr;

    // Next code for this year, e.g. CH-2026-1011. The lock serialises code
    // generation so two orders never get the same number.
    await db.query("select pg_advisory_xact_lock(hashtext('order_code'))");
    const { rows: [c] } = await db.query(
      `select extract(year from now() at time zone 'Asia/Phnom_Penh')::int as year,
              coalesce(max(substring(code from '^CH-\\d{4}-(\\d+)$')::int), 1000) + 1 as next
         from orders
        where code like 'CH-' || extract(year from now() at time zone 'Asia/Phnom_Penh')::int || '-%'`
    );
    const code = `CH-${c.year}-${c.next}`;

    // Same phone = same customer (spaces ignored).
    const { rows: [cust] } = await db.query(
      `insert into customers (id, name, phone, address, note) values ($1, $2, $3, $4, $5)
       on conflict (phone_key) do update set phone = customers.phone
       returning id`,
      [newId('cust'), customerName, customerPhone, deliveryAddress, note]
    );

    const orderId = newId('ord');
    await db.query(
      `insert into orders (id, code, customer_id, customer_name, customer_phone, delivery_address, note,
                           payment_method, subtotal_khr, delivery_fee_khr, total_khr)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
      [orderId, code, cust.id, customerName, customerPhone, deliveryAddress, note, paymentMethod,
       subtotal, deliveryFee, subtotal + deliveryFee]
    );
    let lineNo = 0;
    for (const l of lines) {
      const p = byId.get(l.productId)!;
      await db.query(
        `insert into order_items (order_id, line_no, product_id, product_name, sku, unit_price_khr,
                                  unit_cost_khr, quantity, spice_option, image_url)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
        [orderId, ++lineNo, p.id, p.name, p.sku, p.price_khr, p.cost_khr, l.quantity,
         l.spiceOption || p.spice_options[0] || 'ធម្មតា', p.image_url]
      );
    }
    for (const [id, qty] of wanted) {
      const p = byId.get(id)!;
      await db.query('update products set stock = stock - $2, updated_at = now() where id = $1', [id, qty]);
      await db.query(
        `insert into stock_movements (id, product_id, product_name, delta, resulting_stock, reason, created_by)
         values ($1, $2, $3, $4, $5, $6, $7)`,
        [newId('sm'), id, p.name, -qty, p.stock - qty, `លក់ចេញតាមការបញ្ជាទិញ ${code}`, SYSTEM_USER]
      );
    }
    const alerts = await checkStockAlerts(db, [...wanted.keys()]);
    return { order: (await loadOrders(db, 'id = $1', [orderId]))[0], alerts };
  });

  // The shopper should not wait for Telegram (or see its errors): send in the
  // background; sendStockAlerts logs failures and never throws.
  if (created.alerts.length > 0) waitUntil(sendStockAlerts(created.alerts, appBaseUrl(request)));
  return json({ order: created.order }, 201);
}

// GET /api/orders/track?code=CH-2026-1002: public order status. Leaves out
// the customer's name, phone and address, since anyone can guess a code.
export async function trackOrder(request: Request): Promise<Response> {
  const code = (new URL(request.url).searchParams.get('code') ?? '').trim();
  if (!/^[A-Za-z0-9-]{4,30}$/.test(code)) throw new HttpError(400, 'លេខកូដមិនត្រឹមត្រូវ');
  const [found] = await loadOrders(getPool(), 'lower(code) = lower($1)', [code]);
  if (!found) throw new HttpError(404, 'រកមិនឃើញការបញ្ជាទិញនេះទេ');
  return json({
    order: { ...found, customerId: '', customerName: '', customerPhone: '', deliveryAddress: '', note: '',
      items: found.items.map((i) => ({ ...i, unitCostKhr: 0 })) },
  });
}

// PATCH /api/orders/:id/status. Cancelling puts the items back in stock;
// a cancelled order stays cancelled.
export async function updateOrderStatus(request: Request, id: string): Promise<Response> {
  const staff = await requireStaff(request, ['admin', 'cashier', 'delivery']);
  const body = await readJson(request);
  const status = oneOf(body, 'status', STATUSES);
  let alerts: PendingAlert[] = [];
  const updated = await tx(async (db) => {
    const { rows: [current] } = await db.query('select status, code from orders where id = $1 for update', [id]);
    if (!current) throw new HttpError(404, 'រកមិនឃើញការបញ្ជាទិញ');
    if (current.status === status) return (await loadOrders(db, 'id = $1', [id]))[0];
    if (current.status === 'cancelled') throw new HttpError(409, 'ការបញ្ជាទិញដែលបានបោះបង់ មិនអាចប្តូរស្ថានភាពបានទេ');
    await db.query('update orders set status = $2, updated_at = now() where id = $1', [id, status]);
    if (status === 'cancelled') {
      const { rows: items } = await db.query(
        `select oi.product_id, sum(oi.quantity)::int as qty from order_items oi
          where oi.order_id = $1 group by oi.product_id order by oi.product_id`,
        [id]
      );
      for (const it of items) {
        const { rows: [p] } = await db.query(
          'update products set stock = stock + $2, updated_at = now() where id = $1 returning name, stock',
          [it.product_id, it.qty]
        );
        if (!p) continue; // product was deleted since
        await db.query(
          `insert into stock_movements (id, product_id, product_name, delta, resulting_stock, reason, created_by)
           values ($1, $2, $3, $4, $5, $6, $7)`,
          [newId('sm'), it.product_id, p.name, it.qty, p.stock, `ត្រឡប់ស្តុកវិញ ពេលបោះបង់ ${current.code}`, staff.name]
        );
      }
      // Stock went back up: clears alert flags if restocked above the threshold.
      alerts = await checkStockAlerts(db, items.map((it) => it.product_id));
    }
    return (await loadOrders(db, 'id = $1', [id]))[0];
  });
  const telegram = await sendStockAlerts(alerts, appBaseUrl(request));
  return json({ order: updated, telegram });
}
