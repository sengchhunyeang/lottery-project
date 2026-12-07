// Low-stock alerts. Every route that changes stock calls checkStockAlerts()
// inside its transaction, then sendStockAlerts() after the commit.
//
// Per product, two flags in the products table remember what was already sent:
//   low_alert_sent: a "low" alert went out since stock was last above the threshold
//   out_alert_sent: an "out of stock" alert went out since stock was last above 0
// So an alert goes out only when stock CROSSES into a state, not on every change,
// and restocking above the threshold clears both flags.
import { query, type Db } from './db.js';
import { sendTelegram, stockAlertMessage, stockPageUrl, telegramConfigured, type AlertType } from './telegram.js';

export interface AlertFlags {
  lowAlertSent: boolean;
  outAlertSent: boolean;
}

// Pure decision: given the flags before a change and the stock after it,
// which alert (if any) to send and what the flags become.
export function nextAlertState(
  flags: AlertFlags,
  stock: number,
  threshold: number
): { alert: AlertType | null; flags: AlertFlags } {
  if (stock > threshold) return { alert: null, flags: { lowAlertSent: false, outAlertSent: false } };
  if (stock <= 0) {
    // Low is marked sent too, so going 0 -> 3 later is not a new "low" crossing.
    return { alert: flags.outAlertSent ? null : 'out', flags: { lowAlertSent: true, outAlertSent: true } };
  }
  // 0 < stock <= threshold. Back above 0 re-arms the out-of-stock alert.
  return { alert: flags.lowAlertSent ? null : 'low', flags: { lowAlertSent: true, outAlertSent: false } };
}

export interface PendingAlert {
  productId: string;
  name: string;
  remaining: number;
  threshold: number;
  type: AlertType;
  before: AlertFlags;
  after: AlertFlags;
}

export interface TelegramReport {
  sent: number;
  failed: number;
  error?: string;
}

// Call inside the transaction, after stock was changed and with the product
// rows locked. Updates the flags and returns the alerts to send.
export async function checkStockAlerts(db: Db, productIds: string[]): Promise<PendingAlert[]> {
  if (productIds.length === 0) return [];
  const { rows } = await db.query(
    `select id, name, stock, low_stock_threshold, low_alert_sent, out_alert_sent
       from products where id = any($1) order by id`,
    [productIds]
  );
  const alerts: PendingAlert[] = [];
  for (const r of rows) {
    const before = { lowAlertSent: r.low_alert_sent, outAlertSent: r.out_alert_sent };
    const next = nextAlertState(before, r.stock, r.low_stock_threshold);
    if (next.flags.lowAlertSent !== before.lowAlertSent || next.flags.outAlertSent !== before.outAlertSent) {
      await db.query('update products set low_alert_sent = $2, out_alert_sent = $3 where id = $1', [
        r.id, next.flags.lowAlertSent, next.flags.outAlertSent,
      ]);
    }
    if (next.alert) {
      alerts.push({
        productId: r.id, name: r.name, remaining: r.stock, threshold: r.low_stock_threshold,
        type: next.alert, before, after: next.flags,
      });
    }
  }
  return alerts;
}

// Call after the commit. Never throws: a Telegram problem must not undo or
// block a stock change. A failed alert has its flag put back, so the next
// stock change tries again. baseUrl (appBaseUrl()) is for the "check stock" button.
export async function sendStockAlerts(alerts: PendingAlert[], baseUrl: string): Promise<TelegramReport> {
  const report: TelegramReport = { sent: 0, failed: 0 };
  if (alerts.length === 0) return report;
  if (!telegramConfigured()) {
    console.warn('[telegram] not configured; skipped', alerts.length, 'stock alert(s)');
    return report;
  }
  for (const a of alerts) {
    try {
      await sendTelegram(
        stockAlertMessage(a),
        baseUrl ? { text: '📦 ពិនិត្យ / បន្ថែមស្តុក', url: stockPageUrl(baseUrl, { productId: a.productId }) } : undefined
      );
      report.sent += 1;
    } catch (err) {
      report.failed += 1;
      report.error = err instanceof Error ? err.message : String(err);
      console.error('[telegram] stock alert failed:', a.name, report.error);
      await query(
        `update products set low_alert_sent = $2, out_alert_sent = $3
          where id = $1 and low_alert_sent = $4 and out_alert_sent = $5`,
        [a.productId, a.before.lowAlertSent, a.before.outAlertSent, a.after.lowAlertSent, a.after.outAlertSent]
      ).catch((e) => console.error('[telegram] could not reset alert flag:', e));
    }
  }
  return report;
}
