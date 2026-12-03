import { ArrowLeft, Printer } from 'lucide-react';
import { Link } from '../../lib/router';
import { useStore } from '../../context/StoreContext';
import { AdminLayout } from '../../components/AdminLayout';
import type { OrderStatus } from '../../types';
import {
  formatMoney,
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
} from '../../utils/commerce';

const ALL_STATUSES: OrderStatus[] = [
  'pending',
  'confirmed',
  'delivering',
  'completed',
  'cancelled',
];

export function AdminOrderDetailPage({ orderId }: { orderId: string }) {
  const { orders, settings, updateOrderStatus } = useStore();
  const order = orders.find((o) => o.id === orderId);

  if (!order) {
    return (
      <AdminLayout title="រកមិនឃើញការបញ្ជាទិញ" breadcrumb="ការបញ្ជាទិញ / លម្អិត">
        <div className="bg-white border border-line rounded-xl p-10 text-center space-y-4">
          <p className="text-base font-semibold">រកមិនឃើញព័ត៌មានការបញ្ជាទិញនេះទេ។</p>
          <Link
            to="/admin/orders"
            className="inline-flex px-4 py-2 text-sm font-medium text-ink bg-brand rounded-lg"
          >
            ត្រឡប់ទៅបញ្ជីការបញ្ជាទិញ
          </Link>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout
      title={`ការបញ្ជាទិញ ${order.code}`}
      breadcrumb={`ការបញ្ជាទិញ / ${order.code}`}
      action={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-ink bg-hover hover:bg-line rounded-lg whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            <span>បោះពុម្ពវិក្កយបត្រ</span>
          </button>
          <Link
            to="/admin/orders"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-ink-2 bg-white border border-line hover:text-ink rounded-lg whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>ត្រឡប់ក្រោយ</span>
          </Link>
        </div>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Order Items & Receipt */}
        <div className="lg:col-span-8 bg-white border border-line rounded-xl p-6 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-tag">
            <div>
              <p className="text-xs text-muted">លេខកូដវិក្កយបត្រ</p>
              <p className="text-xl font-bold font-mono text-ink mt-0.5">{order.code}</p>
              <p className="text-xs text-muted mt-1">
                បង្កើតនៅ៖ {new Date(order.createdAt).toLocaleString('km-KH')}
              </p>
            </div>
            <div className="text-left sm:text-right">
              <p className="text-xs text-muted">វិធីទូទាត់</p>
              <p className="text-sm font-semibold text-ink mt-0.5">
                {PAYMENT_METHOD_LABELS[order.paymentMethod]}
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-muted border-b border-line">
                <tr>
                  <th className="py-2.5 font-medium">មុខម្ហូប</th>
                  <th className="py-2.5 font-medium text-right">តម្លៃឯកតា</th>
                  <th className="py-2.5 font-medium text-right">ចំនួន</th>
                  <th className="py-2.5 font-medium text-right">សរុប</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-tag">
                {order.items.map((item, idx) => (
                  <tr key={`${item.productId}-${idx}`}>
                    <td className="py-3.5">
                      <p className="font-medium text-ink">{item.productName}</p>
                      <p className="text-xs text-muted">
                        {item.sku} · {item.spiceOption}
                      </p>
                    </td>
                    <td className="py-3.5 text-right font-mono tabular-nums text-ink-2">
                      {formatMoney(item.unitPriceKhr, settings.currency, settings.exchangeRate)}
                    </td>
                    <td className="py-3.5 text-right font-mono tabular-nums text-ink">
                      {item.quantity}
                    </td>
                    <td className="py-3.5 text-right font-mono tabular-nums font-semibold text-ink">
                      {formatMoney(
                        item.unitPriceKhr * item.quantity,
                        settings.currency,
                        settings.exchangeRate
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <dl className="pt-4 border-t border-line space-y-2 text-sm max-w-xs ml-auto">
            <div className="flex justify-between">
              <dt className="text-ink-2">សរុបរង</dt>
              <dd className="font-mono tabular-nums">
                {formatMoney(order.subtotalKhr, settings.currency, settings.exchangeRate)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-ink-2">ថ្លៃដឹកជញ្ជូន</dt>
              <dd className="font-mono tabular-nums">
                {order.deliveryFeeKhr === 0
                  ? 'ឥតគិតថ្លៃ'
                  : formatMoney(order.deliveryFeeKhr, settings.currency, settings.exchangeRate)}
              </dd>
            </div>
            <div className="flex justify-between pt-2 border-t border-line text-base font-bold">
              <dt>សរុបរួម</dt>
              <dd className="font-mono tabular-nums text-brand-deep">
                {formatMoney(order.totalKhr, settings.currency, settings.exchangeRate)}
              </dd>
            </div>
          </dl>
        </div>

        {/* Status Transition & Customer Card */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white border border-line rounded-xl p-6 space-y-4">
            <h2 className="text-base font-bold text-ink">ប្តូរស្ថានភាពការបញ្ជាទិញ</h2>
            <p className="text-xs text-muted">
              ស្ថានភាពបច្ចុប្បន្ន៖{' '}
              <strong className="text-ink">{ORDER_STATUS_LABELS[order.status]}</strong>
            </p>
            <div className="space-y-2">
              {ALL_STATUSES.map((st) => {
                const active = order.status === st;
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => updateOrderStatus(order.id, st)}
                    className={`w-full text-left px-4 py-2.5 text-sm font-medium rounded-lg border transition-colors ${
                      active
                        ? 'bg-ink text-white border-ink'
                        : st === 'cancelled'
                        ? 'bg-white text-[#B91C1C] border-line hover:border-[#B91C1C]'
                        : 'bg-page text-ink border-line hover:border-brand'
                    }`}
                  >
                    {ORDER_STATUS_LABELS[st]}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="bg-white border border-line rounded-xl p-6 space-y-3 text-sm">
            <h2 className="text-base font-bold text-ink">ព័ត៌មានអតិថិជន</h2>
            <div>
              <p className="text-xs text-muted">ឈ្មោះ</p>
              <p className="font-medium text-ink">{order.customerName}</p>
            </div>
            <div>
              <p className="text-xs text-muted">លេខទូរស័ព្ទ</p>
              <p className="font-mono text-ink">{order.customerPhone}</p>
            </div>
            <div>
              <p className="text-xs text-muted">អាសយដ្ឋានដឹកជញ្ជូន</p>
              <p className="text-ink-2">{order.deliveryAddress}</p>
            </div>
            {order.note && (
              <div>
                <p className="text-xs text-muted">កំណត់ចំណាំ</p>
                <p className="text-ink-2">{order.note}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
