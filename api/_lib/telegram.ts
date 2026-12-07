// Telegram Bot client. Runs on the server only: the bot token is read from
// TELEGRAM_BOT_TOKEN and never reaches the browser or an error message.

export type AlertType = 'low' | 'out';

export interface StockAlertInfo {
  name: string;
  remaining: number;
  threshold: number;
  type: AlertType;
}

export class TelegramError extends Error {}

const TIME_ZONE = 'Asia/Phnom_Penh';
const MAX_MESSAGE = 4000; // Telegram's limit is 4096 characters

export function telegramConfigured(): boolean {
  return Boolean(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID);
}

// parse_mode HTML: product names are user text, so escape them.
export function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// Public address of the app, for links in messages: APP_URL if set, else
// Vercel's production domain, else the address this request came in on.
export function appBaseUrl(request?: Request): string {
  const fromEnv = process.env.APP_URL?.trim();
  if (fromEnv && /^https?:\/\//.test(fromEnv)) return fromEnv.replace(/\/+$/, '');
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercel) return `https://${vercel}`;
  return request ? new URL(request.url).origin : '';
}

// Back-office stock page; with a product, that product is preselected in the
// adjust form so staff can restock in one step.
export function stockPageUrl(base: string, opts: { productId?: string; filter?: 'alerts' } = {}): string {
  const q = new URLSearchParams();
  if (opts.productId) q.set('product', opts.productId);
  if (opts.filter) q.set('filter', opts.filter);
  const qs = q.toString();
  return `${base}/admin/inventory${qs ? `?${qs}` : ''}`;
}

export interface MessageLink {
  text: string;
  url: string;
}

// e.g. "07/12/2026 14:05" in Phnom Penh time, whatever the server's zone.
export function formatPhnomPenhTime(date: Date = new Date()): string {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: TIME_ZONE,
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(date)
      .map((p) => [p.type, p.value])
  );
  return `${parts.day}/${parts.month}/${parts.year} ${parts.hour}:${parts.minute}`;
}

export function stockAlertMessage(a: StockAlertInfo, now: Date = new Date()): string {
  const title = a.type === 'out' ? '🚨 <b>អស់ស្តុកហើយ</b>' : '⚠️ <b>ស្តុកជិតអស់</b>';
  return [
    title,
    `📦 ផលិតផល: ${escapeHtml(a.name)}`,
    `📉 នៅសល់: ${a.remaining}`,
    `🔔 កម្រិតជូនដំណឹង: ${a.threshold}`,
    `🕒 ${formatPhnomPenhTime(now)}`,
  ].join('\n');
}

export function dailySummaryMessage(
  products: { name: string; stock: number; threshold: number }[],
  now: Date = new Date()
): string {
  const head = `📋 <b>សង្ខេបស្តុកប្រចាំថ្ងៃ</b>\n🕒 ${formatPhnomPenhTime(now)}`;
  if (products.length === 0) return `${head}\n\n✅ ផលិតផលទាំងអស់មានស្តុកគ្រប់គ្រាន់`;
  const out = products.filter((p) => p.stock <= 0);
  const low = products.filter((p) => p.stock > 0);
  const lines = [head];
  if (out.length) {
    lines.push('', `🚨 <b>អស់ស្តុក (${out.length})</b>`);
    for (const p of out) lines.push(`• ${escapeHtml(p.name)}: 0 / ${p.threshold}`);
  }
  if (low.length) {
    lines.push('', `⚠️ <b>ជិតអស់ (${low.length})</b>`);
    for (const p of low) lines.push(`• ${escapeHtml(p.name)}: ${p.stock} / ${p.threshold}`);
  }
  let text = lines.join('\n');
  if (text.length > MAX_MESSAGE) text = `${text.slice(0, MAX_MESSAGE - 20).replace(/\n[^\n]*$/, '')}\n…`;
  return text;
}

// Throws TelegramError with a readable message. The message never contains
// the token (it is part of the URL, which we never echo).
// With a link: a button under the message (Telegram accepts only public https
// URLs there), or a plain link in the text for http://localhost in dev.
export async function sendTelegram(text: string, link?: MessageLink): Promise<void> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) throw new TelegramError('Telegram មិនទាន់បានកំណត់ (TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID)');
  let res: Response;
  try {
    res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(withLink({ chat_id: chatId, text, parse_mode: 'HTML', disable_web_page_preview: true }, link)),
      signal: AbortSignal.timeout(6000),
    });
  } catch {
    throw new TelegramError('មិនអាចភ្ជាប់ទៅ Telegram បានទេ');
  }
  if (!res.ok) {
    const data = (await res.json().catch(() => null)) as { description?: string } | null;
    throw new TelegramError(`Telegram បដិសេធ (${res.status}): ${data?.description ?? 'unknown error'}`);
  }
}

export function withLink(payload: { text: string } & Record<string, unknown>, link?: MessageLink) {
  if (!link || !/^https?:\/\//.test(link.url)) return payload;
  if (link.url.startsWith('https://')) {
    return { ...payload, reply_markup: { inline_keyboard: [[{ text: link.text, url: link.url }]] } };
  }
  return { ...payload, text: `${payload.text}\n\n🔗 <a href="${escapeHtml(link.url)}">${escapeHtml(link.text)}</a>` };
}

// Sends a file (e.g. the Excel report) with an HTML caption (max 1024
// characters) and an optional button. Same error rules as sendTelegram.
export async function sendTelegramDocument(
  file: { data: Buffer; name: string; type: string },
  caption: string,
  link?: MessageLink
): Promise<void> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) throw new TelegramError('Telegram មិនទាន់បានកំណត់ (TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID)');
  const form = new FormData();
  form.set('chat_id', chatId);
  form.set('caption', caption.slice(0, 1024));
  form.set('parse_mode', 'HTML');
  if (link?.url.startsWith('https://')) {
    form.set('reply_markup', JSON.stringify({ inline_keyboard: [[{ text: link.text, url: link.url }]] }));
  }
  form.set('document', new Blob([new Uint8Array(file.data)], { type: file.type }), file.name);
  let res: Response;
  try {
    res = await fetch(`https://api.telegram.org/bot${token}/sendDocument`, {
      method: 'POST',
      body: form,
      signal: AbortSignal.timeout(20000),
    });
  } catch {
    throw new TelegramError('មិនអាចភ្ជាប់ទៅ Telegram បានទេ');
  }
  if (!res.ok) {
    const data = (await res.json().catch(() => null)) as { description?: string } | null;
    throw new TelegramError(`Telegram បដិសេធ (${res.status}): ${data?.description ?? 'unknown error'}`);
  }
}
