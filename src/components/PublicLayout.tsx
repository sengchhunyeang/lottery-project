import React, { useState } from 'react';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { Link, useRouter } from '../lib/router';
import { PwaInstallBar } from './PwaInstallBar';
import { useStore } from '../context/StoreContext';
import { calculateCartTotals, formatMoney } from '../utils/commerce';
import { type MainButtonConfig, useTelegramMainButton } from '../lib/useTelegramMainButton';

interface PublicLayoutProps {
  children: React.ReactNode;
  // Telegram's bottom button for this page. Leave out for the default
  // ("view cart" when the cart has items); null hides it.
  mainButton?: MainButtonConfig | null;
}

export function PublicLayout({ children, mainButton }: PublicLayoutProps) {
  const { pathname, navigate } = useRouter();
  const { cart, products, settings, toasts, dismissToast } = useStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const { itemCount, totalKhr } = calculateCartTotals(cart, products, settings);

  const viewCart: MainButtonConfig | null =
    itemCount > 0
      ? {
          text: `🛒 មើលរទេះ (${itemCount}) · ${formatMoney(totalKhr, settings.currency, settings.exchangeRate)}`,
          onClick: () => navigate('/cart'),
        }
      : null;
  useTelegramMainButton(mainButton === undefined ? viewCart : mainButton);

  const navItems = [
    { to: '/products', label: 'បញ្ជីចាបហួយ' },
    { to: '/track-order', label: 'តាមដាន' },
    { to: '/about', label: 'អំពីហាង' },
    { to: '/contact', label: 'ទំនាក់ទំនង' },
    { to: '/admin', label: 'អ្នកលក់' },
  ];

  const isActive = (to: string) => {
    if (to === '/products') return pathname.startsWith('/products');
    if (to === '/admin') return pathname.startsWith('/admin');
    return pathname === to;
  };

  return (
    <div className="min-h-screen flex flex-col bg-page text-ink">
      {/* PWA: "Install App" bar (phone) / QR code (computer), above the header */}
      <PwaInstallBar />

      {/* Strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-page/95 backdrop-blur border-b border-line">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <Link
            to="/"
            className="text-lg font-bold tracking-tight text-ink hover:text-brand-deep transition-colors whitespace-nowrap shrink-0"
          >
            {settings.shopName}
          </Link>

          {/* Zone 2: 5 clean single-line text navigation links */}
          <nav
            aria-label="ម៉ឺនុយសាធារណៈ"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-ink-2"
          >
            {navItems.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                  isActive(item.to)
                    ? 'text-ink border-brand'
                    : 'border-transparent hover:text-ink hover:border-line-strong'
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center gap-3 shrink-0">
            <Link
              to="/cart"
              aria-label={`រទេះទិញ (${itemCount} មុខ)`}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-ink bg-brand hover:bg-brand-hover rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <ShoppingBag className="w-4 h-4" aria-hidden="true" />
              <span>រទេះទិញ</span>
              <span className="font-mono tabular-nums text-xs opacity-95">({itemCount})</span>
            </Link>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'បិទម៉ឺនុយ' : 'បើកម៉ឺនុយ'}
              aria-expanded={mobileMenuOpen}
              className="md:hidden p-2 text-ink hover:bg-soft rounded-lg transition-colors"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile navigation drawer */}
        {mobileMenuOpen && (
          <nav
            aria-label="ម៉ឺនុយទូរស័ព្ទ"
            className="md:hidden border-t border-line bg-page px-4 py-3 space-y-1"
          >
            <Link
              to="/"
              onClick={() => setMobileMenuOpen(false)}
              className={`block px-3 py-2.5 rounded-lg text-sm font-medium ${
                pathname === '/' ? 'bg-soft text-ink' : 'text-ink-2'
              }`}
            >
              ទំព័រដើម
            </Link>
            {navItems.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileMenuOpen(false)}
                className={`block px-3 py-2.5 rounded-lg text-sm font-medium ${
                  isActive(item.to) ? 'bg-soft text-ink' : 'text-ink-2'
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        )}
      </header>

      <main className="flex-1">{children}</main>

      {/* Hidden inside Telegram: staff/test links do not belong in the Mini App */}
      <footer className="tg-hide border-t border-line bg-hover mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
            <div className="md:col-span-2 space-y-3">
              <p className="text-lg font-bold text-ink">{settings.shopName}</p>
              <p className="text-sm text-ink-2 max-w-md leading-relaxed">
                {settings.tagline}។ រៀបចំថ្មីៗរៀងរាល់ថ្ងៃ ជាមួយគ្រឿងទេសខ្មែរធម្មជាតិ និងការដឹកជញ្ជូនក្ដៅៗទាន់ចិត្តនៅភ្នំពេញ។
              </p>
              <p className="text-xs text-muted pt-1">
                {settings.address} · {settings.phone} · {settings.openingHours}
              </p>
            </div>

            <div className="space-y-3">
              <h2 className="text-sm font-semibold text-ink">អតិថិជន</h2>
              <ul className="space-y-2 text-sm text-ink-2">
                <li><Link to="/" className="hover:text-ink">ទំព័រដើម</Link></li>
                <li><Link to="/products" className="hover:text-ink">បញ្ជីចាបហួយ</Link></li>
                <li><Link to="/cart" className="hover:text-ink">រទេះទិញ</Link></li>
                <li><Link to="/track-order" className="hover:text-ink">តាមដានការបញ្ជាទិញ</Link></li>
                <li><Link to="/about" className="hover:text-ink">អំពីហាង</Link></li>
                <li><Link to="/contact" className="hover:text-ink">ទំនាក់ទំនង / ទីតាំង</Link></li>
              </ul>
            </div>

            <div className="space-y-3">
              <h2 className="text-sm font-semibold text-ink">គ្រប់គ្រង និងប្រព័ន្ធ</h2>
              <ul className="space-y-2 text-sm text-ink-2">
                <li><Link to="/admin/login" className="hover:text-ink">ចូលប្រើអ្នកលក់ (Admin Login)</Link></li>
                <li><Link to="/admin" className="hover:text-ink">ផ្ទាំងគ្រប់គ្រង (Dashboard)</Link></li>
                <li><Link to="/admin/orders" className="hover:text-ink">បញ្ជីការបញ្ជាទិញ</Link></li>
                <li><Link to="/page-not-found-preview" className="hover:text-ink">ទំព័រ 404 (ទំព័រមិនមាន)</Link></li>
                <li><Link to="/error" className="hover:text-ink">ទំព័រមានបញ្ហា (Error Page)</Link></li>
              </ul>
            </div>
          </div>

          <div className="mt-10 pt-6 border-t border-line flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-muted">
            <span>© 2026 {settings.shopName}. ប្រព័ន្ធគ្រប់គ្រងការលក់ចាបហួយ។</span>
            <span>រូបិយប័ណ្ណ៖ {settings.currency} · ដឹកជញ្ជូនក្នុងក្រុងភ្នំពេញ</span>
          </div>
        </div>
      </footer>

      {/* Toast notifications */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed bottom-[calc(1rem+env(safe-area-inset-bottom))] left-4 right-4 sm:left-auto sm:bottom-[calc(1.25rem+env(safe-area-inset-bottom))] sm:right-5 z-50 flex flex-col items-end gap-2 sm:max-w-sm"
        >
          {toasts.map((t) => (
            <div
              key={t.id}
              className={`flex items-center justify-between gap-3 px-4 py-3 rounded-lg border text-sm shadow-sm ${
                t.tone === 'error'
                  ? 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
                  : t.tone === 'info'
                  ? 'bg-white border-line text-ink'
                  : 'bg-ink border-ink text-white'
              }`}
            >
              <span>{t.message}</span>
              <button
                type="button"
                onClick={() => dismissToast(t.id)}
                aria-label="បិទសារ"
                className="opacity-70 hover:opacity-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
