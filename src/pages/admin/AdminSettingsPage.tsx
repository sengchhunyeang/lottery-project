import React, { useState } from 'react';
import { RotateCcw, Save } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { AdminLayout } from '../../components/AdminLayout';
import type { CurrencyMode } from '../../types';

export function AdminSettingsPage() {
  const { settings, updateSettings, resetDemoData, adminSession, sendTelegram } = useStore();
  const [telegramBusy, setTelegramBusy] = useState<'test' | 'summary' | 'report' | null>(null);
  const canUseTelegram = adminSession?.role === 'admin' || adminSession?.role === 'stock_manager';
  const runTelegram = async (type: 'test' | 'summary' | 'report') => {
    setTelegramBusy(type);
    await sendTelegram(type);
    setTelegramBusy(null);
  };
  const [confirmReset, setConfirmReset] = useState(false);
  const isAdmin = adminSession?.role === 'admin';
  const [shopName, setShopName] = useState(settings.shopName);
  const [tagline, setTagline] = useState(settings.tagline);
  const [phone, setPhone] = useState(settings.phone);
  const [email, setEmail] = useState(settings.email);
  const [address, setAddress] = useState(settings.address);
  const [openingHours, setOpeningHours] = useState(settings.openingHours);
  const [currency, setCurrency] = useState<CurrencyMode>(settings.currency);
  const [exchangeRate, setExchangeRate] = useState(String(settings.exchangeRate));
  const [deliveryFeeKhr, setDeliveryFeeKhr] = useState(String(settings.deliveryFeeKhr));
  const [freeDeliveryThresholdKhr, setFreeDeliveryThresholdKhr] = useState(
    String(settings.freeDeliveryThresholdKhr)
  );
  const [defaultLowStockThreshold, setDefaultLowStockThreshold] = useState(
    String(settings.defaultLowStockThreshold)
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({
      shopName: shopName.trim() || settings.shopName,
      tagline: tagline.trim(),
      phone: phone.trim(),
      email: email.trim(),
      address: address.trim(),
      openingHours: openingHours.trim(),
      currency,
      exchangeRate: Math.max(1000, Number(exchangeRate) || 4100),
      deliveryFeeKhr: Math.max(0, Number(deliveryFeeKhr) || 0),
      freeDeliveryThresholdKhr: Math.max(0, Number(freeDeliveryThresholdKhr) || 0),
      defaultLowStockThreshold: Math.max(1, Number(defaultLowStockThreshold) || 5),
    });
  };

  return (
    <AdminLayout title="ការកំណត់ហាង ប្រាក់ និងការដឹកជញ្ជូន" breadcrumb="ការកំណត់">
      <form onSubmit={handleSubmit} className="max-w-4xl space-y-6">
        {/* Shop Profile */}
        <section className="bg-white border border-line rounded-xl p-6 space-y-4">
          <h2 className="text-base font-bold text-ink">១. ព័ត៌មានហាង</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="set-name" className="block text-sm font-medium text-ink">
                ឈ្មោះហាង
              </label>
              <input
                id="set-name"
                type="text"
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-page border border-line rounded-lg"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="set-phone" className="block text-sm font-medium text-ink">
                លេខទូរស័ព្ទហាង
              </label>
              <input
                id="set-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3.5 py-2 text-sm font-mono bg-page border border-line rounded-lg"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="set-email" className="block text-sm font-medium text-ink">
                អ៊ីមែលទំនាក់ទំនង
              </label>
              <input
                id="set-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2 text-sm font-mono bg-page border border-line rounded-lg"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="set-hours" className="block text-sm font-medium text-ink">
                ម៉ោងបើកបម្រើ
              </label>
              <input
                id="set-hours"
                type="text"
                value={openingHours}
                onChange={(e) => setOpeningHours(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-page border border-line rounded-lg"
              />
            </div>

            <div className="sm:col-span-2 space-y-1.5">
              <label htmlFor="set-tagline" className="block text-sm font-medium text-ink">
                ពាក្យស្លោកខ្លី
              </label>
              <input
                id="set-tagline"
                type="text"
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-page border border-line rounded-lg"
              />
            </div>

            <div className="sm:col-span-2 space-y-1.5">
              <label htmlFor="set-addr" className="block text-sm font-medium text-ink">
                អាសយដ្ឋានហាង
              </label>
              <input
                id="set-addr"
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-page border border-line rounded-lg"
              />
            </div>
          </div>
        </section>

        {/* Currency & Delivery */}
        <section className="bg-white border border-line rounded-xl p-6 space-y-4">
          <h2 className="text-base font-bold text-ink">២. រូបិយប័ណ្ណ និងការដឹកជញ្ជូន</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="set-currency" className="block text-sm font-medium text-ink">
                រូបិយប័ណ្ណបង្ហាញគោល
              </label>
              <select
                id="set-currency"
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyMode)}
                className="w-full px-3.5 py-2 text-sm bg-page border border-line rounded-lg"
              >
                <option value="KHR">រៀលខ្មែរ (KHR ៛)</option>
                <option value="USD">ដុល្លារអាមេរិក (USD $)</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="set-rate" className="block text-sm font-medium text-ink">
                អត្រាប្តូរប្រាក់ (១ USD ស្មើប៉ុន្មានរៀល)
              </label>
              <input
                id="set-rate"
                type="number"
                min="1000"
                step="50"
                value={exchangeRate}
                onChange={(e) => setExchangeRate(e.target.value)}
                className="w-full px-3.5 py-2 text-sm font-mono bg-page border border-line rounded-lg"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="set-del-fee" className="block text-sm font-medium text-ink">
                ថ្លៃដឹកជញ្ជូនធម្មតា (រៀល)
              </label>
              <input
                id="set-del-fee"
                type="number"
                min="0"
                step="500"
                value={deliveryFeeKhr}
                onChange={(e) => setDeliveryFeeKhr(e.target.value)}
                className="w-full px-3.5 py-2 text-sm font-mono bg-page border border-line rounded-lg"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="set-free-del" className="block text-sm font-medium text-ink">
                កម្រិតដឹកជញ្ជូនឥតគិតថ្លៃ (រៀល)
              </label>
              <input
                id="set-free-del"
                type="number"
                min="0"
                step="1000"
                value={freeDeliveryThresholdKhr}
                onChange={(e) => setFreeDeliveryThresholdKhr(e.target.value)}
                className="w-full px-3.5 py-2 text-sm font-mono bg-page border border-line rounded-lg"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="set-low-stock" className="block text-sm font-medium text-ink">
                កម្រិតជូនដំណឹងស្តុកទាបលំនាំដើម
              </label>
              <input
                id="set-low-stock"
                type="number"
                min="1"
                value={defaultLowStockThreshold}
                onChange={(e) => setDefaultLowStockThreshold(e.target.value)}
                className="w-full px-3.5 py-2 text-sm font-mono bg-page border border-line rounded-lg"
              />
            </div>
          </div>
        </section>

        {/* Telegram low-stock alerts */}
        {canUseTelegram && (
          <section className="bg-white border border-line rounded-xl p-6 space-y-4">
            <div className="space-y-1">
              <h2 className="text-base font-bold text-ink">៣. ការជូនដំណឹងស្តុកតាម Telegram</h2>
              <p className="text-xs text-muted">
                ប្រព័ន្ធផ្ញើសារទៅ Telegram ដោយស្វ័យប្រវត្តិ ពេលស្តុកធ្លាក់ដល់កម្រិតជូនដំណឹង និងពេលអស់ស្តុក។
                របាយការណ៍ចំណូលលក់ និងចំណាយ ផ្ញើដោយស្វ័យប្រវត្តិរៀងរាល់ថ្ងៃ ម៉ោង ៥ ល្ងាច។
                Bot token ត្រូវកំណត់នៅលើម៉ាស៊ីនមេ (TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID)។
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={telegramBusy !== null}
                onClick={() => runTelegram('test')}
                className="px-4 py-2.5 text-xs font-semibold text-ink-2 bg-white border border-line hover:border-ink rounded-lg transition-colors disabled:opacity-60"
              >
                {telegramBusy === 'test' ? 'កំពុងផ្ញើ...' : '📨 ផ្ញើសារសាកល្បង'}
              </button>
              <button
                type="button"
                disabled={telegramBusy !== null}
                onClick={() => runTelegram('summary')}
                className="px-4 py-2.5 text-xs font-semibold text-ink-2 bg-white border border-line hover:border-ink rounded-lg transition-colors disabled:opacity-60"
              >
                {telegramBusy === 'summary' ? 'កំពុងផ្ញើ...' : '📋 សង្ខេបប្រចាំថ្ងៃ'}
              </button>
              <button
                type="button"
                disabled={telegramBusy !== null}
                onClick={() => runTelegram('report')}
                className="px-4 py-2.5 text-xs font-semibold text-ink-2 bg-white border border-line hover:border-ink rounded-lg transition-colors disabled:opacity-60"
              >
                {telegramBusy === 'report' ? 'កំពុងផ្ញើ...' : '📊 ផ្ញើរបាយការណ៍ឥឡូវ'}
              </button>
            </div>
          </section>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4">
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-ink bg-brand hover:bg-brand-hover rounded-lg transition-colors"
          >
            <Save className="w-4 h-4" aria-hidden="true" />
            <span>រក្សាទុកការកំណត់</span>
          </button>

          {isAdmin && (confirmReset ? (
            <div className="flex flex-wrap items-center gap-2" role="alert">
              <span className="text-xs text-[#991B1B]">
                លុបការបញ្ជាទិញ ផលិតផល អតិថិជន និងចំណាយទាំងអស់ ហើយដាក់ទិន្នន័យគំរូវិញ? មិនអាចត្រឡប់វិញបានទេ។
              </span>
              <button
                type="button"
                onClick={async () => { await resetDemoData(); setConfirmReset(false); }}
                className="px-3 py-2 text-xs font-semibold text-white bg-[#B91C1C] hover:bg-[#991B1B] rounded-lg"
              >
                បាទ/ចាស លុប និងស្តារ
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-3 py-2 text-xs font-medium text-ink-2 bg-white border border-line rounded-lg"
              >
                បោះបង់
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium text-ink-2 bg-white border border-line hover:border-ink rounded-lg transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>ស្តារទិន្នន័យគំរូដើមឡើងវិញ</span>
            </button>
          ))}
        </div>
      </form>
    </AdminLayout>
  );
}
