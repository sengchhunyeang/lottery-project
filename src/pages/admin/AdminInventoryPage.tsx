import React, { useMemo, useState } from 'react';
import { AlertTriangle, Plus, Minus } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { AdminLayout } from '../../components/AdminLayout';
import { getStockHealth, getStockHealthLabel } from '../../utils/commerce';

type StockFilter = 'all' | 'alerts' | 'out';

export function AdminInventoryPage() {
  const { products, stockMovements, adjustStock } = useStore();
  const [filter, setFilter] = useState<StockFilter>('all');
  const [selectedProductId, setSelectedProductId] = useState(products[0]?.id ?? '');
  const [deltaAmount, setDeltaAmount] = useState('15');
  const [reason, setReason] = useState('នាំចូលស្តុកបន្ថែមប្រចាំថ្ងៃ');

  const lowCount = products.filter((p) => getStockHealth(p) === 'low_stock').length;
  const outCount = products.filter((p) => getStockHealth(p) === 'out_of_stock').length;

  const filtered = useMemo(() => {
    return products.filter((p) => {
      const h = getStockHealth(p);
      if (filter === 'alerts') return h !== 'in_stock';
      if (filter === 'out') return h === 'out_of_stock';
      return true;
    });
  }, [products, filter]);

  const handleAdjustForm = (e: React.FormEvent, sign: 1 | -1) => {
    e.preventDefault();
    const qty = Math.abs(Number.parseInt(deltaAmount, 10) || 0);
    if (!selectedProductId || qty <= 0) return;
    adjustStock(selectedProductId, qty * sign, reason);
  };

  return (
    <AdminLayout title="គ្រប់គ្រងស្តុក និងជូនដំណឹង" breadcrumb="ស្តុក">
      <div className="space-y-6">
        {/* Alert Banner */}
        {(lowCount > 0 || outCount > 0) && (
          <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-[#B45309] shrink-0 mt-0.5" aria-hidden="true" />
              <div className="text-sm">
                <p className="font-semibold text-[#92400E]">
                  ការជូនដំណឹងស្តុកជិតអស់៖ {outCount} មុខអស់ស្តុក · {lowCount} មុខស្តុកទាប
                </p>
                <p className="text-xs text-[#B45309] mt-0.5">
                  សូមចុចបន្ថែមស្តុក (+10 ឬ +25) ដើម្បីធានាការលក់មិនរអាក់រអួល។
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setFilter('alerts')}
              className="px-3.5 py-2 text-xs font-semibold text-[#92400E] bg-white border border-[#FCD34D] rounded-lg whitespace-nowrap shrink-0"
            >
              មើលតែមុខជិតអស់ ({lowCount + outCount})
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Stock Table */}
          <div className="lg:col-span-8 space-y-4">
            <div className="flex items-center gap-1.5 p-1 bg-[#F3F1EC] rounded-lg w-fit">
              {(
                [
                  { id: 'all', label: `ទាំងអស់ (${products.length})` },
                  { id: 'alerts', label: `ជិតអស់ / អស់ (${lowCount + outCount})` },
                  { id: 'out', label: `អស់ស្តុក (${outCount})` },
                ] as { id: StockFilter; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    filter === tab.id
                      ? 'bg-white text-[#1C1917] shadow-xs'
                      : 'text-[#57534E] hover:text-[#1C1917]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="bg-white border border-[#E6E2D8] rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-[#FAF9F6] text-xs text-[#78716C] border-b border-[#E6E2D8]">
                    <tr>
                      <th className="px-5 py-3 font-medium">ផលិតផល</th>
                      <th className="px-5 py-3 font-medium text-right">នៅសល់</th>
                      <th className="px-5 py-3 font-medium text-right">កម្រិតជូនដំណឹង</th>
                      <th className="px-5 py-3 font-medium">ស្ថានភាព</th>
                      <th className="px-5 py-3 font-medium text-right">បន្ថែមរហ័ស</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0ECE2]">
                    {filtered.map((p) => {
                      const health = getStockHealth(p);
                      return (
                        <tr key={p.id} className="hover:bg-[#FAF9F6]/70">
                          <td className="px-5 py-3.5">
                            <p className="font-medium text-[#1C1917]">{p.name}</p>
                            <p className="text-xs font-mono text-[#78716C]">{p.sku}</p>
                          </td>
                          <td className="px-5 py-3.5 text-right font-mono tabular-nums font-bold text-[#1C1917]">
                            {p.stock}
                          </td>
                          <td className="px-5 py-3.5 text-right font-mono tabular-nums text-[#78716C]">
                            ≤ {p.lowStockThreshold}
                          </td>
                          <td className="px-5 py-3.5 text-xs font-medium">
                            <span
                              className={
                                health === 'out_of_stock'
                                  ? 'text-[#B91C1C]'
                                  : health === 'low_stock'
                                  ? 'text-[#B45309]'
                                  : 'text-[#15803D]'
                              }
                            >
                              {getStockHealthLabel(health)}
                            </span>
                          </td>
                          <td className="px-5 py-3.5 text-right whitespace-nowrap">
                            <span className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                aria-label={`បន្ថែមស្តុក 10 សម្រាប់ ${p.name}`}
                                onClick={() => adjustStock(p.id, 10, 'បន្ថែមស្តុករហ័ស (+10)')}
                                className="px-2.5 py-1 text-xs font-mono font-medium bg-[#F3F1EC] hover:bg-[#1C1917] hover:text-white rounded-md transition-colors"
                              >
                                +10
                              </button>
                              <button
                                type="button"
                                aria-label={`បន្ថែមស្តុក 25 សម្រាប់ ${p.name}`}
                                onClick={() => adjustStock(p.id, 25, 'បន្ថែមស្តុករហ័ស (+25)')}
                                className="px-2.5 py-1 text-xs font-mono font-medium bg-[#F3F1EC] hover:bg-[#1C1917] hover:text-white rounded-md transition-colors"
                              >
                                +25
                              </button>
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Right Panel: Custom Adjustment + Movement Log */}
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-white border border-[#E6E2D8] rounded-xl p-6 space-y-4">
              <h2 className="text-base font-bold text-[#1C1917]">កែសម្រួលស្តុកដោយផ្ទាល់</h2>
              <div className="space-y-3">
                <div className="space-y-1">
                  <label htmlFor="inv-product" className="block text-xs font-medium text-[#57534E]">
                    ជ្រើសរើសផលិតផល
                  </label>
                  <select
                    id="inv-product"
                    value={selectedProductId}
                    onChange={(e) => setSelectedProductId(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#E6E2D8] rounded-lg"
                  >
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.stock})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label htmlFor="inv-qty" className="block text-xs font-medium text-[#57534E]">
                    ចំនួន
                  </label>
                  <input
                    id="inv-qty"
                    type="number"
                    min="1"
                    value={deltaAmount}
                    onChange={(e) => setDeltaAmount(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono bg-[#FAF9F6] border border-[#E6E2D8] rounded-lg"
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor="inv-reason" className="block text-xs font-medium text-[#57534E]">
                    មូលហេតុ
                  </label>
                  <input
                    id="inv-reason"
                    type="text"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#E6E2D8] rounded-lg"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={(e) => handleAdjustForm(e, 1)}
                    className="inline-flex items-center justify-center gap-1 px-3 py-2 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>បន្ថែមចូល</span>
                  </button>
                  <button
                    type="button"
                    onClick={(e) => handleAdjustForm(e, -1)}
                    className="inline-flex items-center justify-center gap-1 px-3 py-2 text-xs font-semibold text-[#B91C1C] bg-[#FEF2F2] hover:bg-[#FEE2E2] border border-[#FECACA] rounded-lg"
                  >
                    <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>កាត់ចេញ</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="bg-white border border-[#E6E2D8] rounded-xl p-6 space-y-3">
              <h2 className="text-base font-bold text-[#1C1917]">ប្រវត្តិចលនាស្តុកថ្មីៗ</h2>
              <ul className="divide-y divide-[#F0ECE2] text-xs">
                {stockMovements.slice(0, 6).map((m) => (
                  <li key={m.id} className="py-2.5 flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-medium text-[#1C1917] truncate">{m.productName}</p>
                      <p className="text-[#78716C] truncate">{m.reason}</p>
                    </div>
                    <span
                      className={`font-mono tabular-nums font-bold shrink-0 ${
                        m.delta >= 0 ? 'text-[#15803D]' : 'text-[#B91C1C]'
                      }`}
                    >
                      {m.delta >= 0 ? `+${m.delta}` : m.delta}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
