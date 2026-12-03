import React, { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { AdminLayout } from '../../components/AdminLayout';

export function AdminCategoriesPage() {
  const { categories, products, addCategory, updateCategory, deleteCategory } = useStore();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      setError('សូមបញ្ចូលឈ្មោះប្រភេទផលិតផល (ឧ. ចាបអាំង, ចាបចៀន)។');
      return;
    }
    setError('');
    const slug = name
      .trim()
      .toLowerCase()
      .replace(/\s+/g, '-')
      .slice(0, 32);

    if (editingId) {
      updateCategory(editingId, {
        name: name.trim(),
        description: description.trim(),
      });
      setEditingId(null);
    } else {
      addCategory({
        name: name.trim(),
        slug: slug || `cat-${Date.now()}`,
        description: description.trim(),
      });
    }
    setName('');
    setDescription('');
  };

  const startEdit = (cat: { id: string; name: string; description: string }) => {
    setEditingId(cat.id);
    setName(cat.name);
    setDescription(cat.description);
    setError('');
  };

  return (
    <AdminLayout title="ប្រភេទផលិតផល" breadcrumb="ប្រភេទ">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleSubmit}
          noValidate
          className="lg:col-span-4 bg-white border border-[#E6E2D8] rounded-xl p-6 space-y-4"
        >
          <h2 className="text-base font-bold text-[#1C1917]">
            {editingId ? 'កែប្រែប្រភេទផលិតផល' : 'បន្ថែមប្រភេទថ្មី'}
          </h2>

          {error && (
            <p role="alert" className="text-xs text-[#B91C1C]">
              {error}
            </p>
          )}

          <div className="space-y-1.5">
            <label htmlFor="cat-name" className="block text-sm font-medium text-[#1C1917]">
              ឈ្មោះប្រភេទ *
            </label>
            <input
              id="cat-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="ឧ. ចាបអាំង, ចាបចៀន"
              className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#E6E2D8] rounded-lg focus:outline-none focus:bg-white focus:border-[#B4401E]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="cat-desc" className="block text-sm font-medium text-[#1C1917]">
              ការពិពណ៌នាខ្លី
            </label>
            <textarea
              id="cat-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="រៀបរាប់អំពីប្រភេទចាបហួយនេះ..."
              className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#E6E2D8] rounded-lg focus:outline-none focus:bg-white focus:border-[#B4401E]"
            />
          </div>

          <div className="flex items-center gap-2 pt-1">
            <button
              type="submit"
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-white bg-[#B4401E] hover:bg-[#963315] rounded-lg transition-colors"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>{editingId ? 'រក្សាទុក' : 'បន្ថែមប្រភេទ'}</span>
            </button>
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setName('');
                  setDescription('');
                }}
                className="px-4 py-2.5 text-sm font-medium text-[#57534E] bg-[#F3F1EC] rounded-lg"
              >
                បោះបង់
              </button>
            )}
          </div>
        </form>

        <div className="lg:col-span-8 bg-white border border-[#E6E2D8] rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#E6E2D8]">
            <h2 className="text-base font-bold text-[#1C1917]">
              បញ្ជីប្រភេទទាំងអស់ ({categories.length})
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#FAF9F6] text-xs text-[#78716C] border-b border-[#E6E2D8]">
                <tr>
                  <th className="px-6 py-3 font-medium">ឈ្មោះប្រភេទ</th>
                  <th className="px-6 py-3 font-medium">ការពិពណ៌នា</th>
                  <th className="px-6 py-3 font-medium text-right">ផលិតផល</th>
                  <th className="px-6 py-3 font-medium text-right">សកម្មភាព</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0ECE2]">
                {categories.map((cat) => {
                  const count = products.filter((p) => p.categoryId === cat.id).length;
                  return (
                    <tr key={cat.id} className="hover:bg-[#FAF9F6]/70">
                      <td className="px-6 py-3.5 font-semibold text-[#1C1917] whitespace-nowrap">
                        {cat.name}
                      </td>
                      <td className="px-6 py-3.5 text-xs text-[#57534E] max-w-xs">
                        {cat.description || '—'}
                      </td>
                      <td className="px-6 py-3.5 text-right font-mono tabular-nums text-[#1C1917]">
                        {count}
                      </td>
                      <td className="px-6 py-3.5 text-right whitespace-nowrap">
                        <span className="inline-flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => startEdit(cat)}
                            aria-label={`កែប្រែ ${cat.name}`}
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#1C1917] hover:text-[#B4401E]"
                          >
                            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>កែប្រែ</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteCategory(cat.id)}
                            aria-label={`លុប ${cat.name}`}
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#78716C] hover:text-[#B91C1C]"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>លុប</span>
                          </button>
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
