import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorPageProps {
  message?: string;
  onRetry?: () => void;
}

export function ErrorPage({ message, onRetry }: ErrorPageProps) {
  const handleReload = () => {
    if (onRetry) {
      onRetry();
    } else {
      window.location.href = '/';
    }
  };

  return (
    <div className="min-h-screen bg-page text-ink flex items-center justify-center p-6">
      <div className="max-w-lg w-full bg-white border border-line rounded-2xl p-8 sm:p-10 text-center space-y-5">
        <AlertTriangle className="w-10 h-10 text-[#B91C1C] mx-auto" aria-hidden="true" />
        <p className="text-xs font-mono text-muted">500 · SYSTEM ERROR</p>
        <h1 className="text-2xl font-bold text-ink">ទំព័រមានបញ្ហាបច្ចេកទេស</h1>
        <p className="text-sm text-ink-2 leading-relaxed">
          {message ||
            'មានបញ្ហាមិនរំពឹងទុកកើតឡើងនៅក្នុងប្រព័ន្ធ។ សូមព្យាយាមផ្ទុកទំព័រឡើងវិញ ឬត្រឡប់ទៅទំព័រដើម។'}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={handleReload}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-ink bg-brand hover:bg-brand-hover rounded-lg transition-colors"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>ផ្ទុកឡើងវិញ</span>
          </button>
          <a
            href="/"
            className="px-5 py-2.5 text-sm font-medium text-ink bg-hover hover:bg-line rounded-lg transition-colors"
          >
            ទៅទំព័រដើម
          </a>
        </div>
      </div>
    </div>
  );
}
