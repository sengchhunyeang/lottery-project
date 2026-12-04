// Staff sign-in: scrypt password hashes, random session tokens in an
// HttpOnly cookie, and only the token's sha256 stored in the database.
import { createHash, randomBytes, scrypt as scryptCb, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { query } from './db.js';
import { getCookie, HttpError, isHttps } from './http.js';

const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>;

export type Role = 'admin' | 'cashier' | 'stock_manager' | 'delivery';
export const ROLES: readonly Role[] = ['admin', 'cashier', 'stock_manager', 'delivery'];

export interface SessionStaff {
  userId: string;
  name: string;
  email: string;
  role: Role;
}

const COOKIE = 'chaphouy_session';
const SESSION_DAYS = 7;

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const hash = await scrypt(password, salt, 64);
  return `scrypt$${salt.toString('hex')}$${hash.toString('hex')}`;
}

export async function verifyPassword(password: string, stored: string | null): Promise<boolean> {
  if (!stored) return false;
  const [kind, saltHex, hashHex] = stored.split('$');
  if (kind !== 'scrypt' || !saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, 'hex');
  const actual = await scrypt(password, Buffer.from(saltHex, 'hex'), expected.length);
  return timingSafeEqual(actual, expected);
}

export function validatePassword(password: string): void {
  if (password.length < 8) throw new HttpError(400, 'ពាក្យសម្ងាត់ត្រូវមានយ៉ាងតិច ៨ តួអក្សរ');
  if (password.length > 200) throw new HttpError(400, 'ពាក្យសម្ងាត់វែងពេក');
}

const sha256 = (s: string) => createHash('sha256').update(s).digest('hex');

export async function createSession(staffId: string, request: Request): Promise<string> {
  const token = randomBytes(32).toString('base64url');
  await query(
    `insert into sessions (token_hash, staff_id, expires_at)
     values ($1, $2, now() + make_interval(days => $3))`,
    [sha256(token), staffId, SESSION_DAYS]
  );
  // Housekeeping: drop expired sessions now and then.
  if (Math.random() < 0.1) await query('delete from sessions where expires_at < now()');
  return sessionCookie(token, SESSION_DAYS * 86400, request);
}

export function sessionCookie(token: string, maxAge: number, request: Request): string {
  const secure = isHttps(request) ? '; Secure' : '';
  return `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`;
}

export async function destroySession(request: Request): Promise<void> {
  const token = getCookie(request, COOKIE);
  if (token) await query('delete from sessions where token_hash = $1', [sha256(token)]);
}

export async function getSessionStaff(request: Request): Promise<SessionStaff | null> {
  const token = getCookie(request, COOKIE);
  if (!token) return null;
  const rows = await query<{ id: string; name: string; email: string; role: Role }>(
    `select s.id, s.name, s.email, s.role
       from sessions x join staff s on s.id = x.staff_id
      where x.token_hash = $1 and x.expires_at > now() and s.active`,
    [sha256(token)]
  );
  const r = rows[0];
  return r ? { userId: r.id, name: r.name, email: r.email, role: r.role } : null;
}

// Throws 401 when signed out, 403 when the role may not do this.
export async function requireStaff(request: Request, roles?: readonly Role[]): Promise<SessionStaff> {
  const staff = await getSessionStaff(request);
  if (!staff) throw new HttpError(401, 'សូមចូលប្រព័ន្ធជាមុនសិន');
  if (roles && !roles.includes(staff.role)) throw new HttpError(403, 'តួនាទីរបស់អ្នកមិនមានសិទ្ធិធ្វើសកម្មភាពនេះទេ');
  return staff;
}
