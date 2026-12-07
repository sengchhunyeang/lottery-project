// GET /api/cron/daily-report: called by Vercel Cron every day at 17:00
// Phnom Penh (10:00 UTC, see vercel.json). Vercel sends
// "Authorization: Bearer <CRON_SECRET>"; without the right secret the call
// is refused, so nobody else can trigger messages.
import { createHash, timingSafeEqual } from 'node:crypto';
import { buildDailyReport } from '../dailyReport.js';
import { HttpError, json } from '../http.js';
import { appBaseUrl, sendTelegram, telegramConfigured } from '../telegram.js';

const digest = (s: string) => createHash('sha256').update(s).digest();

function requireCronSecret(request: Request): void {
  const secret = process.env.CRON_SECRET;
  if (!secret) throw new HttpError(503, 'CRON_SECRET is not set');
  const given = request.headers.get('authorization') ?? '';
  if (!timingSafeEqual(digest(given), digest(`Bearer ${secret}`))) throw new HttpError(401, 'Unauthorized');
}

export async function dailyReport(request: Request): Promise<Response> {
  requireCronSecret(request);
  if (!telegramConfigured()) throw new HttpError(503, 'Telegram is not configured');
  const text = await buildDailyReport();
  try {
    await sendTelegram(text, { text: '📊 មើលរបាយការណ៍លម្អិត', url: `${appBaseUrl(request)}/admin/reports` });
  } catch (err) {
    console.error('[cron] daily report failed:', err instanceof Error ? err.message : err);
    throw new HttpError(502, 'Telegram send failed');
  }
  return json({ ok: true });
}
