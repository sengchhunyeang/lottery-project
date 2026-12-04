import React, { useState } from 'react';
import { ArrowLeft, Loader2, Lock } from 'lucide-react';
import { Link, useRouter } from '../../lib/router';
import { useStore } from '../../context/StoreContext';

// Demo accounts from the seed data. Their shared password is set when the
// database is seeded (SEED_STAFF_PASSWORD), so it is not in the code.
const DEMO_ACCOUNTS = [
  { label: 'Admin', email: 'admin@chaphouy-pp.kh' },
  { label: 'អ្នកគិតលុយ', email: 'cashier@chaphouy-pp.kh' },
  { label: 'អ្នកគ្រប់គ្រងស្តុក', email: 'stock@chaphouy-pp.kh' },
  { label: 'អ្នកដឹកជញ្ជូន', email: 'delivery@chaphouy-pp.kh' },
];

export function AdminLoginPage() {
  const { navigate, pathname } = useRouter();
  const { loginAdmin, settings } = useStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError('សូមបញ្ចូលអ៊ីមែល និងពាក្យសម្ងាត់។');
      return;
    }
    setError('');
    setBusy(true);
    const ok = await loginAdmin(email.trim(), password);
    setBusy(false);
    if (!ok) {
      setError('អ៊ីមែល ឬពាក្យសម្ងាត់មិនត្រឹមត្រូវ។');
      return;
    }
    setPassword('');
    // Stay on the admin page they asked for; the login screen goes to the dashboard.
    if (pathname === '/admin/login' || !pathname.startsWith('/admin')) navigate('/admin');
  };

  const pickDemo = (demoEmail: string) => {
    setEmail(demoEmail);
    setError('');
    document.getElementById('admin-password')?.focus();
  };

  return (
    <div className="min-h-screen bg-page text-ink flex flex-col justify-between p-6">
      <div className="max-w-md w-full mx-auto pt-4">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm text-ink-2 hover:text-ink"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>ត្រឡប់ទៅហាងសាធារណៈ</span>
        </Link>
      </div>

      <main className="max-w-md w-full mx-auto my-8 bg-white border border-line rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-brand-deep">{settings.shopName}</p>
          <h1 className="text-2xl font-bold text-ink">ចូលប្រើប្រាស់ប្រព័ន្ធអ្នកលក់</h1>
          <p className="text-sm text-ink-2">
            គ្រប់គ្រងផលិតផល ស្តុក ការបញ្ជាទិញ ចំណាយ និងរបាយការណ៍លក់ប្រចាំថ្ងៃ។
          </p>
        </div>

        {error && (
          <p role="alert" className="p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B]">
            {error}
          </p>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="admin-email" className="block text-sm font-medium text-ink">
              អ៊ីមែលបុគ្គលិក
            </label>
            <input
              id="admin-email"
              type="email"
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-page border border-line rounded-lg focus:outline-none focus:bg-white focus:border-brand"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="admin-password" className="block text-sm font-medium text-ink">
              ពាក្យសម្ងាត់
            </label>
            <input
              id="admin-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-page border border-line rounded-lg focus:outline-none focus:bg-white focus:border-brand"
            />
          </div>

          <button
            type="submit"
            disabled={busy}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-ink bg-brand hover:bg-brand-hover rounded-lg transition-colors disabled:opacity-60 disabled:cursor-wait"
          >
            {busy ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> : <Lock className="w-4 h-4" aria-hidden="true" />}
            <span>{busy ? 'កំពុងពិនិត្យ...' : 'ចូលប្រព័ន្ធអ្នកលក់'}</span>
          </button>
        </form>

        <div className="pt-4 border-t border-line space-y-2.5">
          <p className="text-xs text-muted">គណនីសាកល្បង (ជ្រើសអ៊ីមែល រួចវាយពាក្យសម្ងាត់)៖</p>
          <div className="grid grid-cols-2 gap-2">
            {DEMO_ACCOUNTS.map((a) => (
              <button
                key={a.email}
                type="button"
                onClick={() => pickDemo(a.email)}
                className="px-3 py-2 text-xs font-medium text-ink bg-hover hover:bg-line rounded-lg transition-colors"
              >
                {a.label}
              </button>
            ))}
          </div>
        </div>
      </main>

      <footer className="text-center text-xs text-muted pb-2">
        ប្រព័ន្ធគ្រប់គ្រងការលក់ចាបហួយ · {settings.shopName}
      </footer>
    </div>
  );
}
