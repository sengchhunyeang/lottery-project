// The daily report as a designed Excel file (.xlsx), attached to the 5pm
// Telegram message. Brand colours from src/index.css; Khmer text in
// "Khmer UI" (ships with Windows; other systems substitute a Khmer font).
import ExcelJS from 'exceljs';
import { EXPENSE_CATEGORY_LABELS, ORDER_STATUS_LABELS, PAYMENT_METHOD_LABELS } from '../../src/utils/commerce.js';
import type { ExpenseCategory, OrderStatus, PaymentMethod } from '../../src/types.js';
import type { ReportData } from './dailyReport.js';
import { formatPhnomPenhTime } from './telegram.js';

const C = {
  brand: 'FF7FBA00',
  brandDeep: 'FF3F6100',
  brandSoft: 'FFEFF7DC',
  orange: 'FFF25022',
  orangeSoft: 'FFFFEDD5',
  orangeText: 'FFC2410C',
  blue: 'FF00A4EF',
  blueSoft: 'FFE0F4FD',
  yellow: 'FFFFB900',
  yellowSoft: 'FFFFF4D6',
  red: 'FFB91C1C',
  redSoft: 'FFFEE2E2',
  greenText: 'FF15803D',
  greenSoft: 'FFDCFCE7',
  ink: 'FF1F2328',
  ink2: 'FF555B66',
  muted: 'FF737373',
  line: 'FFE1E4E8',
  zebra: 'FFF7F8F9',
  white: 'FFFFFFFF',
};
const FONT = 'Khmer UI';
const RIEL = '#,##0 "៛";[Red]-#,##0 "៛"';
const INT = '#,##0';

type Cell = ExcelJS.Cell;
const fill = (argb: string): ExcelJS.Fill => ({ type: 'pattern', pattern: 'solid', fgColor: { argb } });
const thin = (argb = C.line): Partial<ExcelJS.Borders> => ({
  top: { style: 'thin', color: { argb } },
  bottom: { style: 'thin', color: { argb } },
  left: { style: 'thin', color: { argb } },
  right: { style: 'thin', color: { argb } },
});
const font = (o: Partial<ExcelJS.Font> = {}): Partial<ExcelJS.Font> => ({ name: FONT, size: 10, color: { argb: C.ink }, ...o });
// 'YYYY-MM-DD' -> a date cell (no time zone shift)
const dateCell = (iso: string) => new Date(Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)));

function newSheet(wb: ExcelJS.Workbook, name: string, tab: string, widths: number[]): ExcelJS.Worksheet {
  const ws = wb.addWorksheet(name, {
    properties: { tabColor: { argb: tab }, defaultRowHeight: 20 },
    views: [{ showGridLines: false }],
    pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
  });
  ws.columns = widths.map((width) => ({ width }));
  return ws;
}

// Title band across the sheet, a subtitle under it; returns the next free row.
function title(ws: ExcelJS.Worksheet, text: string, sub: string, cols: number): number {
  ws.mergeCells(1, 1, 1, cols);
  const t = ws.getCell(1, 1);
  t.value = text;
  t.font = font({ size: 16, bold: true, color: { argb: C.ink } });
  t.fill = fill(C.brand);
  t.alignment = { vertical: 'middle', indent: 1 };
  ws.getRow(1).height = 34;
  ws.mergeCells(2, 1, 2, cols);
  const s = ws.getCell(2, 1);
  s.value = sub;
  s.font = font({ size: 10, color: { argb: C.muted } });
  s.alignment = { vertical: 'middle', indent: 1 };
  ws.getRow(2).height = 22;
  return 4;
}

function section(ws: ExcelJS.Worksheet, row: number, text: string, cols: number): number {
  ws.mergeCells(row, 1, row, cols);
  const c = ws.getCell(row, 1);
  c.value = text;
  c.font = font({ size: 12, bold: true, color: { argb: C.brandDeep } });
  c.border = { bottom: { style: 'medium', color: { argb: C.brand } } };
  ws.getRow(row).height = 24;
  return row + 1;
}

// Header row + body rows (zebra) + optional totals row. Returns the row after.
function table(
  ws: ExcelJS.Worksheet,
  top: number,
  headers: { text: string; fmt?: string; align?: 'left' | 'right' | 'center' }[],
  rows: (string | number | Date | ExcelJS.CellFormulaValue | null)[][],
  opts: { totals?: (string | number | ExcelJS.CellFormulaValue | null)[]; empty?: string; style?: (cell: Cell, r: number, c: number) => void } = {}
): number {
  const header = ws.getRow(top);
  headers.forEach((h, i) => {
    const cell = header.getCell(i + 1);
    cell.value = h.text;
    cell.font = font({ bold: true, color: { argb: C.white } });
    cell.fill = fill(C.brandDeep);
    cell.alignment = { vertical: 'middle', horizontal: h.align ?? 'left', wrapText: true };
    cell.border = thin(C.brandDeep);
  });
  header.height = 26;

  let r = top + 1;
  if (rows.length === 0 && opts.empty) {
    ws.mergeCells(r, 1, r, headers.length);
    const c = ws.getCell(r, 1);
    c.value = opts.empty;
    c.font = font({ italic: true, color: { argb: C.muted } });
    c.alignment = { horizontal: 'center', vertical: 'middle' };
    c.border = thin();
    return r + 1;
  }
  rows.forEach((values, i) => {
    const row = ws.getRow(r);
    values.forEach((v, j) => {
      const cell = row.getCell(j + 1);
      cell.value = v;
      cell.font = font();
      cell.numFmt = headers[j].fmt ?? cell.numFmt;
      cell.alignment = { vertical: 'middle', horizontal: headers[j].align ?? 'left' };
      cell.border = thin();
      if (i % 2 === 1) cell.fill = fill(C.zebra);
      opts.style?.(cell, i, j);
    });
    row.height = 20;
    r += 1;
  });
  if (opts.totals) {
    const row = ws.getRow(r);
    opts.totals.forEach((v, j) => {
      const cell = row.getCell(j + 1);
      cell.value = v;
      cell.font = font({ bold: true });
      cell.numFmt = headers[j].fmt ?? cell.numFmt;
      cell.alignment = { vertical: 'middle', horizontal: headers[j].align ?? 'left' };
      cell.fill = fill(C.brandSoft);
      cell.border = { ...thin(), top: { style: 'medium', color: { argb: C.brandDeep } } };
    });
    row.height = 22;
    r += 1;
  }
  return r;
}

const ddmmyyyy = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;

export async function buildReportWorkbook(data: ReportData, now: Date = new Date()): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  wb.creator = data.shopName || 'Sales system';
  wb.created = now;
  const days = data.days;
  const today = days[days.length - 1] ?? { day: '', revenue: 0, orders: 0, cogs: 0, expenses: 0 };
  const sub = `${data.shopName ? `${data.shopName} · ` : ''}បង្កើតនៅ ${formatPhnomPenhTime(now)} (ម៉ោងភ្នំពេញ)`;

  // ---- 1. Summary --------------------------------------------------------
  const ws = newSheet(wb, 'សង្ខេប', C.brand, [16, 18, 15, 18, 16, 18]);
  let r = title(ws, `📊 របាយការណ៍ចំណូលលក់ និងចំណាយ · ${today.day ? ddmmyyyy(today.day) : ''}`, sub, 6);

  r = section(ws, r, 'ថ្ងៃនេះ', 6);
  const profit = today.revenue - today.cogs - today.expenses;
  const kpis: { label: string; value: number; fmt: string; accent: string; soft: string }[] = [
    { label: '💰 ចំណូលលក់', value: today.revenue, fmt: RIEL, accent: C.brandDeep, soft: C.brandSoft },
    { label: '🧾 ការបញ្ជាទិញ', value: today.orders, fmt: INT, accent: C.blue, soft: C.blueSoft },
    { label: '💸 ចំណាយ', value: today.expenses, fmt: RIEL, accent: C.orange, soft: C.orangeSoft },
    { label: profit >= 0 ? '✅ ចំណេញសុទ្ធ' : '🔻 ខាតសុទ្ធ', value: profit, fmt: RIEL, accent: profit >= 0 ? C.greenText : C.red, soft: profit >= 0 ? C.greenSoft : C.redSoft },
  ];
  // KPI cards in a 2 x 2 grid; each card spans 3 columns (A-C, D-F): label row, then big value.
  kpis.forEach((k, i) => {
    const col = (i % 2) * 3 + 1; // A or D
    const row = r + Math.floor(i / 2) * 2;
    ws.mergeCells(row, col, row, col + 2);
    ws.mergeCells(row + 1, col, row + 1, col + 2);
    const l = ws.getCell(row, col);
    l.value = k.label;
    l.font = font({ size: 10, color: { argb: C.ink2 } });
    l.fill = fill(k.soft);
    l.alignment = { vertical: 'middle', indent: 1 };
    l.border = { top: { style: 'thick', color: { argb: k.accent } }, left: { style: 'thin', color: { argb: k.soft } } };
    const v = ws.getCell(row + 1, col);
    v.value = k.value;
    v.numFmt = k.fmt;
    v.font = font({ size: 18, bold: true, color: { argb: k.accent } });
    v.fill = fill(k.soft);
    v.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
    ws.getRow(row).height = 22;
    ws.getRow(row + 1).height = 32;
  });
  r += 5;

  r = section(ws, r, '📈 និន្នាការចំណូលលក់ និងចំណាយ (៧ ថ្ងៃចុងក្រោយ)', 6);
  const first = r + 1;
  const last = first + days.length - 1;
  r = table(
    ws,
    r,
    [
      { text: 'ថ្ងៃ', fmt: 'dd/mm/yyyy', align: 'center' },
      { text: 'ចំណូលលក់', fmt: RIEL, align: 'right' },
      { text: 'ការបញ្ជាទិញ', fmt: INT, align: 'center' },
      { text: 'ថ្លៃដើមទំនិញ', fmt: RIEL, align: 'right' },
      { text: 'ចំណាយ', fmt: RIEL, align: 'right' },
      { text: 'ចំណេញសុទ្ធ', fmt: RIEL, align: 'right' },
    ],
    days.map((d, i) => {
      const n = first + i;
      return [dateCell(d.day), d.revenue, d.orders, d.cogs, d.expenses,
        { formula: `B${n}-D${n}-E${n}`, result: d.revenue - d.cogs - d.expenses }];
    }),
    {
      totals: ['សរុប ៧ ថ្ងៃ',
        { formula: `SUM(B${first}:B${last})`, result: days.reduce((s, d) => s + d.revenue, 0) },
        { formula: `SUM(C${first}:C${last})`, result: days.reduce((s, d) => s + d.orders, 0) },
        { formula: `SUM(D${first}:D${last})`, result: days.reduce((s, d) => s + d.cogs, 0) },
        { formula: `SUM(E${first}:E${last})`, result: days.reduce((s, d) => s + d.expenses, 0) },
        { formula: `SUM(F${first}:F${last})`, result: days.reduce((s, d) => s + d.revenue - d.cogs - d.expenses, 0) }],
      style: (cell, i) => { if (i === days.length - 1) cell.font = font({ bold: true }); },
    }
  );
  // In-cell bars: revenue green, expenses orange.
  if (days.length > 0) {
    ws.addConditionalFormatting({
      ref: `B${first}:B${last}`,
      rules: [{ type: 'dataBar', priority: 1, minLength: 0, maxLength: 100, gradient: false,
        cfvo: [{ type: 'num', value: 0 }, { type: 'max' }], color: { argb: C.brand } } as ExcelJS.DataBarRuleType],
    });
    ws.addConditionalFormatting({
      ref: `E${first}:E${last}`,
      rules: [{ type: 'dataBar', priority: 2, minLength: 0, maxLength: 100, gradient: false,
        cfvo: [{ type: 'num', value: 0 }, { type: 'max' }], color: { argb: C.orange } } as ExcelJS.DataBarRuleType],
    });
  }
  const note = ws.getCell(r + 1, 1);
  note.value = 'ចំណេញសុទ្ធ = ចំណូលលក់ − ថ្លៃដើមទំនិញ − ចំណាយ · មិនរាប់ការបញ្ជាទិញដែលបានបោះបង់';
  note.font = font({ size: 9, italic: true, color: { argb: C.muted } });

  // ---- 2. Today's orders -------------------------------------------------
  const wo = newSheet(wb, 'ការបញ្ជាទិញថ្ងៃនេះ', C.blue, [16, 9, 24, 26, 18, 11, 16]);
  r = title(wo, '🧾 ការបញ្ជាទិញថ្ងៃនេះ', sub, 7);
  const oTop = r;
  const active = data.orders.filter((o) => o.status !== 'cancelled');
  r = table(
    wo,
    r,
    [
      { text: 'លេខកូដ' },
      { text: 'ម៉ោង', align: 'center' },
      { text: 'អតិថិជន' },
      { text: 'ការទូទាត់' },
      { text: 'ស្ថានភាព', align: 'center' },
      { text: 'ចំនួនមុខ', fmt: INT, align: 'center' },
      { text: 'សរុប', fmt: RIEL, align: 'right' },
    ],
    data.orders.map((o) => [
      o.code, o.time, o.customerName,
      PAYMENT_METHOD_LABELS[o.paymentMethod as PaymentMethod] ?? o.paymentMethod,
      ORDER_STATUS_LABELS[o.status as OrderStatus] ?? o.status,
      o.itemCount, o.totalKhr,
    ]),
    {
      empty: 'មិនទាន់មានការបញ្ជាទិញថ្ងៃនេះទេ',
      totals: data.orders.length
        ? [`សរុប (មិនរាប់ការបោះបង់)`, null, null, null, `${active.length} ការបញ្ជាទិញ`,
           active.reduce((s, o) => s + o.itemCount, 0), active.reduce((s, o) => s + o.totalKhr, 0)]
        : undefined,
      style: (cell, i, j) => {
        const o = data.orders[i];
        if (o.status === 'cancelled') cell.font = font({ strike: true, color: { argb: C.muted } });
        if (j === 4 && o.status !== 'cancelled') {
          const done = o.status === 'completed';
          cell.fill = fill(done ? C.greenSoft : C.yellowSoft);
          cell.font = font({ bold: true, color: { argb: done ? C.greenText : C.orangeText } });
        }
      },
    }
  );
  if (data.orders.length) wo.autoFilter = { from: { row: oTop, column: 1 }, to: { row: oTop + data.orders.length, column: 7 } };
  wo.views = [{ state: 'frozen', ySplit: oTop, showGridLines: false }];

  // ---- 3. Expenses (7 days) ----------------------------------------------
  const we = newSheet(wb, 'ចំណាយ ៧ ថ្ងៃ', C.orange, [14, 46, 30, 16, 30]);
  r = title(we, '💸 ចំណាយ ៧ ថ្ងៃចុងក្រោយ', sub, 5);
  const eTop = r;
  r = table(
    we,
    r,
    [
      { text: 'កាលបរិច្ឆេទ', fmt: 'dd/mm/yyyy', align: 'center' },
      { text: 'ចំណាយ' },
      { text: 'ប្រភេទ' },
      { text: 'ចំនួនទឹកប្រាក់', fmt: RIEL, align: 'right' },
      { text: 'កំណត់ចំណាំ' },
    ],
    data.expenses.map((e) => [
      dateCell(e.date), e.title, EXPENSE_CATEGORY_LABELS[e.category as ExpenseCategory] ?? e.category, e.amountKhr, e.note,
    ]),
    {
      empty: 'គ្មានចំណាយក្នុង ៧ ថ្ងៃចុងក្រោយ',
      totals: data.expenses.length
        ? ['សរុប', `${data.expenses.length} កំណត់ត្រា`, null,
           { formula: `SUM(D${eTop + 1}:D${eTop + data.expenses.length})`, result: data.expenses.reduce((s, e) => s + e.amountKhr, 0) }, null]
        : undefined,
    }
  );
  if (data.expenses.length) we.autoFilter = { from: { row: eTop, column: 1 }, to: { row: eTop + data.expenses.length, column: 5 } };
  we.views = [{ state: 'frozen', ySplit: eTop, showGridLines: false }];

  // ---- 4. Stock ------------------------------------------------------------
  const wst = newSheet(wb, 'ស្តុក', C.yellow, [46, 14, 12, 16, 16]);
  r = title(wst, '📦 ស្ថានភាពស្តុក', sub, 5);
  const sTop = r;
  r = table(
    wst,
    r,
    [
      { text: 'ផលិតផល' },
      { text: 'SKU' },
      { text: 'នៅសល់', fmt: INT, align: 'right' },
      { text: 'កម្រិតជូនដំណឹង', fmt: INT, align: 'right' },
      { text: 'ស្ថានភាព', align: 'center' },
    ],
    data.products.map((p) => [
      p.name, p.sku, p.stock, p.threshold,
      p.stock <= 0 ? 'អស់ស្តុក' : p.stock <= p.threshold ? 'ជិតអស់' : 'គ្រប់គ្រាន់',
    ]),
    {
      empty: 'គ្មានផលិតផល',
      style: (cell, i, j) => {
        if (j !== 4) return;
        const p = data.products[i];
        const [bg, fg] = p.stock <= 0 ? [C.redSoft, C.red] : p.stock <= p.threshold ? [C.orangeSoft, C.orangeText] : [C.greenSoft, C.greenText];
        cell.fill = fill(bg);
        cell.font = font({ bold: true, color: { argb: fg } });
      },
    }
  );
  if (data.products.length) wst.autoFilter = { from: { row: sTop, column: 1 }, to: { row: sTop + data.products.length, column: 5 } };
  wst.views = [{ state: 'frozen', ySplit: sTop, showGridLines: false }];

  return Buffer.from(await wb.xlsx.writeBuffer());
}

export function reportFileName(data: ReportData): string {
  const day = data.days[data.days.length - 1]?.day ?? new Date().toISOString().slice(0, 10);
  return `sales-report-${day}.xlsx`;
}
