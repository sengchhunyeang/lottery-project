import React, { useState } from 'react';
import { ArrowLeft, Save, Trash2 } from 'lucide-react';
import { Link, useRouter } from '../../lib/router';
import { useStore } from '../../context/StoreContext';
import { ASSET_IMAGES } from '../../data/seed';
import { AdminLayout } from '../../components/AdminLayout';
import { ImageWithFallback } from '../../components/ImageWithFallback';
import {
  validateProductForm,
  type ProductValidationErrors,
} from '../../utils/commerce';

const IMAGE_PRESETS = [
  { label: 'ចាបអាំងធ្យូង', url: ASSET_IMAGES.grilled },
  { label: 'ចាបចៀនស្រួយ', url: ASSET_IMAGES.fried },
  { label: 'ចាបលីងអំបិលម្ទេស', url: ASSET_IMAGES.spiced },
  { label: 'ឈុតជួបជុំគ្រួសារ', url: ASSET_IMAGES.combo },
  { label: 'ទឹកជ្រលក់ និងភេសជ្ជៈ', url: ASSET_IMAGES.sauceDrinks },
  { label: 'ចាបអាំងម្រេចកំពត', url: ASSET_IMAGES.hero },
];

export function AdminProductFormPage({ productId }: { productId?: string }) {
  const { navigate } = useRouter();
  const { products, categories, settings, addProduct, updateProduct, deleteProduct } = useStore();
  const existing = productId ? products.find((p) => p.id === productId) : undefined;
  const isEdit = Boolean(productId);

  const [name, setName] = useState(existing?.name ?? '');
  const [sku, setSku] = useState(existing?.sku ?? `CH-NEW-${String(products.length + 1).padStart(2, '0')}`);
  const [categoryId, setCategoryId] = useState(existing?.categoryId ?? categories[0]?.id ?? '');
  const [priceKhr, setPriceKhr] = useState(String(existing?.priceKhr ?? 20000));
  const [costKhr, setCostKhr] = useState(String(existing?.costKhr ?? 11000));
  const [stock, setStock] = useState(String(existing?.stock ?? 20));
  const [lowStockThreshold, setLowStockThreshold] = useState(
    String(existing?.lowStockThreshold ?? settings.defaultLowStockThreshold)
  );
  const [unit, setUnit] = useState(existing?.unit ?? '១ ឈុត (២ ក្បាល)');
  const [description, setDescription] = useState(existing?.description ?? '');
  const [imageUrl, setImageUrl] = useState(existing?.imageUrl ?? ASSET_IMAGES.grilled);
  const [featured, setFeatured] = useState(existing?.featured ?? false);
  const [active, setActive] = useState(existing?.active ?? true);
  const [errors, setErrors] = useState<ProductValidationErrors>({});
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (isEdit && !existing) {
    return (
      <AdminLayout title="រកមិនឃើញផលិតផល" breadcrumb="ផលិតផល / កែប្រែ">
        <div className="bg-white border border-[#E6E2D8] rounded-xl p-10 text-center space-y-4">
          <p className="text-base font-semibold">រកមិនឃើញផលិតផលដែលត្រូវកែប្រែទេ។</p>
          <Link
            to="/admin/products"
            className="inline-flex px-4 py-2 text-sm font-medium text-white bg-[#B4401E] rounded-lg"
          >
            ត្រឡប់ទៅបញ្ជីផលិតផល
          </Link>
        </div>
      </AdminLayout>
    );
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedPrice = Number(priceKhr);
    const parsedCost = Number(costKhr);
    const parsedStock = Number(stock);
    const parsedLow = Math.max(0, Number(lowStockThreshold) || 5);

    const validation = validateProductForm({
      name,
      sku,
      categoryId,
      priceKhr: parsedPrice,
      costKhr: parsedCost,
      stock: parsedStock,
    });
    setErrors(validation);
    if (Object.keys(validation).length > 0) return;

    const payload = {
      name: name.trim(),
      sku: sku.trim().toUpperCase(),
      categoryId,
      priceKhr: parsedPrice,
      costKhr: parsedCost,
      stock: parsedStock,
      lowStockThreshold: parsedLow,
      unit: unit.trim() || '១ ឈុត',
      description: description.trim(),
      spiceOptions: existing?.spiceOptions ?? ['មិនហិរ', 'ហិរល្មម', 'ហិរខ្លាំង'],
      imageUrl,
      featured,
      active,
    };

    if (isEdit && existing) {
      updateProduct(existing.id, payload);
    } else {
      addProduct(payload);
    }
    navigate('/admin/products');
  };

  return (
    <AdminLayout
      title={isEdit ? `កែប្រែ៖ ${existing?.name}` : 'បន្ថែមផលិតផលថ្មី'}
      breadcrumb={isEdit ? 'ផលិតផល / កែប្រែ' : 'ផលិតផល / បន្ថែមថ្មី'}
      action={
        <Link
          to="/admin/products"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#57534E] bg-[#FAF9F6] border border-[#E6E2D8] hover:text-[#1C1917] rounded-lg whitespace-nowrap"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>ត្រឡប់ក្រោយ</span>
        </Link>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 bg-white border border-[#E6E2D8] rounded-xl p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2 space-y-1.5">
              <label htmlFor="prod-name" className="block text-sm font-medium text-[#1C1917]">
                ឈ្មោះផលិតផល *
              </label>
              <input
                id="prod-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="ឧ. ចាបអាំងគល់ស្លឹកគ្រៃពិសេស"
                className={`w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border rounded-lg focus:outline-none focus:bg-white ${
                  errors.name ? 'border-[#B91C1C]' : 'border-[#E6E2D8] focus:border-[#B4401E]'
                }`}
              />
              {errors.name && <p className="text-xs text-[#B91C1C]">{errors.name}</p>}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="prod-sku" className="block text-sm font-medium text-[#1C1917]">
                លេខកូដ SKU *
              </label>
              <input
                id="prod-sku"
                type="text"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                className={`w-full px-3.5 py-2.5 text-sm font-mono bg-[#FAF9F6] border rounded-lg focus:outline-none focus:bg-white ${
                  errors.sku ? 'border-[#B91C1C]' : 'border-[#E6E2D8] focus:border-[#B4401E]'
                }`}
              />
              {errors.sku && <p className="text-xs text-[#B91C1C]">{errors.sku}</p>}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="prod-category" className="block text-sm font-medium text-[#1C1917]">
                ប្រភេទផលិតផល *
              </label>
              <select
                id="prod-category"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#E6E2D8] rounded-lg focus:outline-none focus:bg-white focus:border-[#B4401E]"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
              {errors.categoryId && <p className="text-xs text-[#B91C1C]">{errors.categoryId}</p>}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="prod-price" className="block text-sm font-medium text-[#1C1917]">
                តម្លៃលក់ (រៀល) *
              </label>
              <input
                id="prod-price"
                type="number"
                min="0"
                step="500"
                value={priceKhr}
                onChange={(e) => setPriceKhr(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm font-mono bg-[#FAF9F6] border border-[#E6E2D8] rounded-lg focus:outline-none focus:bg-white focus:border-[#B4401E]"
              />
              {errors.priceKhr && <p className="text-xs text-[#B91C1C]">{errors.priceKhr}</p>}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="prod-cost" className="block text-sm font-medium text-[#1C1917]">
                ថ្លៃដើម (រៀល) *
              </label>
              <input
                id="prod-cost"
                type="number"
                min="0"
                step="500"
                value={costKhr}
                onChange={(e) => setCostKhr(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm font-mono bg-[#FAF9F6] border border-[#E6E2D8] rounded-lg focus:outline-none focus:bg-white focus:border-[#B4401E]"
              />
              {errors.costKhr && <p className="text-xs text-[#B91C1C]">{errors.costKhr}</p>}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="prod-stock" className="block text-sm font-medium text-[#1C1917]">
                ចំនួនស្តុក *
              </label>
              <input
                id="prod-stock"
                type="number"
                min="0"
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm font-mono bg-[#FAF9F6] border border-[#E6E2D8] rounded-lg focus:outline-none focus:bg-white focus:border-[#B4401E]"
              />
              {errors.stock && <p className="text-xs text-[#B91C1C]">{errors.stock}</p>}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="prod-threshold" className="block text-sm font-medium text-[#1C1917]">
                កម្រិតជូនដំណឹងស្តុកជិតអស់
              </label>
              <input
                id="prod-threshold"
                type="number"
                min="1"
                value={lowStockThreshold}
                onChange={(e) => setLowStockThreshold(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm font-mono bg-[#FAF9F6] border border-[#E6E2D8] rounded-lg focus:outline-none focus:bg-white focus:border-[#B4401E]"
              />
            </div>

            <div className="sm:col-span-2 space-y-1.5">
              <label htmlFor="prod-unit" className="block text-sm font-medium text-[#1C1917]">
                ឯកតាលក់
              </label>
              <input
                id="prod-unit"
                type="text"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="ឧ. ១ ឈុត (២ ក្បាល)"
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#E6E2D8] rounded-lg focus:outline-none focus:bg-white focus:border-[#B4401E]"
              />
            </div>

            <div className="sm:col-span-2 space-y-1.5">
              <label htmlFor="prod-desc" className="block text-sm font-medium text-[#1C1917]">
                ការពិពណ៌នាផលិតផល
              </label>
              <textarea
                id="prod-desc"
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="រៀបរាប់គ្រឿងផ្សំ រសជាតិ និងទឹកជ្រលក់ដែលជូនភ្ជាប់..."
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#E6E2D8] rounded-lg focus:outline-none focus:bg-white focus:border-[#B4401E]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 pt-2">
            <label className="inline-flex items-center gap-2 text-sm text-[#1C1917] cursor-pointer">
              <input
                type="checkbox"
                checked={featured}
                onChange={(e) => setFeatured(e.target.checked)}
                className="accent-[#B4401E]"
              />
              <span>បង្ហាញលើទំព័រដើម (Featured)</span>
            </label>
            <label className="inline-flex items-center gap-2 text-sm text-[#1C1917] cursor-pointer">
              <input
                type="checkbox"
                checked={active}
                onChange={(e) => setActive(e.target.checked)}
                className="accent-[#B4401E]"
              />
              <span>ដាក់លក់ជាសាធារណៈ</span>
            </label>
          </div>
        </div>

        {/* Right Column: Image selector & Actions */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white border border-[#E6E2D8] rounded-xl p-6 space-y-4">
            <h2 className="text-sm font-bold text-[#1C1917]">រូបភាពផលិតផល</h2>
            <div className="aspect-[4/3] rounded-lg overflow-hidden bg-[#F3F1EC] border border-[#E6E2D8]">
              <ImageWithFallback
                src={imageUrl}
                alt={name || 'រូបភាពផលិតផល'}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              {IMAGE_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setImageUrl(preset.url)}
                  className={`px-2.5 py-2 text-xs rounded-lg border text-left truncate transition-colors ${
                    imageUrl === preset.url
                      ? 'border-[#B4401E] bg-[#FAF9F6] text-[#1C1917] font-semibold'
                      : 'border-[#E6E2D8] text-[#57534E] hover:border-[#1C1917]'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white border border-[#E6E2D8] rounded-xl p-6 space-y-3">
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#B4401E] hover:bg-[#963315] rounded-lg transition-colors"
            >
              <Save className="w-4 h-4" aria-hidden="true" />
              <span>{isEdit ? 'រក្សាទុកការកែប្រែ' : 'បន្ថែមផលិតផល'}</span>
            </button>

            {isEdit && existing && (
              <div className="pt-2 border-t border-[#F0ECE2]">
                {confirmDelete ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        deleteProduct(existing.id);
                        navigate('/admin/products');
                      }}
                      className="flex-1 px-4 py-2 text-xs font-semibold text-white bg-[#B91C1C] hover:bg-[#991B1B] rounded-lg"
                    >
                      បញ្ជាក់ការលុប
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="px-4 py-2 text-xs font-medium text-[#57534E] bg-[#F3F1EC] rounded-lg"
                    >
                      បោះបង់
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-medium text-[#B91C1C] hover:bg-[#FEF2F2] rounded-lg transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>លុបផលិតផលនេះ</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </form>
    </AdminLayout>
  );
}
