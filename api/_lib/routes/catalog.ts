// Catalogue: categories, products and stock adjustments.
import { requireStaff, type Role } from '../auth.js';
import { newId, query, tx } from '../db.js';
import { bool, has, HttpError, int, json, readJson, str, strList } from '../http.js';
import { category, CATEGORY_COLS, movement, MOVEMENT_COLS, product, PRODUCT_COLS } from '../mappers.js';
import { appBaseUrl } from '../telegram.js';
import { checkStockAlerts, sendStockAlerts } from '../stockAlerts.js';

const CATALOG_ROLES: readonly Role[] = ['admin', 'stock_manager'];
const MAX_KHR = 100_000_000;

// ---- categories ----------------------------------------------------------
function slugify(s: string): string {
  const ascii = s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return ascii || `cat-${Date.now().toString(36)}`;
}

export async function createCategory(request: Request): Promise<Response> {
  await requireStaff(request, CATALOG_ROLES);
  const body = await readJson(request);
  const name = str(body, 'name', { min: 1, max: 80 });
  const slug = slugify(str(body, 'slug', { optional: true, max: 80 }) || name);
  const description = str(body, 'description', { optional: true, max: 500 });
  const [row] = await query(
    `insert into categories (id, name, slug, description) values ($1, $2, $3, $4) returning ${CATEGORY_COLS}`,
    [newId('cat'), name, slug, description]
  );
  return json({ category: category(row) }, 201);
}

export async function updateCategory(request: Request, id: string): Promise<Response> {
  await requireStaff(request, CATALOG_ROLES);
  const body = await readJson(request);
  const name = has(body, 'name') ? str(body, 'name', { min: 1, max: 80 }) : null;
  const slug = has(body, 'slug') ? slugify(str(body, 'slug', { max: 80 })) : null;
  const description = has(body, 'description') ? str(body, 'description', { optional: true, max: 500 }) : null;
  const [row] = await query(
    `update categories set name = coalesce($2, name), slug = coalesce($3, slug),
            description = coalesce($4, description)
      where id = $1 returning ${CATEGORY_COLS}`,
    [id, name, slug, description]
  );
  if (!row) throw new HttpError(404, 'រកមិនឃើញប្រភេទ');
  return json({ category: category(row) });
}

export async function deleteCategory(request: Request, id: string): Promise<Response> {
  await requireStaff(request, CATALOG_ROLES);
  const [inUse] = await query('select count(*) as n from products where category_id = $1', [id]);
  if (inUse.n > 0) throw new HttpError(409, 'មិនអាចលុបប្រភេទដែលកំពុងមានផលិតផលប្រើប្រាស់បានទេ');
  const rows = await query('delete from categories where id = $1 returning id', [id]);
  if (rows.length === 0) throw new HttpError(404, 'រកមិនឃើញប្រភេទ');
  return json({ ok: true });
}

// ---- products ------------------------------------------------------------
function readProductFields(body: Record<string, unknown>, partial: boolean) {
  const f: Record<string, unknown> = {};
  const want = (k: string) => !partial || has(body, k);
  if (want('name')) f.name = str(body, 'name', { min: 2, max: 120 });
  if (want('sku')) {
    const sku = str(body, 'sku', { max: 24 });
    if (!/^[A-Za-z0-9_-]{3,24}$/.test(sku)) throw new HttpError(400, 'លេខកូដ SKU ត្រូវមាន ៣-២៤ តួអក្សរឡាតាំង ឬលេខ');
    f.sku = sku;
  }
  if (want('categoryId')) f.category_id = str(body, 'categoryId', { min: 1, max: 80 });
  if (want('priceKhr')) f.price_khr = int(body, 'priceKhr', { min: 1, max: MAX_KHR });
  if (want('costKhr')) f.cost_khr = int(body, 'costKhr', { min: 0, max: MAX_KHR });
  if (want('stock')) f.stock = int(body, 'stock', { min: 0, max: 1_000_000 });
  if (want('lowStockThreshold')) f.low_stock_threshold = int(body, 'lowStockThreshold', { min: 0, max: 1_000_000 });
  if (want('unit')) f.unit = str(body, 'unit', { optional: true, max: 60 });
  if (want('description')) f.description = str(body, 'description', { optional: true, max: 2000 });
  if (want('spiceOptions')) f.spice_options = strList(body, 'spiceOptions', 12);
  if (want('imageUrl')) {
    const url = str(body, 'imageUrl', { optional: true, max: 300 });
    // Only images this app serves: bundled assets or uploads in Object Storage.
    if (url && !url.startsWith('/src/assets/') && !url.startsWith('/api/file?key=')) {
      throw new HttpError(400, 'រូបភាពមិនត្រឹមត្រូវ');
    }
    f.image_url = url;
  }
  if (want('featured')) f.featured = bool(body, 'featured');
  if (want('active')) f.active = bool(body, 'active');
  return f;
}

export async function createProduct(request: Request): Promise<Response> {
  const staff = await requireStaff(request, CATALOG_ROLES);
  const f = readProductFields(await readJson(request), false);
  const created = await tx(async (db) => {
    const id = newId('prod');
    const cols = Object.keys(f);
    const { rows: [row] } = await db.query(
      `insert into products (id, ${cols.join(', ')}) values ($1, ${cols.map((_, i) => `$${i + 2}`).join(', ')})
       returning ${PRODUCT_COLS}`,
      [id, ...Object.values(f)]
    );
    if (row.stock > 0) {
      await db.query(
        `insert into stock_movements (id, product_id, product_name, delta, resulting_stock, reason, created_by)
         values ($1, $2, $3, $4, $4, 'បន្ថែមផលិតផលថ្មី', $5)`,
        [newId('sm'), id, row.name, row.stock, staff.name]
      );
    }
    // A new product starts out "already alerted" if it is created low: no
    // alert for that, only for later crossings.
    await checkStockAlerts(db, [id]);
    return row;
  });
  return json({ product: product(created) }, 201);
}

export async function updateProduct(request: Request, id: string): Promise<Response> {
  const staff = await requireStaff(request, CATALOG_ROLES);
  const f = readProductFields(await readJson(request), true);
  if (Object.keys(f).length === 0) throw new HttpError(400, 'គ្មានអ្វីត្រូវកែទេ');
  const updated = await tx(async (db) => {
    const { rows: [before] } = await db.query('select stock from products where id = $1 for update', [id]);
    if (!before) throw new HttpError(404, 'រកមិនឃើញផលិតផល');
    const cols = Object.keys(f);
    const { rows: [row] } = await db.query(
      `update products set ${cols.map((c, i) => `${c} = $${i + 2}`).join(', ')}, updated_at = now()
        where id = $1 returning ${PRODUCT_COLS}`,
      [id, ...Object.values(f)]
    );
    // Stock edited in the product form still goes in the stock ledger.
    if (row.stock !== before.stock) {
      await db.query(
        `insert into stock_movements (id, product_id, product_name, delta, resulting_stock, reason, created_by)
         values ($1, $2, $3, $4, $5, 'កែចំនួនស្តុកក្នុងទម្រង់ផលិតផល', $6)`,
        [newId('sm'), id, row.name, row.stock - before.stock, row.stock, staff.name]
      );
    }
    // Stock or threshold may have changed.
    return { row, alerts: await checkStockAlerts(db, [id]) };
  });
  const telegram = await sendStockAlerts(updated.alerts, appBaseUrl(request));
  return json({ product: product(updated.row), telegram });
}

export async function deleteProduct(request: Request, id: string): Promise<Response> {
  await requireStaff(request, CATALOG_ROLES);
  const rows = await query('delete from products where id = $1 returning id', [id]);
  if (rows.length === 0) throw new HttpError(404, 'រកមិនឃើញផលិតផល');
  return json({ ok: true });
}

// ---- stock ---------------------------------------------------------------
// POST /api/stock/adjust { productId, delta, reason }
export async function adjustStock(request: Request): Promise<Response> {
  const staff = await requireStaff(request, CATALOG_ROLES);
  const body = await readJson(request);
  const productId = str(body, 'productId', { max: 80 });
  const delta = int(body, 'delta', { min: -1_000_000, max: 1_000_000 });
  if (delta === 0) throw new HttpError(400, 'ចំនួនត្រូវតែខុសពី ០');
  const reason = str(body, 'reason', { optional: true, max: 200 }) || (delta > 0 ? 'បន្ថែមស្តុក' : 'កាត់ស្តុក');
  const result = await tx(async (db) => {
    const { rows: [before] } = await db.query('select stock from products where id = $1 for update', [productId]);
    if (!before) throw new HttpError(404, 'រកមិនឃើញផលិតផល');
    const { rows: [row] } = await db.query(
      `update products set stock = greatest(0, stock + $2), updated_at = now() where id = $1 returning ${PRODUCT_COLS}`,
      [productId, delta]
    );
    const { rows: [m] } = await db.query(
      `insert into stock_movements (id, product_id, product_name, delta, resulting_stock, reason, created_by)
       values ($1, $2, $3, $4, $5, $6, $7) returning ${MOVEMENT_COLS}`,
      [newId('sm'), productId, row.name, row.stock - before.stock, row.stock, reason, staff.name]
    );
    const alerts = await checkStockAlerts(db, [productId]);
    return { product: product(row), movement: movement(m), alerts };
  });
  const telegram = await sendStockAlerts(result.alerts, appBaseUrl(request));
  return json({ product: result.product, movement: result.movement, telegram });
}
