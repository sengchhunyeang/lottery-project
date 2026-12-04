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

  const [pickedSpice, setSelectedSpice] = useState<string>('');
  // Products arrive from the server after the first render, so fall back to
  // the product's first option until the shopper picks one.
  const selectedSpice =
    product && product.spiceOptions.includes(pickedSpice)
      ? pickedSpice
      : product?.spiceOptions[0] ?? 'ធម្មតា';
  const [quantity, setQuantity] = useState(1);

  if (!product) {
    return (
      <PublicLayout>
        <section className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
          <h1 className="text-2xl font-bold text-ink">រកមិនឃើញផលិតផលនេះទេ</h1>
          <p className="text-sm text-ink-2">
            ផលិតផលដែលលោកអ្នកស្វែងរកអាចត្រូវបានលុប ឬប្តូរទីតាំង។
          </p>
          <Link
            to="/products"
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-ink bg-brand rounded-lg"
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
            className="inline-flex items-center gap-1.5 text-sm text-ink-2 hover:text-ink"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>ត្រឡប់ទៅបញ្ជីចាបហួយ</span>
          </Link>
        </div>

        {/* Contiguous 2-column Purchase Module */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          <div className="lg:col-span-7 space-y-4">
            <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-hover border border-line">
              <ImageWithFallback
                src={product.imageUrl}
                alt={product.name}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="grid grid-cols-3 gap-4 pt-2 text-xs text-ink-2">
              <div className="p-4 bg-white border border-line rounded-xl">
                <p className="font-semibold text-ink">ឯកតា</p>
                <p className="mt-1">{product.unit}</p>
              </div>
              <div className="p-4 bg-white border border-line rounded-xl">
                <p className="font-semibold text-ink">លេខកូដ SKU</p>
                <p className="mt-1 font-mono">{product.sku}</p>
              </div>
              <div className="p-4 bg-white border border-line rounded-xl">
                <p className="font-semibold text-ink">ដឹកជញ្ជូនឥតគិតថ្លៃ</p>
                <p className="mt-1 font-mono tabular-nums">
                  ចាប់ពី {formatMoney(settings.freeDeliveryThresholdKhr, settings.currency, settings.exchangeRate)}
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white border border-line rounded-2xl p-6 sm:p-8 space-y-6 lg:sticky lg:top-24">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs text-muted">
                <span>{categoryName}</span>
                <span aria-hidden="true">·</span>
                <span className={`font-medium ${stockColor}`}>
                  {getStockHealthLabel(stockHealth)} ({product.stock} នៅសល់)
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-ink leading-snug">
                {product.name}
              </h1>
            </div>

            <div className="flex items-baseline gap-3 pb-4 border-b border-tag">
              <span className="text-2xl font-bold font-mono tabular-nums text-ink">
                {primary}
              </span>
              <span className="text-sm font-mono tabular-nums text-muted">
                ({secondary})
              </span>
            </div>

            <p className="text-sm text-ink-2 leading-relaxed">{product.description}</p>

            {/* Spice / Prep selector */}
            {product.spiceOptions.length > 0 && (
              <div className="space-y-2.5">
                <p className="text-xs font-semibold text-ink">ជ្រើសរើសរសជាតិ / កម្រិតហិរ</p>
                <div className="flex flex-wrap gap-2">
                  {product.spiceOptions.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setSelectedSpice(opt)}
                      className={`px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                        selectedSpice === opt
                          ? 'bg-ink text-white border-ink'
                          : 'bg-page text-ink-2 border-line hover:border-ink'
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
              <p className="text-xs font-semibold text-ink">ចំនួន</p>
              <div className="flex items-center gap-4">
                <div className="inline-flex items-center border border-line rounded-lg bg-page">
                  <button
                    type="button"
                    aria-label="បន្ថយចំនួន"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="p-2.5 text-ink hover:bg-soft rounded-l-lg"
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
                    className="p-2.5 text-ink hover:bg-soft rounded-r-lg disabled:opacity-40"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <span className="text-sm font-mono tabular-nums text-ink-2">
                  សរុប៖{' '}
                  <strong className="text-ink">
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
                className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-ink bg-brand hover:bg-brand-hover rounded-lg transition-colors disabled:bg-line disabled:text-muted disabled:cursor-not-allowed whitespace-nowrap"
              >
                <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                <span>{stockHealth === 'out_of_stock' ? 'អស់ស្តុកបណ្ដោះអាសន្ន' : 'បញ្ចូលក្នុងរទេះ'}</span>
              </button>
              {stockHealth !== 'out_of_stock' && (
                <button
                  type="button"
                  onClick={() => handleAdd(true)}
                  className="px-5 py-3 text-sm font-semibold text-ink bg-hover hover:bg-line rounded-lg transition-colors whitespace-nowrap"
                >
                  ទិញឥឡូវនេះ
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Related Products */}
        <div className="mt-16 pt-12 border-t border-line">
          <h2 className="text-xl font-bold text-ink mb-6">មុខម្ហូបផ្សេងទៀតដែលគួរសាក</h2>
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
