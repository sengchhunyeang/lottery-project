// "Install App" bar at the very top of the shop pages (above the header).
//  - Phone, Android Chrome: the button opens the browser's install window.
//  - Phone, iPhone/iPad: the button shows Share > Add to Home Screen.
//  - Phone, other Android browsers: the button shows the menu steps.
//  - Computer: the button shows a white card with a QR code. Scanning it
//    opens the shop on the phone with ?install=1, which opens this install
//    window by itself (the user still taps "Install" once: browsers never
//    install an app without a tap).
// Hidden once installed, inside Telegram, and for 7 days after "×".
import {type ReactNode, useEffect, useState} from 'react';
import {Download, EllipsisVertical, MonitorDown, Share, Smartphone, SquarePlus, X} from 'lucide-react';
import {installOffersAllowed, isIos, isTouchDevice, promptInstall, takeInstallFlag, usePwa} from '../lib/pwa';

export const SHOP_URL = 'https://lottery-project-zeta.vercel.app/';

const DISMISS_KEY = 'pwa-install-dismissed-at';
const DISMISS_DAYS = 7;

function dismissedRecently(): boolean {
  const at = Number(localStorage.getItem(DISMISS_KEY) ?? 0);
  return Date.now() - at < DISMISS_DAYS * 24 * 60 * 60 * 1000;
}

export function PwaInstallBar() {
  const {canInstall, installed} = usePwa();
  const [hidden, setHidden] = useState(dismissedRecently);
  const [sheetOpen, setSheetOpen] = useState(false);
  const phone = isTouchDevice();

  // Arrived from the QR code: open the install window straight away.
  useEffect(() => {
    if (takeInstallFlag() && phone && !installed && installOffersAllowed()) setSheetOpen(true);
  }, []);

  if (installed || !installOffersAllowed()) return null;

  const dismiss = () => {
    localStorage.setItem(DISMISS_KEY, String(Date.now()));
    setHidden(true);
  };

  // Android Chrome with the prompt ready: install directly, no extra window.
  const onInstallClick = () => {
    if (phone && canInstall) promptInstall();
    else setSheetOpen(true);
  };

  return (
    <>
      {!hidden && (
        <div className="tg-hide bg-ink text-white">
          <div className="max-w-7xl mx-auto pl-4 pr-1 sm:px-6 lg:px-8 min-h-14 flex items-center gap-3">
            <Smartphone className="w-5 h-5 shrink-0 text-brand" aria-hidden />
            <p className="flex-1 min-w-0 text-sm leading-snug">
              <span className="font-bold">ដំឡើង App ចាបហួយ</span>
              <span className="hidden sm:inline text-white/80"> · កុម្ម៉ង់បានលឿនពីអេក្រង់ទូរស័ព្ទ</span>
            </p>
            <button
              type="button"
              onClick={onInstallClick}
              className="shrink-0 min-h-11 inline-flex items-center gap-2 rounded-lg bg-brand hover:bg-brand-hover text-ink font-bold px-4 text-sm"
            >
              <Download className="w-4 h-4" aria-hidden />
              Install App
            </button>
            <button
              type="button"
              onClick={dismiss}
              aria-label="បិទ"
              className="shrink-0 w-11 h-11 inline-flex items-center justify-center rounded-lg hover:bg-white/10"
            >
              <X className="w-5 h-5" aria-hidden />
            </button>
          </div>
        </div>
      )}

      {sheetOpen && (
        <InstallSheet
          phone={phone}
          canInstall={canInstall}
          onClose={() => setSheetOpen(false)}
        />
      )}
    </>
  );
}

function InstallSheet({phone, canInstall, onClose}: {phone: boolean; canInstall: boolean; onClose: () => void}) {
  const install = async () => {
    await promptInstall();
    onClose();
  };

  let title = 'ដំឡើង App ចាបហួយ';
  let body: ReactNode;

  if (!phone) {
    title = 'ស្កេន QR ដើម្បីដំឡើងលើទូរស័ព្ទ';
    body = (
      <>
        <div className="mx-auto mt-4 w-60 max-w-full rounded-2xl bg-white p-3 border border-line shadow-sm">
          <img
            src="/icons/qr-install.svg"
            alt={`QR code: ${SHOP_URL}`}
            width={240}
            height={240}
            className="w-full h-auto [image-rendering:pixelated]"
          />
        </div>
        <p className="mt-3 text-center text-sm text-ink-2">
          បើកកាមេរ៉ាទូរស័ព្ទ ហើយស្កេន QR នេះ។ ទំព័រហាងនឹងបើក ហើយផ្ទាំងដំឡើងលោតឡើងដោយខ្លួនឯង។
        </p>
        <a
          href={SHOP_URL}
          target="_blank"
          rel="noreferrer"
          className="mt-1 block text-center font-mono text-xs text-brand-deep underline break-all"
        >
          {SHOP_URL.replace('https://', '')}
        </a>
        {canInstall && (
          <button
            type="button"
            onClick={install}
            className="mt-5 w-full min-h-12 inline-flex items-center justify-center gap-2 rounded-xl bg-hover font-bold text-ink"
          >
            <MonitorDown className="w-5 h-5" aria-hidden />
            ឬ ដំឡើងលើកុំព្យូទ័រនេះ
          </button>
        )}
      </>
    );
  } else if (canInstall) {
    body = (
      <>
        <div className="mt-4 flex items-center gap-4">
          <img src="/icons/icon-192.png" alt="" className="w-16 h-16 rounded-2xl" />
          <p className="text-ink-2">
            បើកហាងពីអេក្រង់ទូរស័ព្ទបានភ្លាមៗ ដូច App ធម្មតា។ មិនចាំបាច់ទាញយកពី Play Store ទេ។
          </p>
        </div>
        <button
          type="button"
          onClick={install}
          className="mt-5 w-full min-h-14 inline-flex items-center justify-center gap-2 rounded-xl bg-brand hover:bg-brand-hover text-ink text-lg font-bold"
        >
          <Download className="w-5 h-5" aria-hidden />
          Install App
        </button>
      </>
    );
  } else if (isIos()) {
    title = 'ដំឡើង App លើ iPhone';
    body = (
      <Steps
        steps={[
          [<Share className="w-5 h-5 text-blue" aria-hidden />, <>ចុចប៊ូតុង <b className="text-ink">Share</b> នៅខាងក្រោម Safari</>],
          [<SquarePlus className="w-5 h-5 text-ink" aria-hidden />, <>រំកិលចុះ ហើយចុច <b className="text-ink">Add to Home Screen</b></>],
          [<span className="font-bold text-ink">✓</span>, <>ចុច <b className="text-ink">Add</b> នៅជ្រុងខាងលើ</>],
        ]}
      />
    );
  } else {
    // Android browser that did not offer the install prompt (yet)
    body = (
      <Steps
        steps={[
          [<EllipsisVertical className="w-5 h-5 text-ink" aria-hidden />, <>ចុចម៉ឺនុយ <b className="text-ink">⋮</b> នៅជ្រុងខាងលើ browser</>],
          [<SquarePlus className="w-5 h-5 text-ink" aria-hidden />, <>ចុច <b className="text-ink">Install app</b> ឬ <b className="text-ink">Add to Home screen</b></>],
          [<span className="font-bold text-ink">✓</span>, <>ចុច <b className="text-ink">Install</b> ដើម្បីបញ្ជាក់</>],
        ]}
      />
    );
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-black/40" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="pwa-install-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-t-2xl sm:rounded-2xl bg-white px-5 pt-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:pb-5"
      >
        <div className="flex items-start justify-between gap-3">
          <h2 id="pwa-install-title" className="text-lg font-bold">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="បិទ"
            className="-mt-2 -mr-2 w-12 h-12 inline-flex items-center justify-center rounded-full hover:bg-hover"
          >
            <X className="w-5 h-5" aria-hidden />
          </button>
        </div>
        {body}
      </div>
    </div>
  );
}

function Steps({steps}: {steps: [ReactNode, ReactNode][]}) {
  return (
    <ol className="mt-3 space-y-3 text-ink-2">
      {steps.map(([icon, text], i) => (
        <li key={i} className="flex items-center gap-3">
          <span className="w-9 h-9 shrink-0 rounded-full bg-tag inline-flex items-center justify-center">{icon}</span>
          <span>
            {['១', '២', '៣'][i]}. {text}
          </span>
        </li>
      ))}
    </ol>
  );
}
