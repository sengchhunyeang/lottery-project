import React, { useState } from 'react';
import { Check, Plus, Trash2 } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { AdminLayout } from '../../components/AdminLayout';
import type { UserRole } from '../../types';
import { USER_ROLE_LABELS } from '../../utils/commerce';

const PERMISSION_MATRIX: {
  module: string;
  admin: boolean;
  cashier: boolean;
  stock_manager: boolean;
  delivery: boolean;
}[] = [
  { module: 'ផ្ទាំងសង្ខេប និងរបាយការណ៍', admin: true, cashier: true, stock_manager: false, delivery: false },
  { module: 'គ្រប់គ្រងផលិតផល និងប្រភេទ', admin: true, cashier: false, stock_manager: true, delivery: false },
  { module: 'គ្រប់គ្រងស្តុក និងជូនដំណឹង', admin: true, cashier: false, stock_manager: true, delivery: false },
  { module: 'ការបញ្ជាទិញ និងប្តូរស្ថានភាព', admin: true, cashier: true, stock_manager: false, delivery: true },
  { module: 'ចំណាយ និងការកំណត់ហាង', admin: true, cashier: false, stock_manager: false, delivery: false },
  { module: 'គ្រប់គ្រងបុគ្គលិក និងសិទ្ធិ', admin: true, cashier: false, stock_manager: false, delivery: false },
];

export function AdminUsersPage() {
  const { staff, addStaff, updateStaff, deleteStaff } = useStore();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<UserRole>('cashier');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2 || !email.includes('@')) {
      setError('សូមបញ្ចូលឈ្មោះ និងអ៊ីមែលបុគ្គលិកឱ្យត្រឹមត្រូវ។');
      return;
    }
    setError('');
    addStaff({
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      role,
      active: true,
    });
    setName('');
    setEmail('');
    setPhone('');
  };

  return (
    <AdminLayout title="បុគ្គលិក និងសិទ្ធិចូលប្រើ" breadcrumb="បុគ្គលិក និងសិទ្ធិ">
      <div className="space-y-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Add Staff Form */}
          <form
            onSubmit={handleSubmit}
            noValidate
            className="lg:col-span-4 bg-white border border-line rounded-xl p-6 space-y-4"
          >
            <h2 className="text-base font-bold text-ink">បន្ថែមបុគ្គលិកថ្មី</h2>
            {error && (
              <p role="alert" className="text-xs text-[#B91C1C]">
                {error}
              </p>
            )}

            <div className="space-y-1.5">
              <label htmlFor="staff-name" className="block text-sm font-medium text-ink">
                ឈ្មោះពេញ *
              </label>
              <input
                id="staff-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="ឧ. វ៉ាន់ សុខា"
                className="w-full px-3.5 py-2 text-sm bg-page border border-line rounded-lg"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="staff-email" className="block text-sm font-medium text-ink">
                អ៊ីមែល *
              </label>
              <input
                id="staff-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@chaphouy-pp.kh"
                className="w-full px-3.5 py-2 text-sm font-mono bg-page border border-line rounded-lg"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="staff-phone" className="block text-sm font-medium text-ink">
                លេខទូរស័ព្ទ
              </label>
              <input
                id="staff-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="012 345 678"
                className="w-full px-3.5 py-2 text-sm font-mono bg-page border border-line rounded-lg"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="staff-role" className="block text-sm font-medium text-ink">
                តួនាទី និងសិទ្ធិ
              </label>
              <select
                id="staff-role"
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className="w-full px-3.5 py-2 text-sm bg-page border border-line rounded-lg"
              >
                {(Object.keys(USER_ROLE_LABELS) as UserRole[]).map((r) => (
                  <option key={r} value={r}>
                    {USER_ROLE_LABELS[r]}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-ink bg-brand hover:bg-brand-hover rounded-lg transition-colors"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>បន្ថែមបុគ្គលិក</span>
            </button>
          </form>

          {/* Staff Table */}
          <div className="lg:col-span-8 bg-white border border-line rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-line">
              <h2 className="text-base font-bold text-ink">
                បញ្ជីបុគ្គលិក ({staff.length})
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-page text-xs text-muted border-b border-line">
                  <tr>
                    <th className="px-5 py-3 font-medium">បុគ្គលិក</th>
                    <th className="px-5 py-3 font-medium">តួនាទី</th>
                    <th className="px-5 py-3 font-medium">ស្ថានភាព</th>
                    <th className="px-5 py-3 font-medium text-right">សកម្មភាព</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-tag">
                  {staff.map((member) => (
                    <tr key={member.id} className="hover:bg-page/70">
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-ink">{member.name}</p>
                        <p className="text-xs font-mono text-muted">
                          {member.email} · {member.phone}
                        </p>
                      </td>
                      <td className="px-5 py-3.5">
                        <select
                          aria-label={`ប្តូរតួនាទីរបស់ ${member.name}`}
                          value={member.role}
                          onChange={(e) =>
                            updateStaff(member.id, { role: e.target.value as UserRole })
                          }
                          className="px-2.5 py-1.5 text-xs bg-page border border-line rounded-md"
                        >
                          {(Object.keys(USER_ROLE_LABELS) as UserRole[]).map((r) => (
                            <option key={r} value={r}>
                              {USER_ROLE_LABELS[r]}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-5 py-3.5 text-xs font-medium">
                        <button
                          type="button"
                          onClick={() => updateStaff(member.id, { active: !member.active })}
                          className={member.active ? 'text-[#15803D]' : 'text-muted'}
                        >
                          {member.active ? 'សកម្ម (ចុចផ្អាក)' : 'ផ្អាក (ចុចបើក)'}
                        </button>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => deleteStaff(member.id)}
                          aria-label={`ដកបុគ្គលិក ${member.name}`}
                          className="p-1.5 text-muted hover:text-[#B91C1C]"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Permission Matrix */}
        <section className="bg-white border border-line rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-line">
            <h2 className="text-base font-bold text-ink">តារាងសិទ្ធិចូលប្រើតាមតួនាទី</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-page text-xs text-muted border-b border-line">
                <tr>
                  <th className="px-6 py-3 font-medium">មុខងារប្រព័ន្ធ</th>
                  <th className="px-4 py-3 font-medium text-center">Admin</th>
                  <th className="px-4 py-3 font-medium text-center">Cashier</th>
                  <th className="px-4 py-3 font-medium text-center">Stock</th>
                  <th className="px-4 py-3 font-medium text-center">Delivery</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-tag">
                {PERMISSION_MATRIX.map((row) => (
                  <tr key={row.module}>
                    <td className="px-6 py-3 font-medium text-ink">{row.module}</td>
                    {(['admin', 'cashier', 'stock_manager', 'delivery'] as const).map((col) => (
                      <td key={col} className="px-4 py-3 text-center">
                        {row[col] ? (
                          <Check className="w-4 h-4 text-[#15803D] mx-auto" aria-label="អនុញ្ញាត" />
                        ) : (
                          <span className="text-line-strong">—</span>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </AdminLayout>
  );
}
