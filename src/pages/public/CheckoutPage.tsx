import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { Link, useRouter } from '../../lib/router';
import { useStore } from '../../context/StoreContext';
import { PublicLayout } from '../../components/PublicLayout';
import type { PaymentMethod } from '../../types';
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

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [note, setNote] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [errors, setErrors] = useState<CheckoutValidationErrors>({});

  const productMap = new Map(products.map((p) => [p.id, p]));
  const totals = calculateCartTotals(cart, products, settings);

  if (cart.length === 0) {
    return (
      <PublicLayout>
        <section className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
          <h1 className="text-2xl font-bold text-[#1C1917]">មិនមានផលិតផលក្នុងរទេះទិញទេ</h1>
          <p className="text-sm text-[#57534E]">សូមបន្ថែមចាបហួយចូលរទេះជាមុនសិនមុនពេលបង់ប្រាក់។</p>
          <Link
            to="/products"
            className="inline-flex items-center px-5 py-2.5 text-sm font-semibold text-white bg-[#B4401E] rounded-lg"
          >
            ត្រឡប់ទៅបញ្ជីចាបហួយ
          </Link>
        </section>
      </PublicLayout>
    );
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors = validateCheckoutForm({
      customerName,
      customerPhone,
      deliveryAddress,
    });
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const order = placeOrder({
      customerName,
      customerPhone,
      deliveryAddress,
      note,
      paymentMethod,
    });
    if (order) {
      navigate(`/order-success/${encodeURIComponent(order.code)}`);
    }
  };

  return (
    <PublicLayout>
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
        <div className="mb-6">
          <Link
            to="/cart"
            className="inline-flex items-center gap-1.5 text-sm text-[#57534E] hover:text-[#1C1917]"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>ត្រឡប់ទៅរទេះទិញ</span>
          </Link>
        </div>

        <h1 className="text-3xl font-bold text-[#1C1917] mb-8">បង់ប្រាក់ និងបញ្ជាក់ការបញ្ជាទិញ</h1>

        <form onSubmit={handleSubmit} noValidate className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Customer & Payment Form */}
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-white border border-[#E6E2D8] rounded-2xl p-6 sm:p-8 space-y-5">
              <h2 className="text-lg font-bold text-[#1C1917]">១. ព័ត៌មានអ្នកទទួល និងអាសយដ្ឋាន</h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="checkout-name" className="block text-sm font-medium text-[#1C1917]">
                    ឈ្មោះពេញ *
                  </label>
                  <input
                    id="checkout-name"
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="ឧ. សុខ ដារ៉ា"
                    className={`w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border rounded-lg focus:outline-none focus:bg-white ${
                      errors.customerName ? 'border-[#B91C1C]' : 'border-[#E6E2D8] focus:border-[#B4401E]'
                    }`}
                  />
                  {errors.customerName && (
                    <p className="text-xs text-[#B91C1C]" role="alert">
                      {errors.customerName}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="checkout-phone" className="block text-sm font-medium text-[#1C1917]">
                    លេខទូរស័ព្ទ *
                  </label>
                  <input
                    id="checkout-phone"
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="ឧ. 012 345 678"
                    className={`w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border rounded-lg focus:outline-none focus:bg-white ${
                      errors.customerPhone ? 'border-[#B91C1C]' : 'border-[#E6E2D8] focus:border-[#B4401E]'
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
                <label htmlFor="checkout-address" className="block text-sm font-medium text-[#1C1917]">
                  អាសយដ្ឋានដឹកជញ្ជូន *
                </label>
                <textarea
                  id="checkout-address"
                  rows={3}
                  required
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  placeholder="ផ្ទះលេខ ផ្លូវ សង្កាត់ ខណ្ឌ..."
                  className={`w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border rounded-lg focus:outline-none focus:bg-white ${
                    errors.deliveryAddress ? 'border-[#B91C1C]' : 'border-[#E6E2D8] focus:border-[#B4401E]'
                  }`}
                />
                {errors.deliveryAddress && (
                  <p className="text-xs text-[#B91C1C]" role="alert">
                    {errors.deliveryAddress}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="checkout-note" className="block text-sm font-medium text-[#1C1917]">
                  កំណត់ចំណាំបន្ថែម (ស្រេចចិត្ត)
                </label>
                <input
                  id="checkout-note"
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="ឧ. សុំក្រូចឆ្មារបន្ថែម ឬទូរស័ព្ទមុនពេលមកដល់"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#E6E2D8] rounded-lg focus:outline-none focus:bg-white focus:border-[#B4401E]"
                />
              </div>
            </div>

            <div className="bg-white border border-[#E6E2D8] rounded-2xl p-6 sm:p-8 space-y-4">
              <h2 className="text-lg font-bold text-[#1C1917]">២. វិធីសាស្ត្រទូទាត់ប្រាក់</h2>
              <div className="space-y-2.5">
                {(['cod', 'aba_khqr', 'wing'] as PaymentMethod[]).map((method) => (
                  <label
                    key={method}
                    className={`flex items-center justify-between gap-3 p-4 rounded-xl border cursor-pointer transition-colors ${
                      paymentMethod === method
                        ? 'border-[#B4401E] bg-[#FAF9F6]'
                        : 'border-[#E6E2D8] hover:border-[#D6D0C4]'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="paymentMethod"
                        value={method}
                        checked={paymentMethod === method}
                        onChange={() => setPaymentMethod(method)}
                        className="accent-[#B4401E]"
                      />
                      <span className="text-sm font-medium text-[#1C1917]">
                        {PAYMENT_METHOD_LABELS[method]}
                      </span>
                    </span>
                    <span className="text-xs text-[#78716C]">
                      {method === 'cod' ? 'សុវត្ថិភាព ១០០%' : 'ស្កេនភ្លាមៗ'}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          {/* Summary Sidebar */}
          <aside className="lg:col-span-5 bg-white border border-[#E6E2D8] rounded-2xl p-6 sm:p-8 space-y-5 lg:sticky lg:top-24">
            <h2 className="text-lg font-bold text-[#1C1917]">សង្ខេបបញ្ជីទំនិញ</h2>
            <ul className="divide-y divide-[#F0ECE2] text-sm">
              {cart.map((item) => {
                const product = productMap.get(item.productId);
                if (!product) return null;
                return (
                  <li key={`${item.productId}-${item.spiceOption}`} className="py-3 flex justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-medium text-[#1C1917] truncate">{product.name}</p>
                      <p className="text-xs text-[#78716C]">
                        {item.spiceOption} × <span className="font-mono">{item.quantity}</span>
                      </p>
                    </div>
                    <span className="font-mono tabular-nums font-medium text-[#1C1917] shrink-0">
                      {formatMoney(product.priceKhr * item.quantity, settings.currency, settings.exchangeRate)}
                    </span>
                  </li>
                );
              })}
            </ul>

            <dl className="space-y-2.5 text-sm border-t border-[#E6E2D8] pt-4">
              <div className="flex justify-between">
                <dt className="text-[#57534E]">សរុបរង</dt>
                <dd className="font-mono tabular-nums text-[#1C1917]">
                  {formatMoney(totals.subtotalKhr, settings.currency, settings.exchangeRate)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#57534E]">ថ្លៃដឹកជញ្ជូន</dt>
                <dd className="font-mono tabular-nums text-[#1C1917]">
                  {totals.deliveryFeeKhr === 0
                    ? 'ឥតគិតថ្លៃ'
                    : formatMoney(totals.deliveryFeeKhr, settings.currency, settings.exchangeRate)}
                </dd>
              </div>
              <div className="flex justify-between pt-3 border-t border-[#E6E2D8] text-base font-bold">
                <dt className="text-[#1C1917]">សរុបត្រូវបង់</dt>
                <dd className="font-mono tabular-nums text-[#B4401E]">
                  {formatMoney(totals.totalKhr, settings.currency, settings.exchangeRate)}
                </dd>
              </div>
            </dl>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#B4401E] hover:bg-[#963315] rounded-lg transition-colors"
            >
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              <span>បញ្ជាក់ការបញ្ជាទិញ</span>
            </button>
          </aside>
        </form>
      </section>
    </PublicLayout>
  );
}
