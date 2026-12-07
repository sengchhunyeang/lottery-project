// Daily sales & expense report for Telegram ("និន្នាការចំណូលលក់ និងចំណាយ").
// Sent every day at 17:00 Phnom Penh by Vercel Cron (vercel.json ->
// GET /api/cron/daily-report), or on demand from the settings page.
// Same rules as the dashboard: cancelled orders don't count; revenue by the
// order's day, expenses by their date; days are Phnom Penh days.
import { query } from './db.js';
import { escapeHtml, formatPhnomPenhTime } from './telegram.js';

export interface DayTotals {
  day: string; // YYYY-MM-DD
  revenue: number;
  orders: number;
  cogs: number;
  expenses: number;
}

// The last 7 Phnom Penh days, oldest first, today last. Days without sales
// or expenses come back as zeros.
export async function loadLast7Days(): Promise<DayTotals[]> {
  return query<DayTotals>(
    `with today as (select (now() at time zone 'Asia/Phnom_Penh')::date as d),
     days as (
       select generate_series(t.d - 6, t.d, interval '1 day')::date as day from today t
     ),
     o as (
       select (created_at at time zone 'Asia/Phnom_Penh')::date as day,
              sum(total_khr)::bigint as revenue, count(*)::bigint as orders
         from orders
        where status <> 'cancelled' and created_at >= now() - interval '8 days'
        group by 1
     ),
     c as (
       select (o.created_at at time zone 'Asia/Phnom_Penh')::date as day,
              sum(oi.unit_cost_khr::bigint * oi.quantity)::bigint as cogs
         from order_items oi join orders o on o.id = oi.order_id
        where o.status <> 'cancelled' and o.created_at >= now() - interval '8 days'
        group by 1
     ),
     e as (
       select date as day, sum(amount_khr)::bigint as expenses
         from expenses, today t
        where date >= t.d - 6
        group by 1
     )
     select to_char(days.day, 'YYYY-MM-DD') as day,
            coalesce(o.revenue, 0) as revenue, coalesce(o.orders, 0) as orders,
            coalesce(c.cogs, 0) as cogs, coalesce(e.expenses, 0) as expenses
       from days
       left join o on o.day = days.day
       left join c on c.day = days.day
       left join e on e.day = days.day
      order by days.day`
  );
}

const riel = (n: number) => `${Math.round(n).toLocaleString('en-US')} ៛`;
const num = (n: number) => Math.round(n).toLocaleString('en-US');
const ddmm = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

function change(today: number, before: number): string {
  if (before <= 0) return '';
  const pct = Math.round(((today - before) / before) * 100);
  if (pct === 0) return ' (ស្មើម្សិលមិញ)';
  return pct > 0 ? ` (▲ +${pct}% ធៀបម្សិលមិញ)` : ` (▼ ${pct}% ធៀបម្សិលមិញ)`;
}

function bar(value: number, max: number, width = 8): string {
  const filled = max > 0 ? Math.round((value / max) * width) : 0;
  return '▇'.repeat(filled) + '░'.repeat(width - filled);
}

export function dailyReportMessage(days: DayTotals[], shopName = '', now: Date = new Date()): string {
  const today = days[days.length - 1] ?? { day: '', revenue: 0, orders: 0, cogs: 0, expenses: 0 };
  const yesterday = days[days.length - 2];
  const profit = today.revenue - today.cogs - today.expenses;
  const week = days.reduce(
    (s, d) => ({ revenue: s.revenue + d.revenue, expenses: s.expenses + d.expenses, cogs: s.cogs + d.cogs, orders: s.orders + d.orders }),
    { revenue: 0, expenses: 0, cogs: 0, orders: 0 }
  );
  const weekProfit = week.revenue - week.cogs - week.expenses;
  const max = Math.max(1, ...days.map((d) => Math.max(d.revenue, d.expenses)));

  const lines = [
    `📊 <b>របាយការណ៍ប្រចាំថ្ងៃ${shopName ? ` · ${escapeHtml(shopName)}` : ''}</b>`,
    `🕒 ${formatPhnomPenhTime(now)}`,
    '',
    `<b>ថ្ងៃនេះ</b>`,
    `💰 ចំណូលលក់: ${riel(today.revenue)}${yesterday ? change(today.revenue, yesterday.revenue) : ''}`,
    `🧾 ការបញ្ជាទិញ: ${today.orders}`,
    `💸 ចំណាយ: ${riel(today.expenses)}`,
    `${profit >= 0 ? '✅' : '🔻'} ចំណេញសុទ្ធ: ${riel(profit)}`,
    '',
    `📈 <b>និន្នាការចំណូលលក់ និងចំណាយ (៧ ថ្ងៃ)</b>`,
    `💰 ចំណូល ▇ · 💸 ចំណាយ`,
    '<pre>',
    ...days.map((d) => `${ddmm(d.day)} ${bar(d.revenue, max)} ${num(d.revenue).padStart(10)} | ${num(d.expenses).padStart(9)}`),
    '</pre>',
    `<b>សរុប ៧ ថ្ងៃ</b>`,
    `💰 ចំណូល: ${riel(week.revenue)} (${week.orders} ការបញ្ជាទិញ)`,
    `💸 ចំណាយ: ${riel(week.expenses)}`,
    `${weekProfit >= 0 ? '✅' : '🔻'} ចំណេញសុទ្ធ: ${riel(weekProfit)}`,
  ];
  return lines.join('\n');
}

export async function buildDailyReport(): Promise<string> {
  const [days, settings] = await Promise.all([
    loadLast7Days(),
    query<{ shop_name: string }>('select shop_name from settings where id = 1'),
  ]);
  return dailyReportMessage(days, settings[0]?.shop_name ?? '');
}
