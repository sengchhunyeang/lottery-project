import { ArrowRight, Plus } from 'lucide-react';
import { Link } from '../../lib/router';
import { useStore } from '../../context/StoreContext';
import { AdminLayout } from '../../components/AdminLayout';
import { RevenueExpenseChart } from '../../components/Charts';
import {
  aggregatePeriodSeries,
  formatMoney,
  getStockHealth,
  getStockHealthLabel,
  ORDER_STATUS_LABELS,
  summarizeFinancials,
} from '../../utils/commerce';

export function AdminDashboardPage() {
  const { orders, products, expenses, settings } = useStore();

  const todayPrefix = '2026-12-02';
  const todayOrders = orders.filter(
    (o) => o.createdAt.startsWith(todayPrefix) && o.status !== 'cancelled'
  );
  const todaySalesKhr = todayOrders.reduce((sum, o) => sum + o.totalKhr, 0);
  const lowStockProducts = products.filter((p) => getStockHealth(p) !== 'in_stock');
  const financials = summarizeFinancials(orders, expenses);
  const dailySeries = aggregatePeriodSeries(orders, expenses, 'daily', todayPrefix);

  return (
    <AdminLayout
      title="សង្ខេបថ្ងៃនេះ"
      breadcrumb="ផ្ទាំងសង្ខេប"
      action={
        <Link
          to="/admin/products/new"
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#B4401E] hover:bg-[#963315] rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>បន្ថែមផលិតផល</span>
        </Link>
      }
    >
      <div className="space-y-8">
        {/* 4 KPI Summary Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-[#E6E2D8] rounded-xl p-5 space-y-1">
            <p className="text-xs text-[#78716C]">លក់ថ្ងៃនេះ</p>
            <p className="text-2xl font-bold tabular-nums text-[#1C1917]">
              {formatMoney(todaySalesKhr, settings.currency, settings.exchangeRate)}
            </p>
            <p className="text-xs text-[#57534E] tabular-nums">
              ចំណូលសរុប {formatMoney(financials.revenueKhr, settings.currency, settings.exchangeRate)}
            </p>
          </div>

          <div className="bg-white border border-[#E6E2D8] rounded-xl p-5 space-y-1">
            <p className="text-xs text-[#78716C]">ការបញ្ជាទិញថ្ងៃនេះ</p>
            <p className="text-2xl font-bold tabular-nums text-[#1C1917]">
              {todayOrders.length}
            </p>
            <p className="text-xs text-[#B45309]">
              កំពុងរង់ចាំបញ្ជាក់៖ {orders.filter((o) => o.status === 'pending').length}
            </p>
          </div>

          <div className="bg-white border border-[#E6E2D8] rounded-xl p-5 space-y-1">
            <p className="text-xs text-[#78716C]">ស្តុកជិតអស់ / អស់ស្តុក</p>
            <p
              className={`text-2xl font-bold tabular-nums ${
                lowStockProducts.length > 0 ? 'text-[#B91C1C]' : 'text-[#15803D]'
              }`}
            >
              {lowStockProducts.length}
            </p>
            <p className="text-xs text-[#57534E]">
              ក្នុងចំណោមផលិតផល {products.length} មុខ
            </p>
          </div>

          <div className="bg-white border border-[#E6E2D8] rounded-xl p-5 space-y-1">
            <p className="text-xs text-[#78716C]">ចំណេញសុទ្ធសរុប</p>
            <p
              className={`text-2xl font-bold tabular-nums ${
                financials.netProfitKhr >= 0 ? 'text-[#15803D]' : 'text-[#B91C1C]'
              }`}
            >
              {formatMoney(financials.netProfitKhr, settings.currency, settings.exchangeRate)}
            </p>
            <p className="text-xs text-[#57534E] tabular-nums">
              ចំណាយសរុប {formatMoney(financials.expensesKhr, settings.currency, settings.exchangeRate)}
            </p>
          </div>
        </div>

        {/* Chart + Low Stock Alerts */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-8 bg-white border border-[#E6E2D8] rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-bold text-[#1C1917]">
                  និន្នាការចំណូលលក់ និងចំណាយ (៧ ថ្ងៃចុងក្រោយ)
                </h2>
                <p className="text-xs text-[#78716C] mt-0.5">
                  ទិន្នន័យធ្វើបច្ចុប្បន្នភាពដោយស្វ័យប្រវត្តិពីការបញ្ជាទិញ និងចំណាយ
                </p>
              </div>
              <Link
                to="/admin/reports"
                className="inline-flex items-center gap-1 text-xs font-medium text-[#B4401E] hover:underline whitespace-nowrap shrink-0"
              >
                <span>របាយការណ៍លម្អិត</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </div>
            <RevenueExpenseChart
              data={dailySeries}
              currency={settings.currency}
              exchangeRate={settings.exchangeRate}
            />
          </section>

          <section className="lg:col-span-4 bg-white border border-[#E6E2D8] rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[#1C1917]">ជូនដំណឹងស្តុកជិតអស់</h2>
              <Link
                to="/admin/inventory"
                className="text-xs font-medium text-[#B4401E] hover:underline whitespace-nowrap"
              >
                គ្រប់គ្រងស្តុក
              </Link>
            </div>

            {lowStockProducts.length === 0 ? (
              <p className="text-sm text-[#15803D] py-6 text-center">
                ផលិតផលទាំងអស់មានស្តុកគ្រប់គ្រាន់ល្អ។
              </p>
            ) : (
              <ul className="divide-y divide-[#F0ECE2]">
                {lowStockProducts.map((p) => {
                  const health = getStockHealth(p);
                  return (
                    <li key={p.id} className="py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#1C1917] truncate">{p.name}</p>
                        <p className="text-xs text-[#78716C] font-mono">{p.sku}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <p
                          className={`text-sm font-bold font-mono tabular-nums ${
                            health === 'out_of_stock' ? 'text-[#B91C1C]' : 'text-[#B45309]'
                          }`}
                        >
                          {p.stock}
                        </p>
                        <p className="text-[11px] text-[#78716C]">{getStockHealthLabel(health)}</p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        {/* Recent Orders Table */}
        <section className="bg-white border border-[#E6E2D8] rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#E6E2D8] flex items-center justify-between gap-4">
            <h2 className="text-base font-bold text-[#1C1917]">ការបញ្ជាទិញថ្មីៗ</h2>
            <Link
              to="/admin/orders"
              className="text-xs font-medium text-[#B4401E] hover:underline whitespace-nowrap"
            >
              មើលទាំងអស់ ({orders.length})
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#FAF9F6] text-xs text-[#78716C] border-b border-[#E6E2D8]">
                <tr>
                  <th className="px-6 py-3 font-medium">លេខកូដ</th>
                  <th className="px-6 py-3 font-medium">អតិថិជន</th>
                  <th className="px-6 py-3 font-medium">ស្ថានភាព</th>
                  <th className="px-6 py-3 font-medium text-right">ចំនួនមុខ</th>
                  <th className="px-6 py-3 font-medium text-right">សរុប</th>
                  <th className="px-6 py-3 font-medium text-right">សកម្មភាព</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0ECE2]">
                {orders.slice(0, 6).map((order) => (
                  <tr key={order.id} className="hover:bg-[#FAF9F6]/70">
                    <td className="px-6 py-3.5 font-mono text-xs font-semibold text-[#1C1917]">
                      {order.code}
                    </td>
                    <td className="px-6 py-3.5">
                      <p className="font-medium text-[#1C1917]">{order.customerName}</p>
                      <p className="text-xs font-mono text-[#78716C]">{order.customerPhone}</p>
                    </td>
                    <td className="px-6 py-3.5 text-xs font-medium">
                      <span
                        className={
                          order.status === 'completed'
                            ? 'text-[#15803D]'
                            : order.status === 'cancelled'
                            ? 'text-[#B91C1C]'
                            : order.status === 'delivering'
                            ? 'text-[#1D4ED8]'
                            : 'text-[#B45309]'
                        }
                      >
                        {ORDER_STATUS_LABELS[order.status]}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-right font-mono tabular-nums text-[#57534E]">
                      {order.items.reduce((s, i) => s + i.quantity, 0)}
                    </td>
                    <td className="px-6 py-3.5 text-right font-mono tabular-nums font-semibold text-[#1C1917]">
                      {formatMoney(order.totalKhr, settings.currency, settings.exchangeRate)}
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <Link
                        to={`/admin/orders/${order.id}`}
                        className="text-xs font-medium text-[#B4401E] hover:underline whitespace-nowrap"
                      >
                        មើលលម្អិត
                      </Link>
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
