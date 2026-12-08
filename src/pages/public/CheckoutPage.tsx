import React, { useRef, useState } from 'react';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { Link, useRouter } from '../../lib/router';
import { useStore } from '../../context/StoreContext';
import { PublicLayout } from '../../components/PublicLayout';
import type { PaymentMethod } from '../../types';
import { canRequestTelegramPhone, requestTelegramPhone, telegramUserName } from '../../lib/telegramWebApp';
import {
  calculateCartTotals,
  formatMoney,
  PAYMENT_METHOD_LABELS,
  validateCheckoutForm,
  type CheckoutValidationErrors,
} from '../../utils/commerce';

export function CheckoutPage() {
  const { navigate } = useRouter();
  const { cart, products, settings, placeOrder } = useStore();

  const [submitting, setSubmitting] = useState(false);
  // Opened from the Telegram bot: start with the Telegram account's name.
  const [customerName, setCustomerName] = useState(() => telegramUserName());
  const [customerPhone, setCustomerPhone] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [note, setNote] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [errors, setErrors] = useState<CheckoutValidationErrors>({});
  const formRef = useRef<HTMLFormElement>(null);

  const productMap = new Map(products.map((p) => [p.id, p]));
  const totals = calculateCartTotals(cart, products, settings);

  if (cart.length === 0) {
    return (
      <PublicLayout>
        <section className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
          <h1 className="text-2xl font-bold text-ink">មិនមានផលិតផលក្នុងរទេះទិញទេ</h1>
          <p className="text-sm text-ink-2">សូមបន្ថែមចាបហួយចូលរទេះជាមុនសិនមុនពេលបង់ប្រាក់។</p>
          <Link
            to="/products"
            className="inline-flex items-center px-5 py-2.5 text-sm font-semibold text-ink bg-brand rounded-lg"
          >
            ត្រឡប់ទៅបញ្ជីចាបហួយ
          </Link>
        </section>
      </PublicLayout>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    const nextErrors = validateCheckoutForm({
      customerName,
      customerPhone,
      deliveryAddress,
    });
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    // The server checks stock, prices and fees; on error it shows a message.
    const order = await placeOrder({
      customerName,
      customerPhone,
      deliveryAddress,
      note,
      paymentMethod,
    });
    setSubmitting(false);
    if (order) {
      navigate(`/order-success/${encodeURIComponent(order.code)}`);
    }
  };

  // Telegram: the bottom MainButton submits the form (same checks as the button below).
  const mainButton = {
    text: `បញ្ជាក់ការបញ្ជាទិញ · ${formatMoney(totals.totalKhr, settings.currency, settings.exchangeRate)}`,
    onClick: () => formRef.current?.requestSubmit(),
    loading: submitting,
  };

  return (
    <PublicLayout mainButton={mainButton}>
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
        <div className="mb-6">
          <Link
            to="/cart"
            className="inline-flex items-center gap-1.5 text-sm text-ink-2 hover:text-ink"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>ត្រឡប់ទៅរទេះទិញ</span>
          </Link>
        </div>

        <h1 className="text-3xl font-bold text-ink mb-8">បង់ប្រាក់ និងបញ្ជាក់ការបញ្ជាទិញ</h1>

        <form ref={formRef} onSubmit={handleSubmit} noValidate className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Customer & Payment Form */}
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-white border border-line rounded-2xl p-6 sm:p-8 space-y-5">
              <h2 className="text-lg font-bold text-ink">១. ព័ត៌មានអ្នកទទួល និងអាសយដ្ឋាន</h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="checkout-name" className="block text-sm font-medium text-ink">
                    ឈ្មោះពេញ *
                  </label>
                  <input
                    id="checkout-name"
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="ឧ. សុខ ដារ៉ា"
                    className={`w-full px-3.5 py-2.5 text-sm bg-page border rounded-lg focus:outline-none focus:bg-white ${
                      errors.customerName ? 'border-[#B91C1C]' : 'border-line focus:border-brand'
                    }`}
                  />
                  {errors.customerName && (
                    <p className="text-xs text-[#B91C1C]" role="alert">
                      {errors.customerName}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="checkout-phone" className="block text-sm font-medium text-ink">
                      លេខទូរស័ព្ទ *
                    </label>
                    {canRequestTelegramPhone() && (
                      <button
                        type="button"
                        onClick={async () => {
                          const phone = await requestTelegramPhone();
                          if (phone) setCustomerPhone(phone);
                        }}
                        className="text-xs font-semibold text-brand-deep hover:underline"
                      >
                        ប្រើលេខ Telegram
                      </button>
                    )}
                  </div>
                  <input
                    id="checkout-phone"
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="ឧ. 012 345 678"
                    className={`w-full px-3.5 py-2.5 text-sm bg-page border rounded-lg focus:outline-none focus:bg-white ${
                      errors.customerPhone ? 'border-[#B91C1C]' : 'border-line focus:border-brand'
                    }`}
                  />
                  {errors.customerPhone && (
                    <p className="text-xs text-[#B91C1C]" role="alert">
                      {errors.customerPhone}
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="checkout-address" className="block text-sm font-medium text-ink">
                  អាសយដ្ឋានដឹកជញ្ជូន *
                </label>
                <textarea
                  id="checkout-address"
                  rows={3}
                  required
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  placeholder="ផ្ទះលេខ ផ្លូវ សង្កាត់ ខណ្ឌ..."
                  className={`w-full px-3.5 py-2.5 text-sm bg-page border rounded-lg focus:outline-none focus:bg-white ${
                    errors.deliveryAddress ? 'border-[#B91C1C]' : 'border-line focus:border-brand'
                  }`}
                />
                {errors.deliveryAddress && (
                  <p className="text-xs text-[#B91C1C]" role="alert">
                    {errors.deliveryAddress}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="checkout-note" className="block text-sm font-medium text-ink">
                  កំណត់ចំណាំបន្ថែម (ស្រេចចិត្ត)
                </label>
                <input
                  id="checkout-note"
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="ឧ. សុំក្រូចឆ្មារបន្ថែម ឬទូរស័ព្ទមុនពេលមកដល់"
                  className="w-full px-3.5 py-2.5 text-sm bg-page border border-line rounded-lg focus:outline-none focus:bg-white focus:border-brand"
                />
              </div>
            </div>

            <div className="bg-white border border-line rounded-2xl p-6 sm:p-8 space-y-4">
              <h2 className="text-lg font-bold text-ink">២. វិធីសាស្ត្រទូទាត់ប្រាក់</h2>
              <div className="space-y-2.5">
                {(['cod', 'aba_khqr', 'wing'] as PaymentMethod[]).map((method) => (
                  <label
                    key={method}
                    className={`flex items-center justify-between gap-3 p-4 rounded-xl border cursor-pointer transition-colors ${
                      paymentMethod === method
                        ? 'border-brand bg-page'
                        : 'border-line hover:border-line-strong'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="paymentMethod"
                        value={method}
                        checked={paymentMethod === method}
                        onChange={() => setPaymentMethod(method)}
                        className="accent-brand"
                      />
                      <span className="text-sm font-medium text-ink">
                        {PAYMENT_METHOD_LABELS[method]}
                      </span>
                    </span>
                    <span className="text-xs text-muted">
                      {method === 'cod' ? 'សុវត្ថិភាព ១០០%' : 'ស្កេនភ្លាមៗ'}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          {/* Summary Sidebar */}
          <aside className="lg:col-span-5 bg-white border border-line rounded-2xl p-6 sm:p-8 space-y-5 lg:sticky lg:top-24">
            <h2 className="text-lg font-bold text-ink">សង្ខេបបញ្ជីទំនិញ</h2>
            <ul className="divide-y divide-tag text-sm">
              {cart.map((item) => {
                const product = productMap.get(item.productId);
                if (!product) return null;
                return (
                  <li key={`${item.productId}-${item.spiceOption}`} className="py-3 flex justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-medium text-ink truncate">{product.name}</p>
                      <p className="text-xs text-muted">
                        {item.spiceOption} × <span className="font-mono">{item.quantity}</span>
                      </p>
                    </div>
                    <span className="font-mono tabular-nums font-medium text-ink shrink-0">
                      {formatMoney(product.priceKhr * item.quantity, settings.currency, settings.exchangeRate)}
                    </span>
                  </li>
                );
              })}
            </ul>

            <dl className="space-y-2.5 text-sm border-t border-line pt-4">
              <div className="flex justify-between">
                <dt className="text-ink-2">សរុបរង</dt>
                <dd className="font-mono tabular-nums text-ink">
                  {formatMoney(totals.subtotalKhr, settings.currency, settings.exchangeRate)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ink-2">ថ្លៃដឹកជញ្ជូន</dt>
                <dd className="font-mono tabular-nums text-ink">
                  {totals.deliveryFeeKhr === 0
                    ? 'ឥតគិតថ្លៃ'
                    : formatMoney(totals.deliveryFeeKhr, settings.currency, settings.exchangeRate)}
                </dd>
              </div>
              <div className="flex justify-between pt-3 border-t border-line text-base font-bold">
                <dt className="text-ink">សរុបត្រូវបង់</dt>
                <dd className="font-mono tabular-nums text-brand-deep">
                  {formatMoney(totals.totalKhr, settings.currency, settings.exchangeRate)}
                </dd>
              </div>
            </dl>

            <button
              type="submit"
              disabled={submitting}
              className="tg-hide w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-ink bg-brand hover:bg-brand-hover rounded-lg transition-colors disabled:opacity-60 disabled:cursor-wait"
            >
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              <span>{submitting ? 'កំពុងបញ្ជាទិញ...' : 'បញ្ជាក់ការបញ្ជាទិញ'}</span>
            </button>
          </aside>
        </form>
      </section>
    </PublicLayout>
  );
}
