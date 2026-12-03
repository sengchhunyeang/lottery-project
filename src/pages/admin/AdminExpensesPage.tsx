import React, { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { AdminLayout } from '../../components/AdminLayout';
import type { ExpenseCategory } from '../../types';
import { EXPENSE_CATEGORY_LABELS, formatMoney } from '../../utils/commerce';

export function AdminExpensesPage() {
  const { expenses, settings, addExpense, deleteExpense } = useStore();
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('raw_materials');
  const [amountKhr, setAmountKhr] = useState('');
  const [date, setDate] = useState('2026-12-02');
  const [note, setNote] = useState('');
  const [filterCat, setFilterCat] = useState<'all' | ExpenseCategory>('all');
  const [error, setError] = useState('');

  const filtered = useMemo(
    () => (filterCat === 'all' ? expenses : expenses.filter((e) => e.category === filterCat)),
    [expenses, filterCat]
  );

  const totalFilteredKhr = filtered.reduce((sum, e) => sum + e.amountKhr, 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number(amountKhr);
    if (title.trim().length < 2 || !Number.isFinite(parsed) || parsed <= 0) {
      setError('សូមបញ្ចូលឈ្មោះចំណាយ និងចំនួនទឹកប្រាក់ឱ្យត្រឹមត្រូវ។');
      return;
    }
    setError('');
    addExpense({
      title: title.trim(),
      category,
      amountKhr: parsed,
      date,
      note: note.trim(),
    });
    setTitle('');
    setAmountKhr('');
    setNote('');
  };

  return (
    <AdminLayout title="គ្រប់គ្រងចំណាយ" breadcrumb="ចំណាយ">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Add Expense Form */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="lg:col-span-4 bg-white border border-[#E6E2D8] rounded-xl p-6 space-y-4"
        >
          <h2 className="text-base font-bold text-[#1C1917]">កត់ត្រាចំណាយថ្មី</h2>
          {error && (
            <p role="alert" className="text-xs text-[#B91C1C]">
              {error}
            </p>
          )}

          <div className="space-y-1.5">
            <label htmlFor="exp-title" className="block text-sm font-medium text-[#1C1917]">
              ចំណងជើងចំណាយ *
            </label>
            <input
              id="exp-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="ឧ. ទិញធ្យូងអាំង ២ ការ៉ុង"
              className="w-full px-3.5 py-2 text-sm bg-[#FAF9F6] border border-[#E6E2D8] rounded-lg focus:outline-none focus:bg-white focus:border-[#B4401E]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="exp-cat" className="block text-sm font-medium text-[#1C1917]">
              ប្រភេទចំណាយ
            </label>
            <select
              id="exp-cat"
              value={category}
              onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
              className="w-full px-3.5 py-2 text-sm bg-[#FAF9F6] border border-[#E6E2D8] rounded-lg"
            >
              {(Object.keys(EXPENSE_CATEGORY_LABELS) as ExpenseCategory[]).map((cat) => (
                <option key={cat} value={cat}>
                  {EXPENSE_CATEGORY_LABELS[cat]}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="exp-amount" className="block text-sm font-medium text-[#1C1917]">
                ទឹកប្រាក់ (៛) *
              </label>
              <input
                id="exp-amount"
                type="number"
                min="0"
                step="500"
                value={amountKhr}
                onChange={(e) => setAmountKhr(e.target.value)}
                placeholder="40000"
                className="w-full px-3 py-2 text-sm font-mono bg-[#FAF9F6] border border-[#E6E2D8] rounded-lg"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="exp-date" className="block text-sm font-medium text-[#1C1917]">
                កាលបរិច្ឆេទ
              </label>
              <input
                id="exp-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-[#FAF9F6] border border-[#E6E2D8] rounded-lg"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="exp-note" className="block text-sm font-medium text-[#1C1917]">
              កំណត់ចំណាំ
            </label>
            <input
              id="exp-note"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="ព័ត៌មានបន្ថែម..."
              className="w-full px-3.5 py-2 text-sm bg-[#FAF9F6] border border-[#E6E2D8] rounded-lg"
            />
          </div>

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-white bg-[#B4401E] hover:bg-[#963315] rounded-lg transition-colors"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>កត់ត្រាចំណាយ</span>
          </button>
        </form>

        {/* Expense Table */}
        <div className="lg:col-span-8 space-y-4">
          <div className="bg-white border border-[#E6E2D8] rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs text-[#78716C]">សរុបចំណាយតាមតម្រង</p>
              <p className="text-2xl font-bold font-mono tabular-nums text-[#1C1917]">
                {formatMoney(totalFilteredKhr, settings.currency, settings.exchangeRate)}
              </p>
            </div>
            <div>
              <label htmlFor="exp-filter" className="sr-only">
                តម្រងប្រភេទចំណាយ
              </label>
              <select
                id="exp-filter"
                value={filterCat}
                onChange={(e) => setFilterCat(e.target.value as 'all' | ExpenseCategory)}
                className="px-3.5 py-2 text-sm bg-[#FAF9F6] border border-[#E6E2D8] rounded-lg"
              >
                <option value="all">គ្រប់ប្រភេទចំណាយ ({expenses.length})</option>
                {(Object.keys(EXPENSE_CATEGORY_LABELS) as ExpenseCategory[]).map((cat) => (
                  <option key={cat} value={cat}>
                    {EXPENSE_CATEGORY_LABELS[cat]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="bg-white border border-[#E6E2D8] rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#FAF9F6] text-xs text-[#78716C] border-b border-[#E6E2D8]">
                  <tr>
                    <th className="px-5 py-3 font-medium">កាលបរិច្ឆេទ</th>
                    <th className="px-5 py-3 font-medium">ចំណាយ</th>
                    <th className="px-5 py-3 font-medium">ប្រភេទ</th>
                    <th className="px-5 py-3 font-medium text-right">ទឹកប្រាក់</th>
                    <th className="px-5 py-3 font-medium text-right">លុប</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0ECE2]">
                  {filtered.map((exp) => (
                    <tr key={exp.id} className="hover:bg-[#FAF9F6]/70">
                      <td className="px-5 py-3.5 font-mono text-xs text-[#78716C] whitespace-nowrap">
                        {exp.date}
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-[#1C1917]">{exp.title}</p>
                        {exp.note && <p className="text-xs text-[#78716C]">{exp.note}</p>}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-[#57534E]">
                        {EXPENSE_CATEGORY_LABELS[exp.category]}
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono tabular-nums font-semibold text-[#1C1917]">
                        {formatMoney(exp.amountKhr, settings.currency, settings.exchangeRate)}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => deleteExpense(exp.id)}
                          aria-label={`លុបចំណាយ ${exp.title}`}
                          className="p-1.5 text-[#78716C] hover:text-[#B91C1C]"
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
      </div>
    </AdminLayout>
  );
}
