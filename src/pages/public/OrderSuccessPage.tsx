import { CheckCircle2, Copy } from 'lucide-react';
import { Link } from '../../lib/router';
import { useStore } from '../../context/StoreContext';
import { PublicLayout } from '../../components/PublicLayout';
import {
  formatMoney,
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
} from '../../utils/commerce';

export function OrderSuccessPage({ orderCode }: { orderCode: string }) {
  const { orders, settings, notify } = useStore();
  const order = orders.find((o) => o.code.toLowerCase() === orderCode.toLowerCase());

  const handleCopy = () => {
    if (navigator.clipboard && order) {
      navigator.clipboard.writeText(order.code).catch(() => {});
      notify(`បានចម្លងលេខកូដ ${order.code}`);
    }
  };

  if (!order) {
    return (
      <PublicLayout>
        <section className="max-w-2xl mx-auto px-4 py-20 text-center space-y-4">
          <h1 className="text-2xl font-bold text-ink">រកមិនឃើញលេខកូដការបញ្ជាទិញនេះទេ</h1>
          <Link
            to="/track-order"
            className="inline-flex px-5 py-2.5 text-sm font-semibold text-ink bg-brand rounded-lg"
          >
            ស្វែងរកក្នុងទំព័រតាមដាន
          </Link>
        </section>
      </PublicLayout>
    );
  }

  return (
    <PublicLayout>
      <section className="max-w-3xl mx-auto px-4 sm:px-6 py-12 lg:py-16">
        <div className="bg-white border border-line rounded-2xl p-6 sm:p-10 space-y-8">
          <div className="space-y-3 text-center">
            <CheckCircle2 className="w-12 h-12 text-[#15803D] mx-auto" aria-hidden="true" />
            <h1 className="text-2xl sm:text-3xl font-bold text-ink">
              បញ្ជាក់ការបញ្ជាទិញបានជោគជ័យ
            </h1>
            <p className="text-sm text-ink-2">
              អរគុណលោកអ្នក {order.customerName}! ហាងកំពុងពិនិត្យ និងរៀបចំអាហារជូនលោកអ្នក។
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 bg-page border border-line rounded-xl">
            <div>
              <p className="text-xs text-muted">លេខកូដតាមដានការបញ្ជាទិញ</p>
              <p className="text-xl font-bold font-mono tabular-nums text-ink mt-0.5">
                {order.code}
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-ink bg-white border border-line hover:border-ink rounded-lg transition-colors"
            >
              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
              <span>ចម្លងលេខកូដ</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-xs text-muted">អតិថិជន</p>
              <p className="font-medium text-ink mt-0.5">{order.customerName}</p>
              <p className="text-ink-2 font-mono text-xs mt-0.5">{order.customerPhone}</p>
            </div>
            <div>
              <p className="text-xs text-muted">វិធីបង់ប្រាក់ និងស្ថានភាព</p>
              <p className="font-medium text-ink mt-0.5">
                {PAYMENT_METHOD_LABELS[order.paymentMethod]}
              </p>
              <p className="text-xs text-[#B45309] font-medium mt-0.5">
                ស្ថានភាព៖ {ORDER_STATUS_LABELS[order.status]}
              </p>
            </div>
            <div className="sm:col-span-2">
              <p className="text-xs text-muted">អាសយដ្ឋានដឹកជញ្ជូន</p>
              <p className="text-ink mt-0.5">{order.deliveryAddress}</p>
            </div>
          </div>

          <div className="border-t border-line pt-5 space-y-3">
            <h2 className="text-sm font-semibold text-ink">បញ្ជីមុខម្ហូប</h2>
            <ul className="divide-y divide-tag text-sm">
              {order.items.map((item, idx) => (
                <li key={`${item.productId}-${idx}`} className="py-2.5 flex justify-between gap-4">
                  <span>
                    {item.productName}{' '}
                    <span className="text-xs text-muted">
                      ({item.spiceOption} × {item.quantity})
                    </span>
                  </span>
                  <span className="font-mono tabular-nums font-medium">
                    {formatMoney(item.unitPriceKhr * item.quantity, settings.currency, settings.exchangeRate)}
                  </span>
                </li>
              ))}
            </ul>
            <div className="pt-3 border-t border-line flex justify-between text-base font-bold">
              <span>សរុបរួម</span>
              <span className="font-mono tabular-nums text-brand-deep">
                {formatMoney(order.totalKhr, settings.currency, settings.exchangeRate)}
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <Link
              to={`/track-order?code=${encodeURIComponent(order.code)}`}
              className="w-full sm:w-auto text-center px-6 py-3 text-sm font-semibold text-ink bg-brand hover:bg-brand-hover rounded-lg transition-colors"
            >
              តាមដានការបញ្ជាទិញនេះ
            </Link>
            <Link
              to="/products"
              className="w-full sm:w-auto text-center px-6 py-3 text-sm font-medium text-ink bg-hover hover:bg-line rounded-lg transition-colors"
            >
              បន្តទិញទំនិញ
            </Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
