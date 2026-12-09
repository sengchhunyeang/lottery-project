// Export the admin orders table (as currently filtered) to a styled .xlsx.
// ExcelJS is loaded on demand so it stays out of the main bundle.
import type { Order } from '../types';
import { ORDER_STATUS_LABELS, PAYMENT_METHOD_LABELS } from '../utils/commerce';

const C = {
  brand: 'FF7FBA00',
  brandSoft: 'FFEFF7DC',
  ink: 'FF1F2328',
  muted: 'FF737373',
  line: 'FFE1E4E8',
  zebra: 'FFF7F8F9',
  white: 'FFFFFFFF',
  green: 'FF15803D',
  red: 'FFB91C1C',
  blue: 'FF1D4ED8',
  amber: 'FFB45309',
};
const FONT = 'Khmer UI';
const RIEL = '#,##0 "៛"';

const statusColor = (s: Order['status']) =>
  s === 'completed' ? C.green : s === 'cancelled' ? C.red : s === 'delivering' ? C.blue : C.amber;

export async function exportOrdersExcel(orders: Order[], filterLabel: string): Promise<void> {
  const { default: ExcelJS } = await import('exceljs');
  const wb = new ExcelJS.Workbook();
  wb.created = new Date();

  const font = (o: Partial<import('exceljs').Font> = {}) => ({ name: FONT, size: 10, color: { argb: C.ink }, ...o });
  const fill = (argb: string) => ({ type: 'pattern' as const, pattern: 'solid' as const, fgColor: { argb } });
  const border = { style: 'thin' as const, color: { argb: C.line } };
  const borders = { top: border, bottom: border, left: border, right: border };
  const today = new Date().toISOString().slice(0, 10);

  function sheet(name: string, headers: string[], widths: number[], titleText: string) {
    const ws = wb.addWorksheet(name, {
      views: [{ state: 'frozen', ySplit: 4, showGridLines: false }],
      pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
    });
    ws.columns = widths.map((width) => ({ width }));
    ws.mergeCells(1, 1, 1, headers.length);
    const t = ws.getCell(1, 1);
    t.value = titleText;
    t.font = font({ size: 16, bold: true });
    t.fill = fill(C.brand);
    t.alignment = { vertical: 'middle', indent: 1 };
    ws.getRow(1).height = 32;
    ws.mergeCells(2, 1, 2, headers.length);
    const s = ws.getCell(2, 1);
    s.value = `ស្ថានភាព៖ ${filterLabel} · ទាញយកថ្ងៃ ${today} · ${orders.length} ការបញ្ជាទិញ`;
    s.font = font({ color: { argb: C.muted } });
    s.alignment = { indent: 1 };
    const h = ws.getRow(4);
    h.values = headers;
    h.height = 24;
    h.eachCell((c) => {
      c.font = font({ bold: true, color: { argb: C.white } });
      c.fill = fill(C.ink);
      c.border = borders;
      c.alignment = { vertical: 'middle', horizontal: 'center' };
    });
    ws.autoFilter = { from: { row: 4, column: 1 }, to: { row: 4, column: headers.length } };
    return ws;
  }

  const styleRow = (row: import('exceljs').Row, i: number, moneyCols: number[]) => {
    row.eachCell({ includeEmpty: true }, (c, col) => {
      c.font = font();
      c.border = borders;
      c.alignment = { vertical: 'middle', wrapText: false };
      if (i % 2 === 1) c.fill = fill(C.zebra);
      if (moneyCols.includes(col)) c.numFmt = RIEL;
    });
  };

  const totalRow = (ws: import('exceljs').Worksheet, rowNo: number, label: string, labelCol: number, sums: number[], firstData: number) => {
    const r = ws.getRow(rowNo);
    r.getCell(labelCol).value = label;
    for (const col of sums) {
      const letter = ws.getColumn(col).letter;
      r.getCell(col).value = { formula: `SUBTOTAL(9,${letter}${firstData}:${letter}${rowNo - 1})` };
      r.getCell(col).numFmt = RIEL;
    }
    r.eachCell({ includeEmpty: true }, (c) => {
      c.font = font({ bold: true });
      c.fill = fill(C.brandSoft);
      c.border = borders;
    });
    r.height = 22;
  };

  // Sheet 1 — one row per order (mirrors the on-screen table)
  const ws = sheet(
    'ការបញ្ជាទិញ',
    ['លេខកូដ', 'កាលបរិច្ឆេទ', 'អតិថិជន', 'ទូរស័ព្ទ', 'អាសយដ្ឋាន', 'ការទូទាត់', 'ស្ថានភាព', 'ចំនួនមុខ', 'សរុបរង', 'ថ្លៃដឹក', 'សរុប', 'កំណត់ចំណាំ'],
    [14, 13, 22, 14, 32, 16, 14, 10, 14, 12, 14, 28],
    'បញ្ជីការបញ្ជាទិញ',
  );
  orders.forEach((o, i) => {
    const row = ws.addRow([
      o.code,
      new Date(o.createdAt),
      o.customerName,
      o.customerPhone,
      o.deliveryAddress,
      PAYMENT_METHOD_LABELS[o.paymentMethod],
      ORDER_STATUS_LABELS[o.status],
      o.items.reduce((n, it) => n + it.quantity, 0),
      o.subtotalKhr,
      o.deliveryFeeKhr,
      o.totalKhr,
      o.note,
    ]);
    styleRow(row, i, [9, 10, 11]);
    row.getCell(2).numFmt = 'yyyy-mm-dd hh:mm';
    row.getCell(4).numFmt = '@';
    row.getCell(7).font = font({ bold: true, color: { argb: statusColor(o.status) } });
    row.getCell(11).font = font({ bold: true });
  });
  totalRow(ws, ws.rowCount + 1, 'សរុប', 1, [9, 10, 11], 5);

  // Sheet 2 — one row per line item
  const wi = sheet(
    'មុខទំនិញ',
    ['លេខកូដ', 'កាលបរិច្ឆេទ', 'អតិថិជន', 'ស្ថានភាព', 'ទំនិញ', 'SKU', 'ជម្រើសហឹរ', 'ចំនួន', 'តម្លៃរាយ', 'សរុប'],
    [14, 13, 22, 14, 28, 12, 14, 9, 14, 14],
    'មុខទំនិញក្នុងការបញ្ជាទិញ',
  );
  let i = 0;
  for (const o of orders) {
    for (const it of o.items) {
      const row = wi.addRow([
        o.code,
        new Date(o.createdAt),
        o.customerName,
        ORDER_STATUS_LABELS[o.status],
        it.productName,
        it.sku,
        it.spiceOption,
        it.quantity,
        it.unitPriceKhr,
        it.unitPriceKhr * it.quantity,
      ]);
      styleRow(row, i++, [9, 10]);
      row.getCell(2).numFmt = 'yyyy-mm-dd';
    }
  }
  totalRow(wi, wi.rowCount + 1, 'សរុប', 1, [8, 10], 5);
  wi.getCell(wi.rowCount, 8).numFmt = '#,##0';

  const buf = await wb.xlsx.writeBuffer();
  const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `orders-${today}.xlsx`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
