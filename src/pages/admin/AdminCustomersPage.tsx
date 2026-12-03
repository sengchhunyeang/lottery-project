import React, { useMemo, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { AdminLayout } from '../../components/AdminLayout';
import { formatMoney } from '../../utils/commerce';

export function AdminCustomersPage() {
  const { customers, orders, settings, addCustomer } = useStore();
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  const enriched = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers
      .map((c) => {
        const custOrders = orders.filter(
          (o) =>
            o.status !== 'cancelled' &&
            (o.customerId === c.id ||
              o.customerPhone.replace(/\s+/g, '') === c.phone.replace(/\s+/g, ''))
        );
        const totalSpentKhr = custOrders.reduce((s, o) => s + o.totalKhr, 0);
        const lastOrder = custOrders[0]?.createdAt.slice(0, 10) ?? '—';
        return {
          ...c,
          orderCount: custOrders.length,
          totalSpentKhr,
          lastOrder,
        };
      })
      .filter((c) => {
        if (!q) return true;
        return `${c.name} ${c.phone} ${c.address}`.toLowerCase().includes(q);
      });
  }, [customers, orders, search]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2 || phone.trim().length < 8) {
      setError('សូមបញ្ចូលឈ្មោះ និងលេខទូរស័ព្ទអតិថិជន។');
      return;
    }
    setError('');
    addCustomer({
      name: name.trim(),
      phone: phone.trim(),
      address: address.trim(),
      note: note.trim(),
    });
    setName('');
    setPhone('');
    setAddress('');
    setNote('');
    setShowForm(false);
  };

  return (
    <AdminLayout
      title="បញ្ជីអតិថិជន"
      breadcrumb="អតិថិជន"
      action={
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-ink bg-brand hover:bg-brand-hover rounded-lg whitespace-nowrap"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>បន្ថែមអតិថិជន</span>
        </button>
      }
    >
      <div className="space-y-6">
        {showForm && (
          <form
            onSubmit={handleAdd}
            noValidate
            className="bg-white border border-line rounded-xl p-6 space-y-4"
          >
            <h2 className="text-base font-bold text-ink">បន្ថែមអតិថិជនថ្មី</h2>
            {error && <p className="text-xs text-[#B91C1C]">{error}</p>}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label htmlFor="cust-name" className="block text-xs font-medium text-ink-2 mb-1">
                  ឈ្មោះ *
                </label>
                <input
                  id="cust-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-page border border-line rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="cust-phone" className="block text-xs font-medium text-ink-2 mb-1">
                  លេខទូរស័ព្ទ *
                </label>
                <input
                  id="cust-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-page border border-line rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="cust-addr" className="block text-xs font-medium text-ink-2 mb-1">
                  អាសយដ្ឋាន
                </label>
                <input
                  id="cust-addr"
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-page border border-line rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="cust-note" className="block text-xs font-medium text-ink-2 mb-1">
                  កំណត់ចំណាំ
                </label>
                <input
                  id="cust-note"
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-page border border-line rounded-lg"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold text-white bg-ink hover:bg-brand hover:text-ink rounded-lg"
              >
                រក្សាទុក
              </button>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-4 py-2 text-xs font-medium text-ink-2 bg-hover rounded-lg"
              >
                បោះបង់
              </button>
            </div>
          </form>
        )}

        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <label htmlFor="cust-search" className="sr-only">
            ស្វែងរកអតិថិជន
          </label>
          <input
            id="cust-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ស្វែងរកឈ្មោះ លេខទូរស័ព្ទ ឬអាសយដ្ឋាន..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-line rounded-lg focus:outline-none focus:border-brand"
          />
        </div>

        <div className="bg-white border border-line rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-page text-xs text-muted border-b border-line">
                <tr>
                  <th className="px-5 py-3 font-medium">អតិថិជន</th>
                  <th className="px-5 py-3 font-medium">អាសយដ្ឋាន</th>
                  <th className="px-5 py-3 font-medium text-right">ការបញ្ជាទិញ</th>
                  <th className="px-5 py-3 font-medium text-right">ចំណាយសរុប</th>
                  <th className="px-5 py-3 font-medium text-right">ទិញចុងក្រោយ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-tag">
                {enriched.map((c) => (
                  <tr key={c.id} className="hover:bg-page/70">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-ink">{c.name}</p>
                      <p className="text-xs font-mono text-muted">{c.phone}</p>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-ink-2 max-w-xs">
                      {c.address || '—'}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono tabular-nums text-ink">
                      {c.orderCount}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono tabular-nums font-semibold text-ink">
                      {formatMoney(c.totalSpentKhr, settings.currency, settings.exchangeRate)}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono text-xs text-muted">
                      {c.lastOrder}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
