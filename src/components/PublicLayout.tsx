import React, { useState } from 'react';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { Link, useRouter } from '../lib/router';
import { useStore } from '../context/StoreContext';
import { calculateCartTotals } from '../utils/commerce';

export function PublicLayout({ children }: { children: React.ReactNode }) {
  const { pathname } = useRouter();
  const { cart, products, settings, toasts, dismissToast } = useStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const { itemCount } = calculateCartTotals(cart, products, settings);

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
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-[#1C1917]">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-[#FAF9F6]/95 backdrop-blur border-b border-[#E6E2D8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <Link
            to="/"
            className="text-lg font-bold tracking-tight text-[#1C1917] hover:text-[#B4401E] transition-colors whitespace-nowrap shrink-0"
          >
            {settings.shopName}
          </Link>

          {/* Zone 2: 5 clean single-line text navigation links */}
          <nav
            aria-label="ម៉ឺនុយសាធារណៈ"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#57534E]"
          >
            {navItems.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                  isActive(item.to)
                    ? 'text-[#1C1917] border-[#B4401E]'
                    : 'border-transparent hover:text-[#1C1917] hover:border-[#D6D0C4]'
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
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#B4401E] hover:bg-[#963315] rounded-lg transition-colors whitespace-nowrap shrink-0"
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
              className="md:hidden p-2 text-[#1C1917] hover:bg-[#EFECE5] rounded-lg transition-colors"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile navigation drawer */}
        {mobileMenuOpen && (
          <nav
            aria-label="ម៉ឺនុយទូរស័ព្ទ"
            className="md:hidden border-t border-[#E6E2D8] bg-[#FAF9F6] px-4 py-3 space-y-1"
          >
            <Link
              to="/"
              onClick={() => setMobileMenuOpen(false)}
              className={`block px-3 py-2.5 rounded-lg text-sm font-medium ${
                pathname === '/' ? 'bg-[#EFECE5] text-[#1C1917]' : 'text-[#57534E]'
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
                  isActive(item.to) ? 'bg-[#EFECE5] text-[#1C1917]' : 'text-[#57534E]'
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-[#E6E2D8] bg-[#F3F1EC] mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
            <div className="md:col-span-2 space-y-3">
              <p className="text-lg font-bold text-[#1C1917]">{settings.shopName}</p>
              <p className="text-sm text-[#57534E] max-w-md leading-relaxed">
                {settings.tagline}។ រៀបចំថ្មីៗរៀងរាល់ថ្ងៃ ជាមួយគ្រឿងទេសខ្មែរធម្មជាតិ និងការដឹកជញ្ជូនក្ដៅៗទាន់ចិត្តនៅភ្នំពេញ។
              </p>
              <p className="text-xs text-[#78716C] pt-1">
                {settings.address} · {settings.phone} · {settings.openingHours}
              </p>
            </div>

            <div className="space-y-3">
              <h2 className="text-sm font-semibold text-[#1C1917]">អតិថិជន</h2>
              <ul className="space-y-2 text-sm text-[#57534E]">
                <li><Link to="/" className="hover:text-[#1C1917]">ទំព័រដើម</Link></li>
                <li><Link to="/products" className="hover:text-[#1C1917]">បញ្ជីចាបហួយ</Link></li>
                <li><Link to="/cart" className="hover:text-[#1C1917]">រទេះទិញ</Link></li>
                <li><Link to="/track-order" className="hover:text-[#1C1917]">តាមដានការបញ្ជាទិញ</Link></li>
                <li><Link to="/about" className="hover:text-[#1C1917]">អំពីហាង</Link></li>
                <li><Link to="/contact" className="hover:text-[#1C1917]">ទំនាក់ទំនង / ទីតាំង</Link></li>
              </ul>
            </div>

            <div className="space-y-3">
              <h2 className="text-sm font-semibold text-[#1C1917]">គ្រប់គ្រង និងប្រព័ន្ធ</h2>
              <ul className="space-y-2 text-sm text-[#57534E]">
                <li><Link to="/admin/login" className="hover:text-[#1C1917]">ចូលប្រើអ្នកលក់ (Admin Login)</Link></li>
                <li><Link to="/admin" className="hover:text-[#1C1917]">ផ្ទាំងគ្រប់គ្រង (Dashboard)</Link></li>
                <li><Link to="/admin/orders" className="hover:text-[#1C1917]">បញ្ជីការបញ្ជាទិញ</Link></li>
                <li><Link to="/page-not-found-preview" className="hover:text-[#1C1917]">ទំព័រ 404 (ទំព័រមិនមាន)</Link></li>
                <li><Link to="/error" className="hover:text-[#1C1917]">ទំព័រមានបញ្ហា (Error Page)</Link></li>
              </ul>
            </div>
          </div>

          <div className="mt-10 pt-6 border-t border-[#E6E2D8] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-[#78716C]">
            <span>© 2026 {settings.shopName}. ប្រព័ន្ធគ្រប់គ្រងការលក់ចាបហួយ។</span>
            <span>រូបិយប័ណ្ណ៖ {settings.currency} · ដឹកជញ្ជូនក្នុងក្រុងភ្នំពេញ</span>
          </div>
        </div>
      </footer>

      {/* Toast notifications */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm"
        >
          {toasts.map((t) => (
            <div
              key={t.id}
              className={`flex items-center justify-between gap-3 px-4 py-3 rounded-lg border text-sm shadow-sm ${
                t.tone === 'error'
                  ? 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
                  : t.tone === 'info'
                  ? 'bg-white border-[#E6E2D8] text-[#1C1917]'
                  : 'bg-[#1C1917] border-[#1C1917] text-white'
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
