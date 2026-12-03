import { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { Link } from '../../lib/router';
import { useStore } from '../../context/StoreContext';
import { AdminLayout } from '../../components/AdminLayout';
import { ImageWithFallback } from '../../components/ImageWithFallback';
import {
  formatMoney,
  getStockHealth,
  getStockHealthLabel,
} from '../../utils/commerce';

export function AdminProductsPage() {
  const { products, categories, settings, deleteProduct } = useStore();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c.name])),
    [categories]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== 'all' && p.categoryId !== categoryFilter) return false;
      if (q) {
        const hay = `${p.name} ${p.sku} ${categoryMap.get(p.categoryId) ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [products, categoryFilter, search, categoryMap]);

  return (
    <AdminLayout
      title="បញ្ជីផលិតផលទាំងអស់"
      breadcrumb="ផលិតផល"
      action={
        <Link
          to="/admin/products/new"
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#B4401E] hover:bg-[#963315] rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>បន្ថែមផលិតផលថ្មី</span>
        </Link>
      }
    >
      <div className="space-y-6">
        {/* Toolbar */}
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#78716C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <label htmlFor="admin-product-search" className="sr-only">
              ស្វែងរកផលិតផល
            </label>
            <input
              id="admin-product-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ស្វែងរកឈ្មោះ ឬលេខកូដ SKU..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#E6E2D8] rounded-lg focus:outline-none focus:border-[#B4401E]"
            />
          </div>

          <label htmlFor="admin-product-category" className="sr-only">
            តម្រងប្រភេទ
          </label>
          <select
            id="admin-product-category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3.5 py-2 text-sm bg-white border border-[#E6E2D8] rounded-lg focus:outline-none focus:border-[#B4401E]"
          >
            <option value="all">គ្រប់ប្រភេទ ({products.length})</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        {/* Table */}
        <div className="bg-white border border-[#E6E2D8] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#FAF9F6] text-xs text-[#78716C] border-b border-[#E6E2D8]">
                <tr>
                  <th className="px-5 py-3 font-medium">ផលិតផល</th>
                  <th className="px-5 py-3 font-medium">ប្រភេទ</th>
                  <th className="px-5 py-3 font-medium text-right">ថ្លៃដើម</th>
                  <th className="px-5 py-3 font-medium text-right">តម្លៃលក់</th>
                  <th className="px-5 py-3 font-medium text-right">ស្តុក</th>
                  <th className="px-5 py-3 font-medium">ស្ថានភាព</th>
                  <th className="px-5 py-3 font-medium text-right">សកម្មភាព</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0ECE2]">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-10 text-center text-[#78716C]">
                      មិនមានផលិតផលត្រូវនឹងការស្វែងរកទេ។
                    </td>
                  </tr>
                ) : (
                  filtered.map((p) => {
                    const health = getStockHealth(p);
                    return (
                      <tr key={p.id} className="hover:bg-[#FAF9F6]/70">
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <div className="w-11 h-9 rounded-md overflow-hidden bg-[#F3F1EC] border border-[#E6E2D8] shrink-0">
                              <ImageWithFallback
                                src={p.imageUrl}
                                alt={p.name}
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <div className="min-w-0">
                              <p className="font-medium text-[#1C1917] truncate max-w-[240px]">
                                {p.name}
                              </p>
                              <p className="text-xs font-mono text-[#78716C]">{p.sku}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-3.5 text-xs text-[#57534E]">
                          {categoryMap.get(p.categoryId) ?? '—'}
                        </td>
                        <td className="px-5 py-3.5 text-right font-mono tabular-nums text-[#57534E]">
                          {formatMoney(p.costKhr, settings.currency, settings.exchangeRate)}
                        </td>
                        <td className="px-5 py-3.5 text-right font-mono tabular-nums font-semibold text-[#1C1917]">
                          {formatMoney(p.priceKhr, settings.currency, settings.exchangeRate)}
                        </td>
                        <td className="px-5 py-3.5 text-right font-mono tabular-nums font-semibold">
                          {p.stock}
                        </td>
                        <td className="px-5 py-3.5 text-xs font-medium">
                          <span
                            className={
                              health === 'out_of_stock'
                                ? 'text-[#B91C1C]'
                                : health === 'low_stock'
                                ? 'text-[#B45309]'
                                : 'text-[#15803D]'
                            }
                          >
                            {getStockHealthLabel(health)}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-right whitespace-nowrap">
                          {confirmDeleteId === p.id ? (
                            <span className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  deleteProduct(p.id);
                                  setConfirmDeleteId(null);
                                }}
                                className="text-xs font-semibold text-[#B91C1C] hover:underline"
                              >
                                បញ្ជាក់លុប
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="text-xs text-[#78716C] hover:underline"
                              >
                                បោះបង់
                              </button>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-3">
                              <Link
                                to={`/admin/products/${p.id}/edit`}
                                aria-label={`កែប្រែ ${p.name}`}
                                className="inline-flex items-center gap-1 text-xs font-medium text-[#1C1917] hover:text-[#B4401E]"
                              >
                                <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>កែប្រែ</span>
                              </Link>
                              <button
                                type="button"
                                aria-label={`លុប ${p.name}`}
                                onClick={() => setConfirmDeleteId(p.id)}
                                className="inline-flex items-center gap-1 text-xs font-medium text-[#78716C] hover:text-[#B91C1C]"
                              >
                                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>លុប</span>
                              </button>
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
