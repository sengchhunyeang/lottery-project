// Run: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import ExcelJS from 'exceljs';
import { reportCaption, type DayTotals, type ReportData } from './dailyReport.js';
import { buildReportWorkbook, reportFileName } from './reportExcel.js';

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

const DATA: ReportData = {
  shopName: 'ចាបហួយ ភ្នំពេញ',
  days: WEEK,
  orders: [
    { code: 'CH-2026-1100', time: '09:15', customerName: 'សុខា', paymentMethod: 'aba_khqr', status: 'completed', itemCount: 2, totalKhr: 50_000 },
    { code: 'CH-2026-1101', time: '11:40', customerName: 'ដារា', paymentMethod: 'cod', status: 'cancelled', itemCount: 1, totalKhr: 20_000 },
    { code: 'CH-2026-1102', time: '15:05', customerName: 'វិចិត្រ', paymentMethod: 'wing', status: 'pending', itemCount: 3, totalKhr: 100_000 },
  ],
  expenses: [
    { date: '2026-12-06', title: 'ចាបស្រស់', category: 'raw_materials', amountKhr: 40_000, note: '' },
    { date: '2026-12-07', title: 'ធ្យូង', category: 'charcoal_gas', amountKhr: 25_000, note: 'ផ្សារថ្មី' },
  ],
  products: [
    { name: 'ចាបអាំង', sku: 'CHAP-01', stock: 0, threshold: 5 },
    { name: 'ចាបចៀន', sku: 'CHAP-02', stock: 3, threshold: 5 },
    { name: 'អំបិលម្ទេស', sku: 'SALT-01', stock: 40, threshold: 5 },
  ],
};

test('caption: today vs yesterday, profit, 7-day totals, fits Telegram 1024 limit', () => {
  const text = reportCaption(WEEK, 'ចាបហួយ <PP>', new Date('2026-12-07T10:00:00Z'));
  assert.match(text, /📊 <b>របាយការណ៍ចំណូលលក់ និងចំណាយ · ចាបហួយ &lt;PP&gt;<\/b>/);
  assert.match(text, /🕒 07\/12\/2026 17:00/);
  assert.match(text, /💰 ចំណូលលក់: 150,000 ៛ \(▲ \+50% ធៀបម្សិលមិញ\)/);
  assert.match(text, /✅ ចំណេញសុទ្ធ: 80,000 ៛/); // 150k - 45k cost - 25k expenses
  assert.match(text, /💰 600,000 ៛ · 💸 125,000 ៛ · ✅ 400,000 ៛/);
  assert.ok(text.length <= 1024);
});

test('caption shows a loss and no % when yesterday had no sales', () => {
  const text = reportCaption([day('2026-12-06', 0, 0, 0), day('2026-12-07', 10_000, 50_000)]);
  assert.match(text, /💰 ចំណូលលក់: 10,000 ៛\n/);
  assert.match(text, /🔻 ចំណេញសុទ្ធ: -40,000 ៛/);
});

test('Excel report: 4 designed sheets with trend, formulas, orders, expenses, stock', async () => {
  const buf = await buildReportWorkbook(DATA, new Date('2026-12-07T10:00:00Z'));
  assert.equal(reportFileName(DATA), 'sales-report-2026-12-07.xlsx');
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buf as unknown as ExcelJS.Buffer);
  assert.deepEqual(wb.worksheets.map((w) => w.name), ['សង្ខេប', 'ការបញ្ជាទិញថ្ងៃនេះ', 'ចំណាយ ៧ ថ្ងៃ', 'ស្តុក']);

  const s = wb.getWorksheet('សង្ខេប')!;
  assert.match(String(s.getCell('A1').value), /របាយការណ៍ចំណូលលក់ និងចំណាយ · 07\/12\/2026/);
  // KPI values: revenue A6, orders D6, expenses A8, profit D8
  assert.equal(s.getCell('A6').value, 150_000);
  assert.equal(s.getCell('D6').value, 3);
  assert.equal(s.getCell('A8').value, 25_000);
  assert.equal(s.getCell('D8').value, 80_000);
  // Trend table: header on row 11, days 12-18, totals 19 with live formulas
  assert.equal(s.getCell('A11').value, 'ថ្ងៃ');
  assert.equal(s.getCell('B18').value, 150_000);
  assert.deepEqual(s.getCell('F18').value, { formula: 'B18-D18-E18', result: 80_000 });
  assert.deepEqual(s.getCell('B19').value, { formula: 'SUM(B12:B18)', result: 600_000 });
  assert.equal(s.getCell('B12').numFmt, '#,##0 "៛";[Red]-#,##0 "៛"');
  assert.equal(s.getCell('A1').font?.name, 'Khmer UI');

  const o = wb.getWorksheet('ការបញ្ជាទិញថ្ងៃនេះ')!;
  assert.equal(o.getCell('A5').value, 'CH-2026-1100');
  assert.equal(o.getCell('D5').value, 'ABA KHQR');
  assert.equal(o.getCell('A6').font?.strike, true); // cancelled order struck through
  assert.equal(o.getCell('G8').value, 150_000); // total excludes the cancelled order

  const e = wb.getWorksheet('ចំណាយ ៧ ថ្ងៃ')!;
  assert.equal(e.getCell('C5').value, 'វត្ថុធាតុដើម (ចាបស្រស់)');
  assert.deepEqual(e.getCell('D7').value, { formula: 'SUM(D5:D6)', result: 65_000 });

  const st = wb.getWorksheet('ស្តុក')!;
  assert.deepEqual([st.getCell('E5').value, st.getCell('E6').value, st.getCell('E7').value], ['អស់ស្តុក', 'ជិតអស់', 'គ្រប់គ្រាន់']);
});

test('Excel report with no orders or expenses still builds, with friendly empty rows', async () => {
  const buf = await buildReportWorkbook({ ...DATA, orders: [], expenses: [] });
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buf as unknown as ExcelJS.Buffer);
  assert.equal(wb.getWorksheet('ការបញ្ជាទិញថ្ងៃនេះ')!.getCell('A5').value, 'មិនទាន់មានការបញ្ជាទិញថ្ងៃនេះទេ');
  assert.equal(wb.getWorksheet('ចំណាយ ៧ ថ្ងៃ')!.getCell('A5').value, 'គ្មានចំណាយក្នុង ៧ ថ្ងៃចុងក្រោយ');
});
