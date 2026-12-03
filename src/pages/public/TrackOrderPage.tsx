import React, { useState } from 'react';
import { Check, Search } from 'lucide-react';
import { useRouter } from '../../lib/router';
import { useStore } from '../../context/StoreContext';
import { PublicLayout } from '../../components/PublicLayout';
import {
  formatMoney,
  getOrderStepIndex,
  ORDER_STATUS_LABELS,
  ORDER_TIMELINE_STEPS,
  PAYMENT_METHOD_LABELS,
} from '../../utils/commerce';

export function TrackOrderPage() {
  const { query, navigate } = useRouter();
  const { orders, settings } = useStore();
  const initialCode = query.get('code') ?? '';
  const [inputCode, setInputCode] = useState(initialCode);
  const [searchedCode, setSearchedCode] = useState(initialCode);

  const matchedOrder = searchedCode
    ? orders.find((o) => o.code.toLowerCase() === searchedCode.trim().toLowerCase())
    : undefined;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = inputCode.trim();
    setSearchedCode(cleaned);
    if (cleaned) {
      navigate(`/track-order?code=${encodeURIComponent(cleaned)}`, { replace: true });
    }
  };

  const quickPick = (code: string) => {
    setInputCode(code);
    setSearchedCode(code);
    navigate(`/track-order?code=${encodeURIComponent(code)}`, { replace: true });
  };

  const stepIndex = matchedOrder ? getOrderStepIndex(matchedOrder.status) : -1;

  return (
    <PublicLayout>
      <section className="max-w-4xl mx-auto px-4 sm:px-6 py-10 lg:py-14 space-y-8">
        <div className="space-y-2">
          <p className="text-xs font-medium text-[#78716C]">ពិនិត្យស្ថានភាពដឹកជញ្ជូន</p>
          <h1 className="text-3xl font-bold text-[#1C1917]">តាមដានការបញ្ជាទិញ</h1>
          <p className="text-sm text-[#57534E]">
            បញ្ចូលលេខកូដការបញ្ជាទិញរបស់លោកអ្នក (ឧ. CH-2026-1002) ដើម្បីមើលដំណើរការជាក់ស្ដែង។
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-[#78716C] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <label htmlFor="track-code-input" className="sr-only">
              លេខកូដការបញ្ជាទិញ
            </label>
            <input
              id="track-code-input"
              type="text"
              value={inputCode}
              onChange={(e) => setInputCode(e.target.value)}
              placeholder="បញ្ចូលលេខកូដ ឧ. CH-2026-1002"
              className="w-full pl-10 pr-4 py-3 text-sm font-mono bg-white border border-[#E6E2D8] rounded-lg focus:outline-none focus:border-[#B4401E]"
            />
          </div>
          <button
            type="submit"
            className="px-6 py-3 text-sm font-semibold text-white bg-[#B4401E] hover:bg-[#963315] rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            ស្វែងរកការបញ្ជាទិញ
          </button>
        </form>

        {/* Quick sample order selector for mockup exploration */}
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#78716C]">
          <span>លេខកូដគំរូ៖</span>
          {orders.slice(0, 4).map((o) => (
            <button
              key={o.id}
              type="button"
              onClick={() => quickPick(o.code)}
              className="font-mono px-2.5 py-1 bg-white border border-[#E6E2D8] hover:border-[#B4401E] text-[#1C1917] rounded-md transition-colors"
            >
              {o.code}
            </button>
          ))}
        </div>

        {searchedCode && !matchedOrder && (
          <div className="bg-white border border-[#E6E2D8] rounded-2xl p-8 text-center space-y-2">
            <p className="text-base font-semibold text-[#1C1917]">
              រកមិនឃើញលេខកូដ &ldquo;{searchedCode}&rdquo; ទេ
            </p>
            <p className="text-sm text-[#57534E]">
              សូមពិនិត្យលេខកូដឡើងវិញ ឬសាកល្បងលេខកូដគំរូខាងលើ។
            </p>
          </div>
        )}

        {matchedOrder && (
          <div className="bg-white border border-[#E6E2D8] rounded-2xl p-6 sm:p-8 space-y-8">
            <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#F0ECE2]">
              <div>
                <p className="text-xs text-[#78716C]">លេខកូដការបញ្ជាទិញ</p>
                <h2 className="text-2xl font-bold font-mono tabular-nums text-[#1C1917] mt-0.5">
                  {matchedOrder.code}
                </h2>
                <p className="text-xs text-[#78716C] mt-1">
                  កាលបរិច្ឆេទ៖ {new Date(matchedOrder.createdAt).toLocaleString('km-KH')} ·{' '}
                  {PAYMENT_METHOD_LABELS[matchedOrder.paymentMethod]}
                </p>
              </div>
              <div className="text-left sm:text-right">
                <p className="text-xs text-[#78716C]">ស្ថានភាពបច្ចុប្បន្ន</p>
                <p
                  className={`text-base font-bold mt-0.5 ${
                    matchedOrder.status === 'cancelled'
                      ? 'text-[#B91C1C]'
                      : matchedOrder.status === 'completed'
                      ? 'text-[#15803D]'
                      : 'text-[#B4401E]'
                  }`}
                >
                  {ORDER_STATUS_LABELS[matchedOrder.status]}
                </p>
              </div>
            </div>

            {/* 4-Step Progress Timeline */}
            {matchedOrder.status === 'cancelled' ? (
              <div className="p-4 bg-[#FEF2F2] border border-[#FECACA] rounded-xl text-sm text-[#991B1B]">
                ការបញ្ជាទិញនេះត្រូវបានបោះបង់។ សូមទាក់ទងហាងតាមលេខ {settings.phone} ប្រសិនបើមានសំណួរ។
              </div>
            ) : (
              <ol className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {ORDER_TIMELINE_STEPS.map((step, idx) => {
                  const done = idx <= stepIndex;
                  const current = idx === stepIndex;
                  return (
                    <li
                      key={step}
                      className={`p-4 rounded-xl border ${
                        current
                          ? 'border-[#B4401E] bg-[#FAF9F6]'
                          : done
                          ? 'border-[#E6E2D8] bg-white'
                          : 'border-[#F0ECE2] bg-[#FAF9F6]/60 opacity-65'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-mono text-[#78716C]">0{idx + 1}</span>
                        {done && <Check className="w-4 h-4 text-[#15803D]" aria-hidden="true" />}
                      </div>
                      <p className="text-sm font-semibold text-[#1C1917]">
                        {ORDER_STATUS_LABELS[step]}
                      </p>
                    </li>
                  );
                })}
              </ol>
            )}

            {/* Order Items */}
            <div className="space-y-3 border-t border-[#F0ECE2] pt-5">
              <h3 className="text-sm font-semibold text-[#1C1917]">ព័ត៌មានលម្អិត</h3>
              <ul className="divide-y divide-[#F0ECE2] text-sm">
                {matchedOrder.items.map((item, idx) => (
                  <li key={`${item.productId}-${idx}`} className="py-2.5 flex justify-between gap-4">
                    <span>
                      {item.productName}{' '}
                      <span className="text-xs text-[#78716C]">
                        ({item.spiceOption} × {item.quantity})
                      </span>
                    </span>
                    <span className="font-mono tabular-nums font-medium">
                      {formatMoney(item.unitPriceKhr * item.quantity, settings.currency, settings.exchangeRate)}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="flex justify-between pt-3 border-t border-[#E6E2D8] text-base font-bold">
                <span>សរុប</span>
                <span className="font-mono tabular-nums text-[#B4401E]">
                  {formatMoney(matchedOrder.totalKhr, settings.currency, settings.exchangeRate)}
                </span>
              </div>
            </div>
          </div>
        )}
      </section>
    </PublicLayout>
  );
}
