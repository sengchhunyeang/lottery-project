import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { Link, useRouter } from '../../lib/router';
import { useStore } from '../../context/StoreContext';
import { PublicLayout } from '../../components/PublicLayout';
import { ImageWithFallback } from '../../components/ImageWithFallback';
import { calculateCartTotals, formatMoney } from '../../utils/commerce';

export function CartPage() {
  const { navigate } = useRouter();
  const { cart, products, settings, updateCartQuantity, removeFromCart, clearCart } = useStore();
  const productMap = new Map(products.map((p) => [p.id, p]));
  const totals = calculateCartTotals(cart, products, settings);

  const detailedItems = cart
    .map((item) => {
      const product = productMap.get(item.productId);
      if (!product) return null;
      return { ...item, product };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  // Telegram: the bottom MainButton takes the place of the "continue" button below.
  const mainButton =
    detailedItems.length > 0
      ? {
          text: `បន្តទៅបង់ប្រាក់ · ${formatMoney(totals.totalKhr, settings.currency, settings.exchangeRate)}`,
          onClick: () => navigate('/checkout'),
        }
      : null;

  return (
    <PublicLayout mainButton={mainButton}>
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
        <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-line">
          <div>
            <p className="text-xs font-medium text-muted">ពិនិត្យការបញ្ជាទិញ</p>
            <h1 className="text-3xl font-bold text-ink mt-1">រទេះទិញ ({totals.itemCount})</h1>
          </div>
          {detailedItems.length > 0 && (
            <button
              type="button"
              onClick={clearCart}
              className="text-xs font-medium text-muted hover:text-[#B91C1C]"
            >
              សម្អាតរទេះទិញ
            </button>
          )}
        </div>

        {detailedItems.length === 0 ? (
          <div className="mt-10 bg-white border border-line rounded-2xl p-12 text-center space-y-4">
            <ShoppingBag className="w-10 h-10 text-faint mx-auto" aria-hidden="true" />
            <h2 className="text-lg font-semibold text-ink">រទេះទិញរបស់លោកអ្នកមិនទាន់មានផលិតផលទេ</h2>
            <p className="text-sm text-ink-2 max-w-md mx-auto">
              ជ្រើសរើសចាបអាំង ចាបចៀន ឬឈុតជួបជុំដែលលោកអ្នកចូលចិត្ត ដើម្បីចាប់ផ្ដើមបញ្ជាទិញ។
            </p>
            <Link
              to="/products"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-ink bg-brand hover:bg-brand-hover rounded-lg transition-colors"
            >
              <span>ទៅមើលបញ្ជីចាបហួយ</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Cart Items List */}
            <div className="lg:col-span-8 bg-white border border-line rounded-2xl divide-y divide-tag">
              {detailedItems.map(({ product, quantity, spiceOption }) => (
                <div
                  key={`${product.id}-${spiceOption}`}
                  className="p-5 flex flex-col sm:flex-row sm:items-center gap-4"
                >
                  <Link
                    to={`/products/${product.id}`}
                    className="w-24 h-20 rounded-lg overflow-hidden bg-hover shrink-0 border border-line"
                  >
                    <ImageWithFallback
                      src={product.imageUrl}
                      alt={product.name}
                      className="w-full h-full object-cover"
                    />
                  </Link>

                  <div className="flex-1 min-w-0 space-y-1">
                    <Link
                      to={`/products/${product.id}`}
                      className="text-base font-semibold text-ink hover:text-brand-deep block truncate"
                    >
                      {product.name}
                    </Link>
                    <p className="text-xs text-muted">
                      រសជាតិ៖ {spiceOption} · តម្លៃឯកតា{' '}
                      <span className="font-mono tabular-nums">
                        {formatMoney(product.priceKhr, settings.currency, settings.exchangeRate)}
                      </span>
                    </p>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4">
                    <div className="inline-flex items-center border border-line rounded-lg bg-page">
                      <button
                        type="button"
                        aria-label={`បន្ថយចំនួន ${product.name}`}
                        onClick={() => updateCartQuantity(product.id, spiceOption, quantity - 1)}
                        className="p-2 text-ink hover:bg-soft rounded-l-lg"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-9 text-center font-mono tabular-nums text-sm font-semibold">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        aria-label={`បង្កើនចំនួន ${product.name}`}
                        disabled={quantity >= product.stock}
                        onClick={() => updateCartQuantity(product.id, spiceOption, quantity + 1)}
                        className="p-2 text-ink hover:bg-soft rounded-r-lg disabled:opacity-40"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <p className="w-24 text-right font-mono tabular-nums text-sm font-bold text-ink">
                      {formatMoney(product.priceKhr * quantity, settings.currency, settings.exchangeRate)}
                    </p>

                    <button
                      type="button"
                      aria-label={`លុប ${product.name} ចេញពីរទេះ`}
                      onClick={() => removeFromCart(product.id, spiceOption)}
                      className="p-2 text-muted hover:text-[#B91C1C] transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Order Summary */}
            <aside className="lg:col-span-4 bg-white border border-line rounded-2xl p-6 space-y-5 lg:sticky lg:top-24">
              <h2 className="text-lg font-bold text-ink">សង្ខេបការទូទាត់</h2>

              {totals.qualifiesForFreeDelivery ? (
                <p className="text-xs text-[#15803D] bg-[#F0FDF4] border border-[#BBF7D0] rounded-lg px-3.5 py-2.5">
                  ការបញ្ជាទិញនេះទទួលបានការដឹកជញ្ជូនឥតគិតថ្លៃ។
                </p>
              ) : (
                <p className="text-xs text-ink-2 bg-page border border-line rounded-lg px-3.5 py-2.5">
                  បន្ថែម{' '}
                  <strong className="font-mono tabular-nums text-ink">
                    {formatMoney(totals.freeDeliveryRemainingKhr, settings.currency, settings.exchangeRate)}
                  </strong>{' '}
                  ទៀតដើម្បីទទួលបានការដឹកជញ្ជូនឥតគិតថ្លៃ។
                </p>
              )}

              <dl className="space-y-3 text-sm border-t border-tag pt-4">
                <div className="flex items-center justify-between">
                  <dt className="text-ink-2">សរុបរង ({totals.itemCount} មុខ)</dt>
                  <dd className="font-mono tabular-nums font-medium text-ink">
                    {formatMoney(totals.subtotalKhr, settings.currency, settings.exchangeRate)}
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-ink-2">ថ្លៃដឹកជញ្ជូន</dt>
                  <dd className="font-mono tabular-nums font-medium text-ink">
                    {totals.deliveryFeeKhr === 0
                      ? 'ឥតគិតថ្លៃ'
                      : formatMoney(totals.deliveryFeeKhr, settings.currency, settings.exchangeRate)}
                  </dd>
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-line text-base font-bold">
                  <dt className="text-ink">សរុបត្រូវបង់</dt>
                  <dd className="font-mono tabular-nums text-brand-deep">
                    {formatMoney(totals.totalKhr, settings.currency, settings.exchangeRate)}
                  </dd>
                </div>
              </dl>

              <Link
                to="/checkout"
                className="tg-hide w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-ink bg-brand hover:bg-brand-hover rounded-lg transition-colors"
              >
                <span>បន្តទៅបង់ប្រាក់ / បញ្ជាក់</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </aside>
          </div>
        )}
      </section>
    </PublicLayout>
  );
}
