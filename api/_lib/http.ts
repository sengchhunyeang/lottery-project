// Small HTTP helpers: JSON responses, errors with Khmer messages the app can
// show as-is, body validation and cookies.

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export function json(data: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      ...headers,
    },
  });
}

export function errorResponse(err: unknown): Response {
  if (err instanceof HttpError) return json({ error: err.message }, err.status);
  const pgErr = err as { code?: string; constraint?: string; message?: string };
  // Unique / check / foreign-key violations are the caller's mistake, not a crash.
  if (pgErr?.code === '23505') return json({ error: duplicateMessage(pgErr.constraint) }, 409);
  if (pgErr?.code === '23514') return json({ error: 'ទិន្នន័យមិនត្រឹមត្រូវ' }, 400);
  if (pgErr?.code === '23503') return json({ error: 'ទិន្នន័យនេះកំពុងត្រូវបានប្រើ ឬមិនមាន' }, 409);
  console.error('[api]', err);
  return json({ error: 'កំហុសម៉ាស៊ីនមេ សូមព្យាយាមម្តងទៀត' }, 500);
}

function duplicateMessage(constraint?: string): string {
  if (constraint?.includes('sku')) return 'លេខកូដ SKU នេះមានរួចហើយ';
  if (constraint?.includes('slug')) return 'ប្រភេទនេះមានរួចហើយ';
  if (constraint?.includes('email')) return 'អ៊ីមែលនេះមានរួចហើយ';
  if (constraint?.includes('phone')) return 'លេខទូរស័ព្ទនេះមានរួចហើយ';
  return 'ទិន្នន័យនេះមានរួចហើយ';
}

export async function readJson(request: Request): Promise<Record<string, unknown>> {
  // Requiring JSON also blocks cross-site form posts (CSRF): a plain HTML form
  // cannot send application/json.
  if (!(request.headers.get('content-type') ?? '').includes('application/json')) {
    throw new HttpError(415, 'Content-Type must be application/json');
  }
  try {
    const body = await request.json();
    if (body && typeof body === 'object' && !Array.isArray(body)) return body as Record<string, unknown>;
  } catch {
    // fall through
  }
  throw new HttpError(400, 'Invalid JSON body');
}

// --- field readers: throw a 400 with a readable message when invalid -------
export function str(body: Record<string, unknown>, key: string, opts: { min?: number; max?: number; optional?: boolean } = {}): string {
  const v = body[key];
  if (v === undefined || v === null) {
    if (opts.optional) return '';
    throw new HttpError(400, `ខ្វះ ${key}`);
  }
  if (typeof v !== 'string') throw new HttpError(400, `${key} ត្រូវតែជាអក្សរ`);
  const s = v.trim();
  if (opts.min !== undefined && s.length < opts.min) throw new HttpError(400, `${key} ខ្លីពេក`);
  if (s.length > (opts.max ?? 2000)) throw new HttpError(400, `${key} វែងពេក`);
  return s;
}

export function int(body: Record<string, unknown>, key: string, opts: { min?: number; max?: number } = {}): number {
  const v = body[key];
  const n = typeof v === 'string' && v.trim() !== '' ? Number(v) : v;
  if (typeof n !== 'number' || !Number.isInteger(n)) throw new HttpError(400, `${key} ត្រូវតែជាចំនួនគត់`);
  if (opts.min !== undefined && n < opts.min) throw new HttpError(400, `${key} តូចពេក`);
  if (opts.max !== undefined && n > opts.max) throw new HttpError(400, `${key} ធំពេក`);
  return n;
}

export function bool(body: Record<string, unknown>, key: string): boolean {
  const v = body[key];
  if (typeof v !== 'boolean') throw new HttpError(400, `${key} ត្រូវតែជា true/false`);
  return v;
}

export function strList(body: Record<string, unknown>, key: string, max = 30): string[] {
  const v = body[key];
  if (!Array.isArray(v) || v.length > max || v.some((x) => typeof x !== 'string')) {
    throw new HttpError(400, `${key} ត្រូវតែជាបញ្ជីអក្សរ`);
  }
  return (v as string[]).map((s) => s.trim()).filter(Boolean);
}

export function oneOf<T extends string>(body: Record<string, unknown>, key: string, values: readonly T[]): T {
  const v = body[key];
  if (typeof v !== 'string' || !values.includes(v as T)) throw new HttpError(400, `${key} មិនត្រឹមត្រូវ`);
  return v as T;
}

export function has(body: Record<string, unknown>, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(body, key) && body[key] !== undefined;
}

export function getCookie(request: Request, name: string): string | null {
  const header = request.headers.get('cookie') ?? '';
  for (const part of header.split(';')) {
    const [k, ...rest] = part.trim().split('=');
    if (k === name) return decodeURIComponent(rest.join('='));
  }
  return null;
}

export function isHttps(request: Request): boolean {
  return (request.headers.get('x-forwarded-proto') ?? new URL(request.url).protocol.replace(':', '')) === 'https';
}
