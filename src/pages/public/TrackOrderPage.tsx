import React, { useEffect, useState } from 'react';
import { Check, Search } from 'lucide-react';
import { useRouter } from '../../lib/router';
import { useStore } from '../../context/StoreContext';
import { api, ApiError } from '../../lib/api';
import type { Order } from '../../types';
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
  const { myOrderCodes, settings } = useStore();
  const initialCode = query.get('code') ?? '';
  const [inputCode, setInputCode] = useState(initialCode);
  const [searchedCode, setSearchedCode] = useState(initialCode);
  const [matchedOrder, setMatchedOrder] = useState<Order | undefined>();
  const [lookup, setLookup] = useState<'idle' | 'loading' | 'done' | 'error'>('idle');
  const [lookupError, setLookupError] = useState('');

  // Ask the server for the order's status (no personal details come back).
  useEffect(() => {
    const code = searchedCode.trim();
    setMatchedOrder(undefined);
    if (!code) {
      setLookup('idle');
      return;
    }
    let cancelled = false;
    setLookup('loading');
    api
      .trackOrder(code)
      .then((r) => { if (!cancelled) { setMatchedOrder(r.order); setLookup('done'); } })
      .catch((err) => {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 404) {
          setLookup('done');
        } else {
          setLookupError(err instanceof Error ? err.message : String(err));
          setLookup('error');
        }
      });
    return () => { cancelled = true; };
  }, [searchedCode]);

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
          <p className="text-xs font-medium text-muted">ពិនិត្យស្ថានភាពដឹកជញ្ជូន</p>
          <h1 className="text-3xl font-bold text-ink">តាមដានការបញ្ជាទិញ</h1>
          <p className="text-sm text-ink-2">
            បញ្ចូលលេខកូដការបញ្ជាទិញរបស់លោកអ្នក (ឧ. CH-2026-1002) ដើម្បីមើលដំណើរការជាក់ស្ដែង។
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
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
              className="w-full pl-10 pr-4 py-3 text-sm font-mono bg-white border border-line rounded-lg focus:outline-none focus:border-brand"
            />
          </div>
          <button
            type="submit"
            className="px-6 py-3 text-sm font-semibold text-ink bg-brand hover:bg-brand-hover rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            ស្វែងរកការបញ្ជាទិញ
          </button>
        </form>

        {/* Orders placed from this browser */}
        {myOrderCodes.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
            <span>ការបញ្ជាទិញរបស់អ្នក៖</span>
            {myOrderCodes.slice(0, 4).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => quickPick(code)}
                className="font-mono px-2.5 py-1 bg-white border border-line hover:border-brand text-ink rounded-md transition-colors"
              >
                {code}
              </button>
            ))}
          </div>
        )}

        {lookup === 'loading' && (
          <p className="text-sm text-muted" role="status">កំពុងស្វែងរក...</p>
        )}

        {lookup === 'error' && (
          <p role="alert" className="p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#991B1B]">
            {lookupError}
          </p>
        )}

        {searchedCode && lookup === 'done' && !matchedOrder && (
          <div className="bg-white border border-line rounded-2xl p-8 text-center space-y-2">
            <p className="text-base font-semibold text-ink">
              រកមិនឃើញលេខកូដ &ldquo;{searchedCode}&rdquo; ទេ
            </p>
            <p className="text-sm text-ink-2">
              សូមពិនិត្យលេខកូដឡើងវិញ (ឧ. CH-2026-1002)។
            </p>
          </div>
        )}

        {matchedOrder && (
          <div className="bg-white border border-line rounded-2xl p-6 sm:p-8 space-y-8">
            <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-tag">
              <div>
                <p className="text-xs text-muted">លេខកូដការបញ្ជាទិញ</p>
                <h2 className="text-2xl font-bold font-mono tabular-nums text-ink mt-0.5">
                  {matchedOrder.code}
                </h2>
                <p className="text-xs text-muted mt-1">
                  កាលបរិច្ឆេទ៖ {new Date(matchedOrder.createdAt).toLocaleString('km-KH')} ·{' '}
                  {PAYMENT_METHOD_LABELS[matchedOrder.paymentMethod]}
                </p>
              </div>
              <div className="text-left sm:text-right">
                <p className="text-xs text-muted">ស្ថានភាពបច្ចុប្បន្ន</p>
                <p
                  className={`text-base font-bold mt-0.5 ${
                    matchedOrder.status === 'cancelled'
                      ? 'text-[#B91C1C]'
                      : matchedOrder.status === 'completed'
                      ? 'text-[#15803D]'
                      : 'text-brand-deep'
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
                          ? 'border-brand bg-page'
                          : done
                          ? 'border-line bg-white'
                          : 'border-tag bg-page/60 opacity-65'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-mono text-muted">0{idx + 1}</span>
                        {done && <Check className="w-4 h-4 text-[#15803D]" aria-hidden="true" />}
                      </div>
                      <p className="text-sm font-semibold text-ink">
                        {ORDER_STATUS_LABELS[step]}
                      </p>
                    </li>
                  );
                })}
              </ol>
            )}

            {/* Order Items */}
            <div className="space-y-3 border-t border-tag pt-5">
              <h3 className="text-sm font-semibold text-ink">ព័ត៌មានលម្អិត</h3>
              <ul className="divide-y divide-tag text-sm">
                {matchedOrder.items.map((item, idx) => (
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
              <div className="flex justify-between pt-3 border-t border-line text-base font-bold">
                <span>សរុប</span>
                <span className="font-mono tabular-nums text-brand-deep">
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
