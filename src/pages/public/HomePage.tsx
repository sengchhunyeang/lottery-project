import { ArrowRight } from 'lucide-react';
import { Link } from '../../lib/router';
import { useStore } from '../../context/StoreContext';
import { ASSET_IMAGES } from '../../data/seed';
import { PublicLayout } from '../../components/PublicLayout';
import { ProductCard } from '../../components/ProductCard';
import { ImageWithFallback } from '../../components/ImageWithFallback';
import { formatMoney } from '../../utils/commerce';
import { telegramFirstName } from '../../lib/telegramWebApp';

export function HomePage() {
  const { products, categories, settings } = useStore();
  const categoryMap = new Map(categories.map((c) => [c.id, c.name]));
  const firstName = telegramFirstName(); // '' outside Telegram

  const featuredProducts = products
    .filter((p) => p.active && p.featured)
    .slice(0, 6);

  return (
    <PublicLayout>
      {/* Section 1: Editorial Split Hero */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-16 lg:pt-16 lg:pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-5 flex flex-col justify-center space-y-6">
            {firstName && (
              <p className="text-base font-semibold text-ink">សួស្តី {firstName} 👋</p>
            )}
            <p className="text-xs font-medium text-brand-deep">
              ភ្នំពេញ · អាំងធ្យូងក្ដៅថ្មីៗរៀងរាល់ថ្ងៃ
            </p>
            <h1 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-bold tracking-tight text-ink leading-[1.25]">
              ចាបអាំងធ្យូងក្ដៅ និងចាបចៀនស្រួយ រូបមន្តគ្រឿងខ្មែរដើម
            </h1>
            <p className="text-base text-ink-2 leading-relaxed max-w-xl">
              ជ្រើសរើសវត្ថុធាតុដើមស្រស់ប្រចាំថ្ងៃ ប្រឡាក់គល់ស្លឹកគ្រៃ ទឹកឃ្មុំ និងម្រេចខ្ចីកំពត។ បញ្ជាទិញតាមអនឡាញ ដឹកជូនក្ដៅៗដល់មាត់ទ្វារក្នុងរាជធានីភ្នំពេញ។
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                to="/products"
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-ink bg-brand hover:bg-brand-hover rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <span>មើលបញ្ជីចាបហួយ</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
              <Link
                to="/track-order"
                className="inline-flex items-center px-5 py-3 text-sm font-medium text-ink hover:text-brand-deep transition-colors whitespace-nowrap shrink-0"
              >
                តាមដានការបញ្ជាទិញ
              </Link>
            </div>

            <div className="pt-6 border-t border-line grid grid-cols-3 gap-4">
              <div>
                <p className="text-lg font-bold tabular-nums text-ink">30 នាទី</p>
                <p className="text-xs text-muted mt-0.5">ដឹកជូនក្ដៅៗក្នុងក្រុង</p>
              </div>
              <div>
                <p className="text-lg font-bold tabular-nums text-ink">
                  {formatMoney(settings.freeDeliveryThresholdKhr, settings.currency, settings.exchangeRate)}
                </p>
                <p className="text-xs text-muted mt-0.5">ដឹកជញ្ជូនឥតគិតថ្លៃ</p>
              </div>
              <div>
                <p className="text-lg font-bold tabular-nums text-ink">100%</p>
                <p className="text-xs text-muted mt-0.5">គ្រឿងទេសធម្មជាតិ</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="h-full min-h-[280px] sm:min-h-[380px] rounded-2xl overflow-hidden bg-soft border border-line">
              <ImageWithFallback
                src={ASSET_IMAGES.hero}
                alt="ចាបអាំងធ្យូងក្ដៅប្រឡាក់គ្រឿងខ្មែរ និងម្រេចខ្ចីកំពត"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Featured Products */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 border-t border-line">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-muted">មុខម្ហូបពេញនិយម</p>
            <h2 className="text-2xl sm:text-3xl font-bold text-ink">
              បញ្ជីចាបហួយលក់ដាច់ប្រចាំថ្ងៃ
            </h2>
          </div>
          <Link
            to="/products"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-deep hover:text-brand-deep whitespace-nowrap shrink-0"
          >
            <span>មើលទាំងអស់ ({products.filter((p) => p.active).length})</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
          {featuredProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              categoryName={categoryMap.get(product.categoryId) ?? 'ទូទៅ'}
            />
          ))}
        </div>
      </section>

      {/* Section 3: Craftsmanship & Shop Story */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 border-t border-line">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5 space-y-4">
            <p className="text-xs font-medium text-muted">គុណភាព និងអនាម័យ</p>
            <h2 className="text-2xl sm:text-3xl font-bold text-ink leading-snug">
              រៀបចំដោយយកចិត្តទុកដាក់ ចាប់ពីកសិដ្ឋានដល់តុអាហារ
            </h2>
            <p className="text-sm text-ink-2 leading-relaxed">
              រាល់ការបញ្ជាទិញទាំងអស់ត្រូវបានអាំង ឬចៀនថ្មីៗភ្លាមៗ មិនប្រើប្រាស់ប្រេងចាស់ និងវេចខ្ចប់ក្នុងប្រអប់ការពារកម្ដៅ ដើម្បីរក្សារសជាតិស្រួយឈ្ងុយដល់ដៃអតិថិជន។
            </p>
            <Link
              to="/about"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-ink hover:text-brand-deep pt-1"
            >
              <span>ស្វែងយល់បន្ថែមអំពីហាង</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-8">
            <div className="space-y-2 border-t border-line pt-4">
              <p className="text-xs font-mono text-brand-deep">01.</p>
              <h3 className="text-base font-semibold text-ink">វត្ថុធាតុដើមស្រស់</h3>
              <p className="text-sm text-ink-2 leading-relaxed">
                ទទួលទិញពីកសិដ្ឋានដៃគូប្រចាំថ្ងៃ លាងសម្អាតត្រឹមត្រូវតាមស្តង់ដារអនាម័យ។
              </p>
            </div>
            <div className="space-y-2 border-t border-line pt-4">
              <p className="text-xs font-mono text-brand-deep">02.</p>
              <h3 className="text-base font-semibold text-ink">គ្រឿងប្រឡាក់ដើម</h3>
              <p className="text-sm text-ink-2 leading-relaxed">
                ផ្សំពីគល់ស្លឹកគ្រៃ ខ្ទឹមស ទឹកឃ្មុំព្រៃ និងម្រេចខ្ចីកំពត គ្មានសារធាតុរក្សាទុក។
              </p>
            </div>
            <div className="space-y-2 border-t border-line pt-4">
              <p className="text-xs font-mono text-brand-deep">03.</p>
              <h3 className="text-base font-semibold text-ink">ដឹកជញ្ជូនរហ័ស</h3>
              <p className="text-sm text-ink-2 leading-relaxed">
                តាមដានស្ថានភាពការបញ្ជាទិញបានភ្លាមៗ និងបង់ប្រាក់ងាយស្រួលតាម COD ឬ KHQR។
              </p>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
