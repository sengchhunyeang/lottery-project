import { useMemo, useState } from 'react';
import { Download, Loader2, Search } from 'lucide-react';
import { exportOrdersExcel } from '../../lib/exportOrdersExcel';
import { Link } from '../../lib/router';
import { useStore } from '../../context/StoreContext';
import { AdminLayout } from '../../components/AdminLayout';
import type { OrderStatus } from '../../types';
import {
  formatMoney,
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
} from '../../utils/commerce';

const STATUS_TABS: { id: 'all' | OrderStatus; label: string }[] = [
  { id: 'all', label: 'ទាំងអស់' },
  { id: 'pending', label: ORDER_STATUS_LABELS.pending },
  { id: 'confirmed', label: ORDER_STATUS_LABELS.confirmed },
  { id: 'delivering', label: ORDER_STATUS_LABELS.delivering },
  { id: 'completed', label: ORDER_STATUS_LABELS.completed },
  { id: 'cancelled', label: ORDER_STATUS_LABELS.cancelled },
];

export function AdminOrdersPage() {
  const { orders, settings, notify } = useStore();
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [search, setSearch] = useState('');
  const [exporting, setExporting] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter !== 'all' && o.status !== statusFilter) return false;
      if (q) {
        const hay = `${o.code} ${o.customerName} ${o.customerPhone}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [orders, statusFilter, search]);

  const handleExport = async () => {
    if (filtered.length === 0 || exporting) return;
    setExporting(true);
    try {
      const label = STATUS_TABS.find((t) => t.id === statusFilter)?.label ?? '';
      await exportOrdersExcel(filtered, search.trim() ? `${label} · ស្វែងរក "${search.trim()}"` : label);
      notify(`បានទាញយក Excel (${filtered.length} ការបញ្ជាទិញ)`);
    } catch (err) {
      console.error(err);
      notify('ទាញយក Excel មិនបានសម្រេច', 'error');
    } finally {
      setExporting(false);
    }
  };

  return (
    <AdminLayout
      title="បញ្ជីការបញ្ជាទិញ"
      breadcrumb="ការបញ្ជាទិញ"
      action={
        <button
          type="button"
          onClick={handleExport}
          disabled={filtered.length === 0 || exporting}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-ink hover:bg-brand hover:text-ink rounded-lg transition-colors whitespace-nowrap disabled:opacity-50 disabled:pointer-events-none"
        >
          {exporting ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
          )}
          <span>ទាញយក Excel</span>
        </button>
      }
    >
      <div className="space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-1 p-1 bg-hover rounded-lg overflow-x-auto w-fit max-w-full">
            {STATUS_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  statusFilter === tab.id
                    ? 'bg-white text-ink shadow-xs'
                    : 'text-ink-2 hover:text-ink'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <label htmlFor="admin-order-search" className="sr-only">
              ស្វែងរកការបញ្ជាទិញ
            </label>
            <input
              id="admin-order-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ស្វែងរកកូដ ឈ្មោះ ឬទូរស័ព្ទ..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-line rounded-lg focus:outline-none focus:border-brand"
            />
          </div>
        </div>

        <div className="bg-white border border-line rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-page text-xs text-muted border-b border-line">
                <tr>
                  <th className="px-5 py-3 font-medium">លេខកូដ</th>
                  <th className="px-5 py-3 font-medium">កាលបរិច្ឆេទ</th>
                  <th className="px-5 py-3 font-medium">អតិថិជន</th>
                  <th className="px-5 py-3 font-medium">ការទូទាត់</th>
                  <th className="px-5 py-3 font-medium">ស្ថានភាព</th>
                  <th className="px-5 py-3 font-medium text-right">សរុប</th>
                  <th className="px-5 py-3 font-medium text-right">សកម្មភាព</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-tag">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-10 text-center text-muted">
                      មិនមានការបញ្ជាទិញក្នុងប្រភេទនេះទេ។
                    </td>
                  </tr>
                ) : (
                  filtered.map((o) => (
                    <tr key={o.id} className="hover:bg-page/70">
                      <td className="px-5 py-3.5 font-mono text-xs font-semibold text-ink">
                        {o.code}
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs text-muted whitespace-nowrap">
                        {o.createdAt.slice(0, 10)}
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-ink">{o.customerName}</p>
                        <p className="text-xs font-mono text-muted">{o.customerPhone}</p>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-ink-2">
                        {PAYMENT_METHOD_LABELS[o.paymentMethod]}
                      </td>
                      <td className="px-5 py-3.5 text-xs font-medium">
                        <span
                          className={
                            o.status === 'completed'
                              ? 'text-[#15803D]'
                              : o.status === 'cancelled'
                              ? 'text-[#B91C1C]'
                              : o.status === 'delivering'
                              ? 'text-[#1D4ED8]'
                              : 'text-[#B45309]'
                          }
                        >
                          {ORDER_STATUS_LABELS[o.status]}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono tabular-nums font-semibold text-ink">
                        {formatMoney(o.totalKhr, settings.currency, settings.exchangeRate)}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Link
                          to={`/admin/orders/${o.id}`}
                          className="text-xs font-medium text-brand-deep hover:underline whitespace-nowrap"
                        >
                          មើល / ប្តូរស្ថានភាព
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
