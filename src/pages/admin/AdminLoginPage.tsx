import React, { useState } from 'react';
import { ArrowLeft, Lock } from 'lucide-react';
import { Link, useRouter } from '../../lib/router';
import { useStore } from '../../context/StoreContext';
import type { UserRole } from '../../types';
import { USER_ROLE_LABELS } from '../../utils/commerce';

export function AdminLoginPage() {
  const { navigate } = useRouter();
  const { loginAdmin, settings } = useStore();
  const [email, setEmail] = useState('admin@chaphouy-pp.kh');
  const [password, setPassword] = useState('••••••••');
  const [selectedRole, setSelectedRole] = useState<UserRole>('admin');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setError('សូមបញ្ចូលអ៊ីមែល និងពាក្យសម្ងាត់។');
      return;
    }
    setError('');
    loginAdmin(email, selectedRole);
    navigate('/admin');
  };

  const handleQuickDemo = (role: UserRole, demoEmail: string) => {
    loginAdmin(demoEmail, role);
    navigate('/admin');
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#1C1917] flex flex-col justify-between p-6">
      <div className="max-w-md w-full mx-auto pt-4">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm text-[#57534E] hover:text-[#1C1917]"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>ត្រឡប់ទៅហាងសាធារណៈ</span>
        </Link>
      </div>

      <main className="max-w-md w-full mx-auto my-8 bg-white border border-[#E6E2D8] rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-[#B4401E]">{settings.shopName}</p>
          <h1 className="text-2xl font-bold text-[#1C1917]">ចូលប្រើប្រាស់ប្រព័ន្ធអ្នកលក់</h1>
          <p className="text-sm text-[#57534E]">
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
            <label htmlFor="admin-email" className="block text-sm font-medium text-[#1C1917]">
              អ៊ីមែលបុគ្គលិក
            </label>
            <input
              id="admin-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#E6E2D8] rounded-lg focus:outline-none focus:bg-white focus:border-[#B4401E]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="admin-password" className="block text-sm font-medium text-[#1C1917]">
              ពាក្យសម្ងាត់
            </label>
            <input
              id="admin-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#E6E2D8] rounded-lg focus:outline-none focus:bg-white focus:border-[#B4401E]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="admin-role" className="block text-sm font-medium text-[#1C1917]">
              សិទ្ធិចូលប្រើ (Mockup Preview)
            </label>
            <select
              id="admin-role"
              value={selectedRole}
              onChange={(e) => setSelectedRole(e.target.value as UserRole)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#E6E2D8] rounded-lg focus:outline-none focus:bg-white focus:border-[#B4401E]"
            >
              {(Object.keys(USER_ROLE_LABELS) as UserRole[]).map((role) => (
                <option key={role} value={role}>
                  {USER_ROLE_LABELS[role]}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#B4401E] hover:bg-[#963315] rounded-lg transition-colors"
          >
            <Lock className="w-4 h-4" aria-hidden="true" />
            <span>ចូលប្រព័ន្ធអ្នកលក់</span>
          </button>
        </form>

        <div className="pt-4 border-t border-[#E6E2D8] space-y-2.5">
          <p className="text-xs text-[#78716C]">ចូលសាកល្បងរហ័សតាមតួនាទី៖</p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleQuickDemo('admin', 'admin@chaphouy-pp.kh')}
              className="px-3 py-2 text-xs font-medium text-[#1C1917] bg-[#F3F1EC] hover:bg-[#E6E2D8] rounded-lg transition-colors"
            >
              ចូលជា Admin
            </button>
            <button
              type="button"
              onClick={() => handleQuickDemo('cashier', 'cashier@chaphouy-pp.kh')}
              className="px-3 py-2 text-xs font-medium text-[#1C1917] bg-[#F3F1EC] hover:bg-[#E6E2D8] rounded-lg transition-colors"
            >
              ចូលជាអ្នកគិតលុយ
            </button>
          </div>
        </div>
      </main>

      <footer className="text-center text-xs text-[#78716C] pb-2">
        ប្រព័ន្ធគ្រប់គ្រងការលក់ចាបហួយ · {settings.shopName}
      </footer>
    </div>
  );
}
