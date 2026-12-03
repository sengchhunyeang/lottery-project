import { ArrowRight } from 'lucide-react';
import { Link } from '../../lib/router';
import { useStore } from '../../context/StoreContext';
import { ASSET_IMAGES } from '../../data/seed';
import { PublicLayout } from '../../components/PublicLayout';
import { ImageWithFallback } from '../../components/ImageWithFallback';

export function AboutPage() {
  const { settings } = useStore();

  return (
    <PublicLayout>
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 space-y-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center space-y-5">
            <p className="text-xs font-medium text-brand-deep">អំពីហាង {settings.shopName}</p>
            <h1 className="text-3xl sm:text-4xl font-bold text-ink leading-snug">
              រក្សារសជាតិចាបអាំង និងចាបចៀនខ្មែរដើម ដោយភាពស្អាតបាត និងគុណភាពខ្ពស់
            </h1>
            <p className="text-base text-ink-2 leading-relaxed">
              {settings.shopName} ចាប់ផ្ដើមពីចង្ក្រានអាំងធ្យូងគ្រួសារនៅរាជធានីភ្នំពេញ ដោយប្រកាន់ខ្ជាប់នូវគ្រឿងប្រឡាក់ធម្មជាតិខ្មែរដូចជា គល់ស្លឹកគ្រៃ ខ្ទឹមស ទឹកឃ្មុំព្រៃ និងម្រេចខ្ចីកំពត។
            </p>
            <p className="text-sm text-ink-2 leading-relaxed">
              យើងជឿជាក់ថាអាហារតាមដងផ្លូវដ៏ឆ្ងាញ់របស់ខ្មែរ អាចផ្តល់ជូនជាមួយស្តង់ដារអនាម័យខ្ពស់ ប្រព័ន្ធគ្រប់គ្រងស្តុកច្បាស់លាស់ និងសេវាដឹកជញ្ជូនទាន់ពេលវេលា។
            </p>
            <div className="pt-2">
              <Link
                to="/products"
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-ink bg-brand hover:bg-brand-hover rounded-lg transition-colors"
              >
                <span>មើលបញ្ជីចាបហួយ</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-full min-h-[300px] rounded-2xl overflow-hidden border border-line bg-soft">
              <ImageWithFallback
                src={ASSET_IMAGES.combo}
                alt="ឈុតចាបអាំង និងចាបចៀនជួបជុំគ្រួសារ"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>

        <div className="border-t border-line pt-12 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="space-y-2">
            <p className="text-xs font-mono text-brand-deep">01.</p>
            <h2 className="text-lg font-bold text-ink">ជ្រើសរើសវត្ថុធាតុដើមប្រចាំថ្ងៃ</h2>
            <p className="text-sm text-ink-2 leading-relaxed">
              ទទួលទិញចាបស្រស់ពីកសិដ្ឋានក្នុងស្រុករៀងរាល់ព្រឹក មិនស្តុកទុកយូរថ្ងៃ និងត្រួតពិនិត្យភាពស្រស់មុនពេលប្រឡាក់។
            </p>
          </div>
          <div className="space-y-2">
            <p className="text-xs font-mono text-brand-deep">02.</p>
            <h2 className="text-lg font-bold text-ink">អាំងធ្យូងក្ដៅ និងប្រេងថ្មី</h2>
            <p className="text-sm text-ink-2 leading-relaxed">
              ប្រើប្រាស់ធ្យូងកោងកាងសម្រាប់ក្លិនឈ្ងុយធម្មជាតិ និងផ្លាស់ប្តូរប្រេងចៀនថ្មីរៀងរាល់ថ្ងៃ ដើម្បីសុខភាពអតិថិជន។
            </p>
          </div>
          <div className="space-y-2">
            <p className="text-xs font-mono text-brand-deep">03.</p>
            <h2 className="text-lg font-bold text-ink">ទឹកជ្រលក់រូបមន្តប្រចាំហាង</h2>
            <p className="text-sm text-ink-2 leading-relaxed">
              បុកថ្មីៗទាំងទឹកត្រីកោះកុង ទឹកអម្ពិលទុំ និងអំបិលម្រេចកំពត ផ្គូផ្គងយ៉ាងស៊ីចង្វាក់ជាមួយគ្រប់មុខម្ហូប។
            </p>
          </div>
        </div>

        <div className="bg-white border border-line rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-ink">ម៉ោងបើកបម្រើសេវាកម្ម</h2>
            <p className="text-sm text-ink-2">{settings.openingHours}</p>
            <p className="text-xs text-muted">{settings.address}</p>
          </div>
          <Link
            to="/contact"
            className="inline-flex items-center justify-center px-5 py-2.5 text-sm font-semibold text-ink bg-hover hover:bg-line rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            ទំនាក់ទំនងហាង
          </Link>
        </div>
      </section>
    </PublicLayout>
  );
}
