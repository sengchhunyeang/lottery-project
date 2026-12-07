// Run: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { dailyReportMessage, type DayTotals } from './dailyReport.js';

const day = (d: string, revenue: number, expenses: number, orders = 1, cogs = 0): DayTotals =>
  ({ day: d, revenue, expenses, orders, cogs });

const WEEK: DayTotals[] = [
  day('2026-12-01', 100_000, 20_000),
  day('2026-12-02', 0, 0, 0),
  day('2026-12-03', 50_000, 10_000),
  day('2026-12-04', 80_000, 0),
  day('2026-12-05', 120_000, 30_000),
  day('2026-12-06', 100_000, 40_000, 2, 30_000),
  day('2026-12-07', 150_000, 25_000, 3, 45_000),
];

test('daily report shows today, change vs yesterday, profit and 7-day totals', () => {
  const text = dailyReportMessage(WEEK, 'ចាបហួយ <PP>', new Date('2026-12-07T10:00:00Z'));
  assert.match(text, /📊 <b>របាយការណ៍ប្រចាំថ្ងៃ · ចាបហួយ &lt;PP&gt;<\/b>/);
  assert.match(text, /🕒 07\/12\/2026 17:00/);
  assert.match(text, /💰 ចំណូលលក់: 150,000 ៛ \(▲ \+50% ធៀបម្សិលមិញ\)/);
  assert.match(text, /🧾 ការបញ្ជាទិញ: 3/);
  assert.match(text, /💸 ចំណាយ: 25,000 ៛/);
  assert.match(text, /✅ ចំណេញសុទ្ធ: 80,000 ៛/); // 150k - 45k cost - 25k expenses
  assert.match(text, /💰 ចំណូល: 600,000 ៛ \(9 ការបញ្ជាទិញ\)/);
  assert.match(text, /💸 ចំណាយ: 125,000 ៛/);
});

test('trend has one line per day, with the biggest day as a full bar', () => {
  const text = dailyReportMessage(WEEK);
  const pre = text.split('<pre>')[1].split('</pre>')[0].trim().split('\n');
  assert.equal(pre.length, 7);
  assert.match(pre[6], /^07\/12 ▇{8} +150,000 \| +25,000$/);
  assert.match(pre[1], /^02\/12 ░{8} +0 \| +0$/);
});

test('a loss and a quiet yesterday are shown plainly', () => {
  const text = dailyReportMessage([day('2026-12-06', 0, 0, 0), day('2026-12-07', 10_000, 50_000)]);
  assert.match(text, /💰 ចំណូលលក់: 10,000 ៛\n/); // no % when yesterday was 0
  assert.match(text, /🔻 ចំណេញសុទ្ធ: -40,000 ៛/);
});
