// Product images in Neon Object Storage (private bucket "uploads").
import { requireStaff } from '../auth.js';
import { query } from '../db.js';
import { HttpError, json } from '../http.js';
import { BUCKET, fileUrl, getFiles } from '../storage.js';

const TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};
// Vercel Functions accept request bodies up to 4.5 MB.
const MAX_BYTES = 4 * 1024 * 1024;
const URL_TTL = 3600; // seconds

// POST /api/upload: image bytes as the body. Staff who manage the menu only.
// The image/* Content-Type also blocks cross-site form posts.
export async function upload(request: Request): Promise<Response> {
  await requireStaff(request, ['admin', 'stock_manager']);
  const type = (request.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase();
  const ext = TYPES[type];
  if (!ext) throw new HttpError(415, 'សូមជ្រើសរូបភាព JPG, PNG, WebP ឬ GIF');
  const bytes = new Uint8Array(await request.arrayBuffer());
  if (bytes.byteLength === 0) throw new HttpError(400, 'ឯកសារទទេ');
  if (bytes.byteLength > MAX_BYTES) throw new HttpError(413, 'រូបភាពធំជាង 4 MB');
  // A new key per upload, so a cached image is never stale.
  const key = `products/${crypto.randomUUID()}.${ext}`;
  await getFiles().upload(key, bytes, { contentType: type });
  return json({ key, url: fileUrl(key), size: bytes.byteLength }, 201);
}

// GET /api/file?key=products/<uuid>.jpg: redirect to a short-lived signed link.
export async function file(request: Request): Promise<Response> {
  const key = new URL(request.url).searchParams.get('key') ?? '';
  if (!/^products\/[0-9a-f-]{36}\.(jpg|png|webp|gif)$/.test(key)) throw new HttpError(400, 'Bad key');
  const url = await getFiles().url(key, { expiresIn: URL_TTL });
  return new Response(null, {
    status: 302,
    headers: { location: url, 'cache-control': `public, max-age=${URL_TTL - 300}` },
  });
}

// GET /api/health: Postgres and Object Storage reachable?
export async function health(): Promise<Response> {
  const out: Record<string, unknown> = {};
  let ok = true;
  try {
    const [r] = await query(
      `select split_part(version(), ' ', 2) as version,
              (select count(*) from products) as products,
              (select count(*) from orders) as orders,
              (select count(*) from staff) as staff`
    );
    out.postgres = { ok: true, ...r };
  } catch (err) {
    ok = false;
    out.postgres = { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
  try {
    const list = await getFiles().list({ prefix: 'products/', limit: 5 });
    out.storage = { ok: true, bucket: BUCKET, sample: list.items.length };
  } catch (err) {
    ok = false;
    out.storage = { ok: false, bucket: BUCKET, error: err instanceof Error ? err.message : String(err) };
  }
  return json({ ok, ...out }, ok ? 200 : 503);
}
