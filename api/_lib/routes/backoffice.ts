// Back office: customers, expenses, staff, shop settings, contact messages,
// and the first data load (bootstrap).
import {
  createSession,
  destroySession,
  getSessionStaff,
  hashPassword,
  requireStaff,
  ROLES,
  sessionCookie,
  validatePassword,
  verifyPassword,
  type Role,
} from '../auth.js';
import { getPool, newId, query, tx } from '../db.js';
import { bool, has, HttpError, int, json, oneOf, readJson, str, strList } from '../http.js';
import * as m from '../mappers.js';
import { resetBusinessData } from '../seed.js';

// ---- bootstrap -----------------------------------------------------------
// GET /api/bootstrap: everything the app needs on load. Shoppers get the
// shop settings and the active menu; signed-in staff also get the back office.
export async function bootstrap(request: Request): Promise<Response> {
  const session = await getSessionStaff(request);
  const pool = getPool();
  const [settingsRows, categories, products] = await Promise.all([
    query(`select ${m.SETTINGS_COLS} from settings where id = 1`),
    query(`select ${m.CATEGORY_COLS} from categories order by created_at, name`),
    query(`select ${m.PRODUCT_COLS} from products ${session ? '' : 'where active'} order by created_at desc, id`),
  ]);
  const out: Record<string, unknown> = {
    session,
    settings: settingsRows[0] ? m.settings(settingsRows[0]) : null,
    categories: categories.map(m.category),
    products: products.map(session ? m.product : m.publicProduct),
  };
  if (session) {
    const [orders, customers, expenses, movements, staff, inquiries] = await Promise.all([
      m.loadOrders(pool),
      query(`select ${m.CUSTOMER_COLS} from customers order by created_at desc`),
      query(`select ${m.EXPENSE_COLS} from expenses order by date desc, created_at desc`),
      query(`select ${m.MOVEMENT_COLS} from stock_movements order by created_at desc limit 500`),
      query(`select ${m.STAFF_COLS} from staff order by created_at, name`),
      query(`select ${m.INQUIRY_COLS} from inquiries order by created_at desc limit 200`),
    ]);
    Object.assign(out, {
      orders,
      customers: customers.map(m.customer),
      expenses: expenses.map(m.expense),
      stockMovements: movements.map(m.movement),
      staff: staff.map(m.staffMember),
      inquiries: inquiries.map(m.inquiry),
    });
  }
  return json(out);
}

// ---- auth ----------------------------------------------------------------
export async function login(request: Request): Promise<Response> {
  const body = await readJson(request);
  const email = str(body, 'email', { min: 3, max: 200 }).toLowerCase();
  const password = typeof body.password === 'string' ? body.password : '';
  const [row] = await query(
    'select id, name, email, role, active, password_hash from staff where lower(email) = $1',
    [email]
  );
  const ok = row && row.active && (await verifyPassword(password, row.password_hash));
  if (!ok) {
    await new Promise((r) => setTimeout(r, 400)); // slow down guessing
    throw new HttpError(401, 'អ៊ីមែល ឬពាក្យសម្ងាត់មិនត្រឹមត្រូវ');
  }
  const cookie = await createSession(row.id, request);
  return json(
    { session: { userId: row.id, name: row.name, email: row.email, role: row.role } },
    200,
    { 'set-cookie': cookie }
  );
}

export async function logout(request: Request): Promise<Response> {
  await destroySession(request);
  return json({ ok: true }, 200, { 'set-cookie': sessionCookie('', 0, request) });
}

// ---- customers -----------------------------------------------------------
export async function createCustomer(request: Request): Promise<Response> {
  await requireStaff(request, ['admin', 'cashier']);
  const body = await readJson(request);
  const [row] = await query(
    `insert into customers (id, name, phone, address, note) values ($1, $2, $3, $4, $5)
     returning ${m.CUSTOMER_COLS}`,
    [
      newId('cust'),
      str(body, 'name', { min: 2, max: 100 }),
      str(body, 'phone', { min: 6, max: 20 }),
      str(body, 'address', { optional: true, max: 300 }),
      str(body, 'note', { optional: true, max: 500 }),
    ]
  );
  return json({ customer: m.customer(row) }, 201);
}

// ---- expenses ------------------------------------------------------------
const EXPENSE_CATEGORIES = ['raw_materials', 'charcoal_gas', 'spices_oil', 'packaging', 'delivery', 'utilities_rent', 'other'] as const;

export async function createExpense(request: Request): Promise<Response> {
  const staff = await requireStaff(request, ['admin']); // matches the permission table on /admin/users
  const body = await readJson(request);
  const date = str(body, 'date', { max: 10 });
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new HttpError(400, 'កាលបរិច្ឆេទមិនត្រឹមត្រូវ');
  const [row] = await query(
    `insert into expenses (id, title, category, amount_khr, date, note, created_by)
     values ($1, $2, $3, $4, $5, $6, $7) returning ${m.EXPENSE_COLS}`,
    [
      newId('exp'),
      str(body, 'title', { min: 1, max: 150 }),
      oneOf(body, 'category', EXPENSE_CATEGORIES),
      int(body, 'amountKhr', { min: 1, max: 1_000_000_000 }),
      date,
      str(body, 'note', { optional: true, max: 500 }),
      staff.name,
    ]
  );
  return json({ expense: m.expense(row) }, 201);
}

export async function deleteExpense(request: Request, id: string): Promise<Response> {
  await requireStaff(request, ['admin']);
  const rows = await query('delete from expenses where id = $1 returning id', [id]);
  if (rows.length === 0) throw new HttpError(404, 'រកមិនឃើញចំណាយ');
  return json({ ok: true });
}

// ---- staff (admin only) --------------------------------------------------
export async function createStaff(request: Request): Promise<Response> {
  await requireStaff(request, ['admin']);
  const body = await readJson(request);
  const email = str(body, 'email', { min: 3, max: 200 });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, 'អ៊ីមែលមិនត្រឹមត្រូវ');
  const password = str(body, 'password', { max: 200 });
  validatePassword(password);
  const [row] = await query(
    `insert into staff (id, name, email, phone, role, active, password_hash)
     values ($1, $2, $3, $4, $5, $6, $7) returning ${m.STAFF_COLS}`,
    [
      newId('staff'),
      str(body, 'name', { min: 2, max: 100 }),
      email,
      str(body, 'phone', { optional: true, max: 20 }),
      oneOf(body, 'role', ROLES),
      has(body, 'active') ? bool(body, 'active') : true,
      await hashPassword(password),
    ]
  );
  return json({ staff: m.staffMember(row) }, 201);
}

export async function updateStaff(request: Request, id: string): Promise<Response> {
  const me = await requireStaff(request, ['admin']);
  const body = await readJson(request);
  const role = has(body, 'role') ? oneOf(body, 'role', ROLES) : null;
  const active = has(body, 'active') ? bool(body, 'active') : null;
  // Never lock the shop out of its own back office.
  if (id === me.userId && ((role && role !== 'admin') || active === false)) {
    throw new HttpError(409, 'អ្នកមិនអាចដកសិទ្ធិ Admin ពីខ្លួនឯងបានទេ');
  }
  let passwordHash: string | null = null;
  if (has(body, 'password')) {
    const password = str(body, 'password', { max: 200 });
    validatePassword(password);
    passwordHash = await hashPassword(password);
  }
  const row = await tx(async (db) => {
    const { rows: [r] } = await db.query(
      `update staff set name = coalesce($2, name), phone = coalesce($3, phone), role = coalesce($4, role),
              active = coalesce($5, active), password_hash = coalesce($6, password_hash)
        where id = $1 returning ${m.STAFF_COLS}`,
      [
        id,
        has(body, 'name') ? str(body, 'name', { min: 2, max: 100 }) : null,
        has(body, 'phone') ? str(body, 'phone', { optional: true, max: 20 }) : null,
        role,
        active,
        passwordHash,
      ]
    );
    if (!r) throw new HttpError(404, 'រកមិនឃើញបុគ្គលិក');
    // Deactivated or new password: sign them out everywhere.
    if (active === false || passwordHash) {
      await db.query('delete from sessions where staff_id = $1', [id]);
    }
    return r;
  });
  return json({ staff: m.staffMember(row) });
}

export async function deleteStaff(request: Request, id: string): Promise<Response> {
  const me = await requireStaff(request, ['admin']);
  if (id === me.userId) throw new HttpError(409, 'អ្នកមិនអាចលុបគណនីខ្លួនឯងបានទេ');
  const rows = await query('delete from staff where id = $1 returning id', [id]);
  if (rows.length === 0) throw new HttpError(404, 'រកមិនឃើញបុគ្គលិក');
  return json({ ok: true });
}

// ---- settings (admin only) -----------------------------------------------
export async function updateSettings(request: Request): Promise<Response> {
  await requireStaff(request, ['admin']);
  const body = await readJson(request);
  const map: [string, string, () => unknown][] = [
    ['shopName', 'shop_name', () => str(body, 'shopName', { min: 1, max: 100 })],
    ['tagline', 'tagline', () => str(body, 'tagline', { optional: true, max: 200 })],
    ['phone', 'phone', () => str(body, 'phone', { optional: true, max: 40 })],
    ['email', 'email', () => str(body, 'email', { optional: true, max: 200 })],
    ['address', 'address', () => str(body, 'address', { optional: true, max: 300 })],
    ['openingHours', 'opening_hours', () => str(body, 'openingHours', { optional: true, max: 100 })],
    ['currency', 'currency', () => oneOf(body, 'currency', ['KHR', 'USD'] as const)],
    ['exchangeRate', 'exchange_rate', () => int(body, 'exchangeRate', { min: 1, max: 100_000 })],
    ['deliveryFeeKhr', 'delivery_fee_khr', () => int(body, 'deliveryFeeKhr', { min: 0, max: 10_000_000 })],
    ['freeDeliveryThresholdKhr', 'free_delivery_threshold_khr', () => int(body, 'freeDeliveryThresholdKhr', { min: 0, max: 100_000_000 })],
    ['defaultLowStockThreshold', 'default_low_stock_threshold', () => int(body, 'defaultLowStockThreshold', { min: 0, max: 100_000 })],
    ['deliveryZones', 'delivery_zones', () => strList(body, 'deliveryZones', 50)],
  ];
  const sets: string[] = [];
  const values: unknown[] = [];
  for (const [key, col, read] of map) {
    if (!has(body, key)) continue;
    values.push(read());
    sets.push(`${col} = $${values.length}`);
  }
  if (sets.length === 0) throw new HttpError(400, 'គ្មានអ្វីត្រូវកែទេ');
  const [row] = await query(
    `update settings set ${sets.join(', ')}, updated_at = now() where id = 1 returning ${m.SETTINGS_COLS}`,
    values
  );
  return json({ settings: m.settings(row) });
}

// ---- contact messages (public) -------------------------------------------
export async function createInquiry(request: Request): Promise<Response> {
  const body = await readJson(request);
  const [row] = await query(
    `insert into inquiries (id, name, phone, subject, message) values ($1, $2, $3, $4, $5)
     returning ${m.INQUIRY_COLS}`,
    [
      newId('inq'),
      str(body, 'name', { min: 2, max: 100 }),
      str(body, 'phone', { min: 6, max: 20 }),
      str(body, 'subject', { optional: true, max: 150 }),
      str(body, 'message', { min: 2, max: 2000 }),
    ]
  );
  return json({ inquiry: m.inquiry(row) }, 201);
}

// ---- demo reset (admin only) ---------------------------------------------
// Puts the menu, orders, customers, expenses and settings back to the demo
// data. Staff accounts and passwords are kept.
export async function resetDemo(request: Request): Promise<Response> {
  await requireStaff(request, ['admin']);
  await tx((db) => resetBusinessData(db));
  return json({ ok: true });
}

export type { Role };
