// "មាន version ថ្មី - ចុច Refresh" banner, shown on top of every page when a
// new version of the app is downloaded and waiting (see src/lib/pwa.ts).
// The Install App button lives in PwaInstallBar (top of the shop pages).
import {RefreshCw} from 'lucide-react';
import {applyUpdate, usePwa} from '../lib/pwa';

export function PwaPrompts() {
  const {updateReady} = usePwa();
  if (!updateReady) return null;

  return (
    <div
      role="status"
      className="fixed z-[60] left-1/2 -translate-x-1/2 top-[calc(0.75rem+env(safe-area-inset-top))] w-[calc(100%-2rem)] max-w-md flex items-center justify-between gap-3 rounded-xl bg-ink text-white pl-4 pr-2 py-2 shadow-lg"
    >
      <span className="text-sm">មាន version ថ្មី - ចុច Refresh</span>
      <button
        type="button"
        onClick={applyUpdate}
        className="min-h-12 shrink-0 inline-flex items-center gap-2 rounded-lg bg-brand hover:bg-brand-hover text-ink font-bold px-4"
      >
        <RefreshCw className="w-4 h-4" aria-hidden />
        Refresh
      </button>
    </div>
  );
}
