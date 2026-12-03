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
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#B4401E] hover:bg-[#963315] rounded-lg whitespace-nowrap"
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
            className="bg-white border border-[#E6E2D8] rounded-xl p-6 space-y-4"
          >
            <h2 className="text-base font-bold text-[#1C1917]">បន្ថែមអតិថិជនថ្មី</h2>
            {error && <p className="text-xs text-[#B91C1C]">{error}</p>}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label htmlFor="cust-name" className="block text-xs font-medium text-[#57534E] mb-1">
                  ឈ្មោះ *
                </label>
                <input
                  id="cust-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#E6E2D8] rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="cust-phone" className="block text-xs font-medium text-[#57534E] mb-1">
                  លេខទូរស័ព្ទ *
                </label>
                <input
                  id="cust-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#E6E2D8] rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="cust-addr" className="block text-xs font-medium text-[#57534E] mb-1">
                  អាសយដ្ឋាន
                </label>
                <input
                  id="cust-addr"
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#E6E2D8] rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="cust-note" className="block text-xs font-medium text-[#57534E] mb-1">
                  កំណត់ចំណាំ
                </label>
                <input
                  id="cust-note"
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#E6E2D8] rounded-lg"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold text-white bg-[#1C1917] hover:bg-[#B4401E] rounded-lg"
              >
                រក្សាទុក
              </button>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-4 py-2 text-xs font-medium text-[#57534E] bg-[#F3F1EC] rounded-lg"
              >
                បោះបង់
              </button>
            </div>
          </form>
        )}

        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-[#78716C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <label htmlFor="cust-search" className="sr-only">
            ស្វែងរកអតិថិជន
          </label>
          <input
            id="cust-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ស្វែងរកឈ្មោះ លេខទូរស័ព្ទ ឬអាសយដ្ឋាន..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#E6E2D8] rounded-lg focus:outline-none focus:border-[#B4401E]"
          />
        </div>

        <div className="bg-white border border-[#E6E2D8] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#FAF9F6] text-xs text-[#78716C] border-b border-[#E6E2D8]">
                <tr>
                  <th className="px-5 py-3 font-medium">អតិថិជន</th>
                  <th className="px-5 py-3 font-medium">អាសយដ្ឋាន</th>
                  <th className="px-5 py-3 font-medium text-right">ការបញ្ជាទិញ</th>
                  <th className="px-5 py-3 font-medium text-right">ចំណាយសរុប</th>
                  <th className="px-5 py-3 font-medium text-right">ទិញចុងក្រោយ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0ECE2]">
                {enriched.map((c) => (
                  <tr key={c.id} className="hover:bg-[#FAF9F6]/70">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-[#1C1917]">{c.name}</p>
                      <p className="text-xs font-mono text-[#78716C]">{c.phone}</p>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-[#57534E] max-w-xs">
                      {c.address || '—'}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono tabular-nums text-[#1C1917]">
                      {c.orderCount}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono tabular-nums font-semibold text-[#1C1917]">
                      {formatMoney(c.totalSpentKhr, settings.currency, settings.exchangeRate)}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono text-xs text-[#78716C]">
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
