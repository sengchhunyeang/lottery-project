// POST /api/notify: send a Telegram message from the back office.
//   { type: 'test' }                                   check the bot works
//   { type: 'summary' }                                every low / out-of-stock product in one message
//   { type: 'report' }                                 the daily sales & expense report (Excel file), now
//   { type: 'low' | 'out', name, remaining, threshold, productId? } a single stock alert (manual resend)
// Each message carries a button that opens the stock page.
// Automatic alerts on stock changes are sent by the server itself (stockAlerts.ts).
import { requireStaff } from '../auth.js';
import { sendDailyReport } from '../dailyReport.js';
import { query } from '../db.js';
import { HttpError, int, json, oneOf, readJson, str } from '../http.js';
import {
  appBaseUrl,
  dailySummaryMessage,
  formatPhnomPenhTime,
  sendTelegram,
  stockAlertMessage,
  stockPageUrl,
  telegramConfigured,
  TelegramError,
} from '../telegram.js';

const TYPES = ['test', 'summary', 'report', 'low', 'out'] as const;

export async function notify(request: Request): Promise<Response> {
  const staff = await requireStaff(request, ['admin', 'stock_manager']);
  const body = await readJson(request);
  const type = oneOf(body, 'type', TYPES);

  let text: string;
  let count = 0;
  const base = appBaseUrl(request);
  let link = { text: '📦 បើកទំព័រស្តុក', url: stockPageUrl(base) };
  if (type === 'report') {
    if (!telegramConfigured()) {
      throw new HttpError(503, 'Telegram មិនទាន់បានកំណត់ទេ (TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID)');
    }
    try {
      await sendDailyReport(base);
    } catch (err) {
      if (err instanceof TelegramError) {
        console.error('[telegram] report failed:', err.message);
        throw new HttpError(502, err.message);
      }
      throw err;
    }
    return json({ ok: true, count: 0 });
  }
  if (type === 'test') {
    text = `✅ <b>សារសាកល្បង</b>\nBot ភ្ជាប់បានជោគជ័យ។\n👤 ${staff.name.replace(/[<>&]/g, '')}\n🕒 ${formatPhnomPenhTime()}`;
  } else if (type === 'summary') {
    const rows = await query<{ name: string; stock: number; low_stock_threshold: number }>(
      `select name, stock, low_stock_threshold from products
        where active and stock <= low_stock_threshold
        order by stock, name`
    );
    count = rows.length;
    text = dailySummaryMessage(rows.map((r) => ({ name: r.name, stock: r.stock, threshold: r.low_stock_threshold })));
    link = { text: '📦 មើលមុខជិតអស់ / អស់ស្តុក', url: stockPageUrl(base, { filter: 'alerts' }) };
  } else {
    text = stockAlertMessage({
      type,
      name: str(body, 'name', { min: 1, max: 120 }),
      remaining: int(body, 'remaining', { min: 0, max: 1_000_000 }),
      threshold: int(body, 'threshold', { min: 0, max: 1_000_000 }),
    });
    const productId = str(body, 'productId', { optional: true, max: 80 });
    if (productId && !/^[A-Za-z0-9_-]+$/.test(productId)) throw new HttpError(400, 'productId មិនត្រឹមត្រូវ');
    link = { text: '📦 ពិនិត្យ / បន្ថែមស្តុក', url: stockPageUrl(base, { productId: productId || undefined }) };
  }

  if (!telegramConfigured()) {
    throw new HttpError(503, 'Telegram មិនទាន់បានកំណត់ទេ (TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID)');
  }
  try {
    await sendTelegram(text, link);
  } catch (err) {
    if (err instanceof TelegramError) {
      console.error('[telegram] notify failed:', err.message);
      throw new HttpError(502, err.message);
    }
    throw err;
  }
  return json({ ok: true, count });
}
