// The whole API as one Vercel Function. vercel.json rewrites /api/<path> to
// /api/main?__path=<path>; the Vite dev server does the same (vite.config.ts).
//
// SEO:     GET  sitemap.xml | robots.txt (vercel.json maps /sitemap.xml, /robots.txt here)
// Public:  GET  health | bootstrap | orders/track?code= | file?key=
// Cron:    GET  cron/daily-report (Bearer CRON_SECRET)
//          POST orders | inquiries | auth/login | auth/logout
// Staff:   POST products | categories | stock/adjust | customers | expenses | staff | upload | admin/reset-demo
//          PATCH products/:id | categories/:id | orders/:id/status | staff/:id
//          PUT  settings
//          DELETE products/:id | categories/:id | expenses/:id | staff/:id
import { errorResponse, json } from './_lib/http.js';
import * as bo from './_lib/routes/backoffice.js';
import * as cron from './_lib/routes/cron.js';
import * as cat from './_lib/routes/catalog.js';
import * as files from './_lib/routes/files.js';
import * as notify from './_lib/routes/notify.js';
import * as orders from './_lib/routes/orders.js';
import * as seo from './_lib/routes/seo.js';

type Handler = (request: Request, id: string) => Promise<Response>;

// [method, path pattern (":id" = one segment), handler]
const ROUTES: [string, string, Handler][] = [
  ['GET', 'health', () => files.health()],
  ['GET', 'sitemap.xml', (r) => seo.sitemap(r)],
  ['GET', 'robots.txt', (r) => seo.robots(r)],
  ['GET', 'bootstrap', (r) => bo.bootstrap(r)],
  ['GET', 'file', (r) => files.file(r)],
  ['POST', 'upload', (r) => files.upload(r)],

  ['POST', 'auth/login', (r) => bo.login(r)],
  ['POST', 'auth/logout', (r) => bo.logout(r)],

  ['POST', 'orders', (r) => orders.placeOrder(r)],
  ['GET', 'orders/track', (r) => orders.trackOrder(r)],
  ['PATCH', 'orders/:id/status', (r, id) => orders.updateOrderStatus(r, id)],

  ['POST', 'products', (r) => cat.createProduct(r)],
  ['PATCH', 'products/:id', (r, id) => cat.updateProduct(r, id)],
  ['DELETE', 'products/:id', (r, id) => cat.deleteProduct(r, id)],
  ['POST', 'categories', (r) => cat.createCategory(r)],
  ['PATCH', 'categories/:id', (r, id) => cat.updateCategory(r, id)],
  ['DELETE', 'categories/:id', (r, id) => cat.deleteCategory(r, id)],
  ['POST', 'stock/adjust', (r) => cat.adjustStock(r)],

  ['POST', 'customers', (r) => bo.createCustomer(r)],
  ['POST', 'expenses', (r) => bo.createExpense(r)],
  ['DELETE', 'expenses/:id', (r, id) => bo.deleteExpense(r, id)],
  ['POST', 'staff', (r) => bo.createStaff(r)],
  ['PATCH', 'staff/:id', (r, id) => bo.updateStaff(r, id)],
  ['DELETE', 'staff/:id', (r, id) => bo.deleteStaff(r, id)],
  ['PUT', 'settings', (r) => bo.updateSettings(r)],
  ['POST', 'inquiries', (r) => bo.createInquiry(r)],
  ['POST', 'admin/reset-demo', (r) => bo.resetDemo(r)],
  ['POST', 'notify', (r) => notify.notify(r)],
  ['GET', 'cron/daily-report', (r) => cron.dailyReport(r)],
];

function routePath(request: Request): string {
  const url = new URL(request.url);
  const fromRewrite = url.searchParams.get('__path');
  const raw = fromRewrite ?? url.pathname.replace(/^\/api\/?/, '');
  return raw.replace(/^\/+|\/+$/g, '');
}

function match(pattern: string, path: string): string | null {
  const p = pattern.split('/');
  const s = path.split('/');
  if (p.length !== s.length) return null;
  let id = '';
  for (let i = 0; i < p.length; i++) {
    if (p[i] === ':id') {
      if (!/^[A-Za-z0-9_-]{1,80}$/.test(s[i])) return null;
      id = decodeURIComponent(s[i]);
    } else if (p[i] !== s[i]) {
      return null;
    }
  }
  return id;
}

async function handle(request: Request): Promise<Response> {
  const path = routePath(request);
  let pathMatched = false;
  for (const [method, pattern, handler] of ROUTES) {
    const id = match(pattern, path);
    if (id === null) continue;
    pathMatched = true;
    if (method !== request.method) continue;
    try {
      return await handler(request, id);
    } catch (err) {
      return errorResponse(err);
    }
  }
  return pathMatched ? json({ error: 'Method Not Allowed' }, 405) : json({ error: 'Not Found' }, 404);
}

export const GET = handle;
export const POST = handle;
export const PUT = handle;
export const PATCH = handle;
export const DELETE = handle;

// HEAD (crawlers and link checkers asking only for headers): answer as the
// GET route would, without the body. Only for the public SEO files, so a
// HEAD never runs a database-heavy route like bootstrap.
const HEAD_PATHS = new Set(['sitemap.xml', 'robots.txt', 'health']);
export async function HEAD(request: Request): Promise<Response> {
  if (!HEAD_PATHS.has(routePath(request))) return new Response(null, { status: 405, headers: { allow: 'GET' } });
  const res = await handle(new Request(request.url, { method: 'GET', headers: request.headers }));
  return new Response(null, { status: res.status, headers: res.headers });
}
