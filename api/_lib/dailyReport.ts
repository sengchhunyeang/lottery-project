// Daily sales & expense report for Telegram ("និន្នាការចំណូលលក់ និងចំណាយ"):
// an Excel file (reportExcel.ts) with a short summary as its caption.
// Sent every day at 17:00 Phnom Penh by Vercel Cron (vercel.json ->
// GET /api/cron/daily-report), or on demand from the settings page.
// Same rules as the dashboard: cancelled orders don't count; revenue by the
// order's day, expenses by their date; days are Phnom Penh days.
import { query } from './db.js';
import { buildReportWorkbook, reportFileName } from './reportExcel.js';
import { escapeHtml, formatPhnomPenhTime, sendTelegramDocument } from './telegram.js';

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

function change(today: number, before: number): string {
  if (before <= 0) return '';
  const pct = Math.round(((today - before) / before) * 100);
  if (pct === 0) return ' (ស្មើម្សិលមិញ)';
  return pct > 0 ? ` (▲ +${pct}% ធៀបម្សិលមិញ)` : ` (▼ ${pct}% ធៀបម្សិលមិញ)`;
}

export interface ReportOrder {
  code: string;
  time: string; // HH:MM Phnom Penh
  customerName: string;
  paymentMethod: string;
  status: string;
  itemCount: number;
  totalKhr: number;
}

export interface ReportExpense {
  date: string; // YYYY-MM-DD
  title: string;
  category: string;
  amountKhr: number;
  note: string;
}

export interface ReportProduct {
  name: string;
  sku: string;
  stock: number;
  threshold: number;
}

export interface ReportData {
  shopName: string;
  days: DayTotals[];
  orders: ReportOrder[]; // today's, cancelled included (shown, not counted)
  expenses: ReportExpense[]; // last 7 days
  products: ReportProduct[]; // active products
}

export async function loadReportData(): Promise<ReportData> {
  const [days, settings, orders, expenses, products] = await Promise.all([
    loadLast7Days(),
    query<{ shop_name: string }>('select shop_name from settings where id = 1'),
    query<ReportOrder>(
      `select o.code, to_char(o.created_at at time zone 'Asia/Phnom_Penh', 'HH24:MI') as time,
              o.customer_name as "customerName", o.payment_method as "paymentMethod", o.status,
              coalesce((select sum(quantity) from order_items i where i.order_id = o.id), 0)::int as "itemCount",
              o.total_khr as "totalKhr"
         from orders o
        where (o.created_at at time zone 'Asia/Phnom_Penh')::date = (now() at time zone 'Asia/Phnom_Penh')::date
        order by o.created_at`
    ),
    query<ReportExpense>(
      `select to_char(date, 'YYYY-MM-DD') as date, title, category, amount_khr as "amountKhr", note
         from expenses
        where date >= (now() at time zone 'Asia/Phnom_Penh')::date - 6
        order by date, created_at`
    ),
    query<ReportProduct>(
      `select name, sku, stock, low_stock_threshold as threshold
         from products where active order by stock - low_stock_threshold, name`
    ),
  ]);
  return { shopName: settings[0]?.shop_name ?? '', days, orders, expenses, products };
}

// Short summary for the Telegram caption (max 1024 characters); the
// details are in the attached Excel file.
export function reportCaption(days: DayTotals[], shopName = '', now: Date = new Date()): string {
  const today = days[days.length - 1] ?? { day: '', revenue: 0, orders: 0, cogs: 0, expenses: 0 };
  const yesterday = days[days.length - 2];
  const profit = today.revenue - today.cogs - today.expenses;
  const week = days.reduce(
    (s, d) => ({ revenue: s.revenue + d.revenue, expenses: s.expenses + d.expenses, cogs: s.cogs + d.cogs }),
    { revenue: 0, expenses: 0, cogs: 0 }
  );
  const weekProfit = week.revenue - week.cogs - week.expenses;
  return [
    `📊 <b>របាយការណ៍ចំណូលលក់ និងចំណាយ${shopName ? ` · ${escapeHtml(shopName)}` : ''}</b>`,
    `🕒 ${formatPhnomPenhTime(now)}`,
    '',
    `<b>ថ្ងៃនេះ</b>`,
    `💰 ចំណូលលក់: ${riel(today.revenue)}${yesterday ? change(today.revenue, yesterday.revenue) : ''}`,
    `🧾 ការបញ្ជាទិញ: ${today.orders}`,
    `💸 ចំណាយ: ${riel(today.expenses)}`,
    `${profit >= 0 ? '✅' : '🔻'} ចំណេញសុទ្ធ: ${riel(profit)}`,
    '',
    `<b>៧ ថ្ងៃចុងក្រោយ</b>`,
    `💰 ${riel(week.revenue)} · 💸 ${riel(week.expenses)} · ${weekProfit >= 0 ? '✅' : '🔻'} ${riel(weekProfit)}`,
    '',
    `📎 លម្អិតក្នុងឯកសារ Excel (និន្នាការ ៧ ថ្ងៃ ការបញ្ជាទិញ ចំណាយ ស្តុក)`,
  ].join('\n');
}

const XLSX_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

// The 5pm report: the Excel file with a short summary as its caption and a
// button to the reports page. Used by the cron and the "send now" button.
export async function sendDailyReport(baseUrl: string): Promise<void> {
  const data = await loadReportData();
  const file = await buildReportWorkbook(data);
  await sendTelegramDocument(
    { data: file, name: reportFileName(data), type: XLSX_TYPE },
    reportCaption(data.days, data.shopName),
    { text: '📊 មើលរបាយការណ៍លម្អិត', url: `${baseUrl}/admin/reports` }
  );
}
