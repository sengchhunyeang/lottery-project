import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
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
  const { orders, settings } = useStore();
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [search, setSearch] = useState('');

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

  return (
    <AdminLayout title="បញ្ជីការបញ្ជាទិញ" breadcrumb="ការបញ្ជាទិញ">
      <div className="space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-1 p-1 bg-[#F3F1EC] rounded-lg overflow-x-auto w-fit max-w-full">
            {STATUS_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  statusFilter === tab.id
                    ? 'bg-white text-[#1C1917] shadow-xs'
                    : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="w-4 h-4 text-[#78716C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <label htmlFor="admin-order-search" className="sr-only">
              ស្វែងរកការបញ្ជាទិញ
            </label>
            <input
              id="admin-order-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ស្វែងរកកូដ ឈ្មោះ ឬទូរស័ព្ទ..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#E6E2D8] rounded-lg focus:outline-none focus:border-[#B4401E]"
            />
          </div>
        </div>

        <div className="bg-white border border-[#E6E2D8] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#FAF9F6] text-xs text-[#78716C] border-b border-[#E6E2D8]">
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
              <tbody className="divide-y divide-[#F0ECE2]">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-10 text-center text-[#78716C]">
                      មិនមានការបញ្ជាទិញក្នុងប្រភេទនេះទេ។
                    </td>
                  </tr>
                ) : (
                  filtered.map((o) => (
                    <tr key={o.id} className="hover:bg-[#FAF9F6]/70">
                      <td className="px-5 py-3.5 font-mono text-xs font-semibold text-[#1C1917]">
                        {o.code}
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs text-[#78716C] whitespace-nowrap">
                        {o.createdAt.slice(0, 10)}
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-[#1C1917]">{o.customerName}</p>
                        <p className="text-xs font-mono text-[#78716C]">{o.customerPhone}</p>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-[#57534E]">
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
                      <td className="px-5 py-3.5 text-right font-mono tabular-nums font-semibold text-[#1C1917]">
                        {formatMoney(o.totalKhr, settings.currency, settings.exchangeRate)}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Link
                          to={`/admin/orders/${o.id}`}
                          className="text-xs font-medium text-[#B4401E] hover:underline whitespace-nowrap"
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
