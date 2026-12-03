import { useState } from 'react';
import { Download } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { AdminLayout } from '../../components/AdminLayout';
import { RevenueExpenseChart } from '../../components/Charts';
import {
  aggregatePeriodSeries,
  buildOrdersCsv,
  computeTopProducts,
  formatMoney,
  summarizeFinancials,
} from '../../utils/commerce';

export function AdminReportsPage() {
  const { orders, expenses, settings, notify } = useStore();
  const [mode, setMode] = useState<'daily' | 'monthly'>('daily');

  const summary = summarizeFinancials(orders, expenses);
  const series = aggregatePeriodSeries(orders, expenses, mode, '2026-12-02');
  const topProducts = computeTopProducts(orders);

  const handleDownloadCsv = () => {
    const csv = buildOrdersCsv(orders);
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `chaphouy-report-${mode}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    notify('បានទាញយកឯកសាររបាយការណ៍ CSV');
  };

  return (
    <AdminLayout
      title="របាយការណ៍ប្រចាំថ្ងៃ និងប្រចាំខែ"
      breadcrumb="របាយការណ៍"
      action={
        <button
          type="button"
          onClick={handleDownloadCsv}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-ink hover:bg-brand hover:text-ink rounded-lg transition-colors whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5" aria-hidden="true" />
          <span>ទាញយក CSV</span>
        </button>
      }
    >
      <div className="space-y-6">
        {/* Daily / Monthly Switcher */}
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-1 p-1 bg-hover rounded-lg">
            <button
              type="button"
              onClick={() => setMode('daily')}
              className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                mode === 'daily'
                  ? 'bg-white text-ink shadow-xs'
                  : 'text-ink-2 hover:text-ink'
              }`}
            >
              របាយការណ៍ប្រចាំថ្ងៃ (៧ ថ្ងៃ)
            </button>
            <button
              type="button"
              onClick={() => setMode('monthly')}
              className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                mode === 'monthly'
                  ? 'bg-white text-ink shadow-xs'
                  : 'text-ink-2 hover:text-ink'
              }`}
            >
              របាយការណ៍ប្រចាំខែ (៦ ខែ)
            </button>
          </div>
          <p className="text-xs text-muted">
            រូបិយប័ណ្ណ៖ {settings.currency} (១ USD = {settings.exchangeRate.toLocaleString('en-US')} ៛)
          </p>
        </div>

        {/* Financial KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-line rounded-xl p-5 space-y-1">
            <p className="text-xs text-muted">ចំណូលលក់សរុប</p>
            <p className="text-2xl font-bold font-mono tabular-nums text-ink">
              {formatMoney(summary.revenueKhr, settings.currency, settings.exchangeRate)}
            </p>
            <p className="text-xs text-ink-2">{summary.orderCount} ការបញ្ជាទិញសកម្ម</p>
          </div>

          <div className="bg-white border border-line rounded-xl p-5 space-y-1">
            <p className="text-xs text-muted">ថ្លៃដើមទំនិញ (COGS)</p>
            <p className="text-2xl font-bold font-mono tabular-nums text-ink">
              {formatMoney(summary.cogsKhr, settings.currency, settings.exchangeRate)}
            </p>
            <p className="text-xs text-ink-2">
              ចំណេញដុល {formatMoney(summary.grossProfitKhr, settings.currency, settings.exchangeRate)}
            </p>
          </div>

          <div className="bg-white border border-line rounded-xl p-5 space-y-1">
            <p className="text-xs text-muted">ចំណាយប្រតិបត្តិការ</p>
            <p className="text-2xl font-bold font-mono tabular-nums text-[#B45309]">
              {formatMoney(summary.expensesKhr, settings.currency, settings.exchangeRate)}
            </p>
            <p className="text-xs text-ink-2">{expenses.length} កំណត់ត្រាចំណាយ</p>
          </div>

          <div className="bg-white border border-line rounded-xl p-5 space-y-1">
            <p className="text-xs text-muted">ចំណេញសុទ្ធ</p>
            <p
              className={`text-2xl font-bold font-mono tabular-nums ${
                summary.netProfitKhr >= 0 ? 'text-[#15803D]' : 'text-[#B91C1C]'
              }`}
            >
              {formatMoney(summary.netProfitKhr, settings.currency, settings.exchangeRate)}
            </p>
            <p className="text-xs text-ink-2">
              បានបញ្ចប់ {summary.completedOrderCount} / {summary.orderCount} បញ្ជាទិញ
            </p>
          </div>
        </div>

        {/* Chart */}
        <section className="bg-white border border-line rounded-xl p-6 space-y-4">
          <h2 className="text-base font-bold text-ink">
            {mode === 'daily'
              ? 'ចំណូល និងចំណាយប្រចាំថ្ងៃ'
              : 'ចំណូល និងចំណាយប្រចាំខែ'}
          </h2>
          <RevenueExpenseChart
            data={series}
            currency={settings.currency}
            exchangeRate={settings.exchangeRate}
          />
        </section>

        {/* Top Products */}
        <section className="bg-white border border-line rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-line">
            <h2 className="text-base font-bold text-ink">ផលិតផលលក់ដាច់ជាងគេ</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-page text-xs text-muted border-b border-line">
                <tr>
                  <th className="px-6 py-3 font-medium">ផលិតផល</th>
                  <th className="px-6 py-3 font-medium text-right">ចំនួនលក់ចេញ</th>
                  <th className="px-6 py-3 font-medium text-right">ចំណូលលក់</th>
                  <th className="px-6 py-3 font-medium text-right">ចំណេញដុល</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-tag">
                {topProducts.map((row) => (
                  <tr key={row.productId} className="hover:bg-page/70">
                    <td className="px-6 py-3.5">
                      <p className="font-medium text-ink">{row.productName}</p>
                      <p className="text-xs font-mono text-muted">{row.sku}</p>
                    </td>
                    <td className="px-6 py-3.5 text-right font-mono tabular-nums text-ink">
                      {row.unitsSold}
                    </td>
                    <td className="px-6 py-3.5 text-right font-mono tabular-nums font-semibold text-ink">
                      {formatMoney(row.revenueKhr, settings.currency, settings.exchangeRate)}
                    </td>
                    <td className="px-6 py-3.5 text-right font-mono tabular-nums font-semibold text-[#15803D]">
                      {formatMoney(row.profitKhr, settings.currency, settings.exchangeRate)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </AdminLayout>
  );
}
