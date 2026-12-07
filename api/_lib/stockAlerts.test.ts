// Run: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { nextAlertState, type AlertFlags } from './stockAlerts.js';
import { dailySummaryMessage, escapeHtml, formatPhnomPenhTime, stockAlertMessage, stockPageUrl, withLink } from './telegram.js';

const FRESH: AlertFlags = { lowAlertSent: false, outAlertSent: false };

// Feeds a series of stock levels through the rule and collects the alerts.
function simulate(levels: number[], threshold: number, start: AlertFlags = FRESH) {
  let flags = start;
  const alerts: (string | null)[] = [];
  for (const stock of levels) {
    const r = nextAlertState(flags, stock, threshold);
    alerts.push(r.alert);
    flags = r.flags;
  }
  return { alerts, flags };
}

test('10 -> 5 (threshold 5) sends exactly one low alert', () => {
  const { alerts } = simulate([10, 5], 5);
  assert.deepEqual(alerts, [null, 'low']);
});

test('5 -> 4 after the low alert sends nothing', () => {
  const { alerts } = simulate([10, 5, 4], 5);
  assert.deepEqual(alerts, [null, 'low', null]);
});

test('4 -> 0 sends the out-of-stock alert once', () => {
  const { alerts } = simulate([10, 5, 4, 0, 0], 5);
  assert.deepEqual(alerts, [null, 'low', null, 'out', null]);
});

test('Quick Add 0 -> 20 resets both flags, and the next crossing alerts again', () => {
  const { flags, alerts } = simulate([10, 5, 4, 0, 20], 5);
  assert.deepEqual(flags, FRESH);
  assert.equal(alerts[4], null);
  assert.deepEqual(simulate([3], 5, flags).alerts, ['low']);
});

test('a big sale straight from above the threshold to 0 sends only the out alert', () => {
  assert.deepEqual(simulate([10, 0], 5).alerts, [null, 'out']);
});

test('restock from 0 to still-low does not re-send low, but re-arms the out alert', () => {
  const { alerts } = simulate([10, 0, 3, 0], 5);
  assert.deepEqual(alerts, [null, 'out', null, 'out']);
});

test('alert message uses the agreed Khmer format and escapes HTML', () => {
  const when = new Date('2026-12-07T07:05:00Z'); // 14:05 in Phnom Penh (UTC+7)
  assert.equal(formatPhnomPenhTime(when), '07/12/2026 14:05');
  assert.equal(
    stockAlertMessage({ name: 'ចាប <ពិសេស>', remaining: 5, threshold: 5, type: 'low' }, when),
    '⚠️ <b>ស្តុកជិតអស់</b>\n📦 ផលិតផល: ចាប &lt;ពិសេស&gt;\n📉 នៅសល់: 5\n🔔 កម្រិតជូនដំណឹង: 5\n🕒 07/12/2026 14:05'
  );
  assert.match(stockAlertMessage({ name: 'x', remaining: 0, threshold: 5, type: 'out' }, when), /^🚨 <b>អស់ស្តុកហើយ<\/b>/);
  assert.equal(escapeHtml('a&b'), 'a&amp;b');
});

test('daily summary groups out-of-stock and low products', () => {
  const text = dailySummaryMessage([
    { name: 'A', stock: 0, threshold: 5 },
    { name: 'B', stock: 3, threshold: 5 },
  ]);
  assert.match(text, /អស់ស្តុក \(1\)<\/b>\n• A: 0 \/ 5/);
  assert.match(text, /ជិតអស់ \(1\)<\/b>\n• B: 3 \/ 5/);
  assert.match(dailySummaryMessage([]), /គ្រប់គ្រាន់/);
});

test('alerts link to the stock page with the product preselected', () => {
  const base = 'https://shop.example.com';
  assert.equal(stockPageUrl(base, { productId: 'prod-1' }), 'https://shop.example.com/admin/inventory?product=prod-1');
  assert.equal(stockPageUrl(base, { filter: 'alerts' }), 'https://shop.example.com/admin/inventory?filter=alerts');
  // https: a button under the message
  const https = withLink({ text: 'hi' }, { text: 'Open', url: `${base}/admin/inventory` }) as Record<string, any>;
  assert.equal(https.reply_markup.inline_keyboard[0][0].url, 'https://shop.example.com/admin/inventory');
  assert.equal(https.text, 'hi');
  // http (local dev): Telegram rejects such buttons, so a link in the text
  const http = withLink({ text: 'hi' }, { text: 'Open', url: 'http://localhost:3000/admin/inventory' }) as Record<string, any>;
  assert.equal(http.reply_markup, undefined);
  assert.equal(http.text, 'hi\n\n🔗 <a href="http://localhost:3000/admin/inventory">Open</a>');
});
