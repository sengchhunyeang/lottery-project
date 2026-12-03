import { useState } from 'react';
import { ArrowLeft, Minus, Plus, ShoppingBag } from 'lucide-react';
import { Link, useRouter } from '../../lib/router';
import { useStore } from '../../context/StoreContext';
import { PublicLayout } from '../../components/PublicLayout';
import { ProductCard } from '../../components/ProductCard';
import { ImageWithFallback } from '../../components/ImageWithFallback';
import {
  formatDualMoney,
  formatMoney,
  getStockHealth,
  getStockHealthLabel,
} from '../../utils/commerce';

export function ProductDetailPage({ productId }: { productId: string }) {
  const { navigate } = useRouter();
  const { products, categories, settings, addToCart } = useStore();
  const product = products.find((p) => p.id === productId);

  const [selectedSpice, setSelectedSpice] = useState<string>(
    product?.spiceOptions[0] ?? 'ធម្មតា'
  );
  const [quantity, setQuantity] = useState(1);

  if (!product) {
    return (
      <PublicLayout>
        <section className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
          <h1 className="text-2xl font-bold text-[#1C1917]">រកមិនឃើញផលិតផលនេះទេ</h1>
          <p className="text-sm text-[#57534E]">
            ផលិតផលដែលលោកអ្នកស្វែងរកអាចត្រូវបានលុប ឬប្តូរទីតាំង។
          </p>
          <Link
            to="/products"
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#B4401E] rounded-lg"
          >
            ត្រឡប់ទៅបញ្ជីចាបហួយ
          </Link>
        </section>
      </PublicLayout>
    );
  }

  const categoryMap = new Map(categories.map((c) => [c.id, c.name]));
  const categoryName = categoryMap.get(product.categoryId) ?? 'ទូទៅ';
  const stockHealth = getStockHealth(product);
  const { primary, secondary } = formatDualMoney(
    product.priceKhr,
    settings.currency,
    settings.exchangeRate
  );

  const related = products
    .filter((p) => p.active && p.id !== product.id)
    .slice(0, 3);

  const stockColor =
    stockHealth === 'out_of_stock'
      ? 'text-[#B91C1C]'
      : stockHealth === 'low_stock'
      ? 'text-[#B45309]'
      : 'text-[#15803D]';

  const handleAdd = (goToCart: boolean) => {
    addToCart(product.id, quantity, selectedSpice);
    if (goToCart) navigate('/cart');
  };

  return (
    <PublicLayout>
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
        <div className="mb-6">
          <Link
            to="/products"
            className="inline-flex items-center gap-1.5 text-sm text-[#57534E] hover:text-[#1C1917]"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>ត្រឡប់ទៅបញ្ជីចាបហួយ</span>
          </Link>
        </div>

        {/* Contiguous 2-column Purchase Module */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          <div className="lg:col-span-7 space-y-4">
            <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-[#F3F1EC] border border-[#E6E2D8]">
              <ImageWithFallback
                src={product.imageUrl}
                alt={product.name}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="grid grid-cols-3 gap-4 pt-2 text-xs text-[#57534E]">
              <div className="p-4 bg-white border border-[#E6E2D8] rounded-xl">
                <p className="font-semibold text-[#1C1917]">ឯកតា</p>
                <p className="mt-1">{product.unit}</p>
              </div>
              <div className="p-4 bg-white border border-[#E6E2D8] rounded-xl">
                <p className="font-semibold text-[#1C1917]">លេខកូដ SKU</p>
                <p className="mt-1 font-mono">{product.sku}</p>
              </div>
              <div className="p-4 bg-white border border-[#E6E2D8] rounded-xl">
                <p className="font-semibold text-[#1C1917]">ដឹកជញ្ជូនឥតគិតថ្លៃ</p>
                <p className="mt-1 font-mono tabular-nums">
                  ចាប់ពី {formatMoney(settings.freeDeliveryThresholdKhr, settings.currency, settings.exchangeRate)}
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white border border-[#E6E2D8] rounded-2xl p-6 sm:p-8 space-y-6 lg:sticky lg:top-24">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs text-[#78716C]">
                <span>{categoryName}</span>
                <span aria-hidden="true">·</span>
                <span className={`font-medium ${stockColor}`}>
                  {getStockHealthLabel(stockHealth)} ({product.stock} នៅសល់)
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-[#1C1917] leading-snug">
                {product.name}
              </h1>
            </div>

            <div className="flex items-baseline gap-3 pb-4 border-b border-[#F0ECE2]">
              <span className="text-2xl font-bold font-mono tabular-nums text-[#1C1917]">
                {primary}
              </span>
              <span className="text-sm font-mono tabular-nums text-[#78716C]">
                ({secondary})
              </span>
            </div>

            <p className="text-sm text-[#57534E] leading-relaxed">{product.description}</p>

            {/* Spice / Prep selector */}
            {product.spiceOptions.length > 0 && (
              <div className="space-y-2.5">
                <p className="text-xs font-semibold text-[#1C1917]">ជ្រើសរើសរសជាតិ / កម្រិតហិរ</p>
                <div className="flex flex-wrap gap-2">
                  {product.spiceOptions.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setSelectedSpice(opt)}
                      className={`px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                        selectedSpice === opt
                          ? 'bg-[#1C1917] text-white border-[#1C1917]'
                          : 'bg-[#FAF9F6] text-[#57534E] border-[#E6E2D8] hover:border-[#1C1917]'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Quantity stepper */}
            <div className="space-y-2.5">
              <p className="text-xs font-semibold text-[#1C1917]">ចំនួន</p>
              <div className="flex items-center gap-4">
                <div className="inline-flex items-center border border-[#E6E2D8] rounded-lg bg-[#FAF9F6]">
                  <button
                    type="button"
                    aria-label="បន្ថយចំនួន"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="p-2.5 text-[#1C1917] hover:bg-[#EFECE5] rounded-l-lg"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-12 text-center font-mono tabular-nums text-sm font-semibold">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    aria-label="បង្កើនចំនួន"
                    disabled={quantity >= product.stock}
                    onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                    className="p-2.5 text-[#1C1917] hover:bg-[#EFECE5] rounded-r-lg disabled:opacity-40"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <span className="text-sm font-mono tabular-nums text-[#57534E]">
                  សរុប៖{' '}
                  <strong className="text-[#1C1917]">
                    {formatMoney(product.priceKhr * quantity, settings.currency, settings.exchangeRate)}
                  </strong>
                </span>
              </div>
            </div>

            {/* Primary Actions */}
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                type="button"
                disabled={stockHealth === 'out_of_stock'}
                onClick={() => handleAdd(false)}
                className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#B4401E] hover:bg-[#963315] rounded-lg transition-colors disabled:bg-[#E6E2D8] disabled:text-[#78716C] disabled:cursor-not-allowed whitespace-nowrap"
              >
                <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                <span>{stockHealth === 'out_of_stock' ? 'អស់ស្តុកបណ្ដោះអាសន្ន' : 'បញ្ចូលក្នុងរទេះ'}</span>
              </button>
              {stockHealth !== 'out_of_stock' && (
                <button
                  type="button"
                  onClick={() => handleAdd(true)}
                  className="px-5 py-3 text-sm font-semibold text-[#1C1917] bg-[#F3F1EC] hover:bg-[#E6E2D8] rounded-lg transition-colors whitespace-nowrap"
                >
                  ទិញឥឡូវនេះ
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Related Products */}
        <div className="mt-16 pt-12 border-t border-[#E6E2D8]">
          <h2 className="text-xl font-bold text-[#1C1917] mb-6">មុខម្ហូបផ្សេងទៀតដែលគួរសាក</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {related.map((item) => (
              <ProductCard
                key={item.id}
                product={item}
                categoryName={categoryMap.get(item.categoryId) ?? 'ទូទៅ'}
              />
            ))}
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
