import { ArrowLeft } from 'lucide-react';
import { Link } from '../../lib/router';
import { PublicLayout } from '../../components/PublicLayout';

export function NotFoundPage() {
  return (
    <PublicLayout>
      <section className="max-w-2xl mx-auto px-4 py-24 text-center space-y-5">
        <p className="text-sm font-mono font-semibold text-[#B4401E]">404</p>
        <h1 className="text-3xl sm:text-4xl font-bold text-[#1C1917]">
          ទំព័រដែលលោកអ្នកស្វែងរកមិនមានទេ
        </h1>
        <p className="text-sm text-[#57534E] max-w-md mx-auto leading-relaxed">
          តំណភ្ជាប់នេះអាចខុសអាសយដ្ឋាន ឬទំព័រត្រូវបានផ្លាស់ប្តូរ។ សូមត្រឡប់ទៅទំព័រដើម ឬមើលបញ្ជីចាបហួយរបស់យើង។
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#B4401E] hover:bg-[#963315] rounded-lg transition-colors"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>ត្រឡប់ទៅទំព័រដើម</span>
          </Link>
          <Link
            to="/products"
            className="px-5 py-2.5 text-sm font-medium text-[#1C1917] bg-[#F3F1EC] hover:bg-[#E6E2D8] rounded-lg transition-colors"
          >
            បញ្ជីចាបហួយ
          </Link>
        </div>
      </section>
    </PublicLayout>
  );
}
