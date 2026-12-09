// PWA support: registers public/sw.js, remembers the browser's install prompt
// and tells React (via usePwa) when the app can be installed or updated.
// Call initPwa() once, as early as possible (main.tsx): Chrome fires
// "beforeinstallprompt" only once, often before React has rendered.
import {useSyncExternalStore} from 'react';
import {isTelegramMiniApp} from './telegramWebApp';

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{outcome: 'accepted' | 'dismissed'}>;
}

export interface PwaState {
  canInstall: boolean;      // Android/desktop Chrome/Edge: we hold the install prompt
  installed: boolean;       // opened from the home screen, or just installed
  updateReady: boolean;     // a new version is downloaded and waiting
}

let deferredPrompt: BeforeInstallPromptEvent | null = null;
let waitingWorker: ServiceWorker | null = null;
let state: PwaState = {canInstall: false, installed: false, updateReady: false};
const listeners = new Set<() => void>();

function setState(patch: Partial<PwaState>) {
  state = {...state, ...patch};
  listeners.forEach((l) => l());
}

export function isInstalled(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & {standalone?: boolean}).standalone === true
  );
}

export function isIos(): boolean {
  const ua = navigator.userAgent;
  // iPadOS 13+ reports itself as a Mac; touch support gives it away.
  return /iphone|ipad|ipod/i.test(ua) || (ua.includes('Macintosh') && navigator.maxTouchPoints > 1);
}

// Phone or tablet (finger), as opposed to a computer with a mouse.
export function isTouchDevice(): boolean {
  return window.matchMedia('(pointer: coarse)').matches;
}

// Inside Telegram the shop is already an "app": no install offers there.
export function installOffersAllowed(): boolean {
  return !isTelegramMiniApp();
}

// The QR code on the computer screen opens the site with ?install=1:
// the phone then opens the install window by itself. Reads the flag once
// and removes it from the address bar.
export function takeInstallFlag(): boolean {
  const url = new URL(window.location.href);
  if (url.searchParams.get('install') !== '1') return false;
  url.searchParams.delete('install');
  window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash);
  return true;
}

export function initPwa(): void {
  setState({installed: isInstalled()});

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault(); // keep Chrome's mini bar away; we show our own button
    if (!installOffersAllowed()) return;
    deferredPrompt = e as BeforeInstallPromptEvent;
    setState({canInstall: true});
  });
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    setState({canInstall: false, installed: true});
  });

  // Dev server: no service worker (it would cache files Vite is changing).
  // Test it with a production build: npm run build && npm run preview.
  if (!('serviceWorker' in navigator) || !import.meta.env.PROD) return;

  window.addEventListener('load', async () => {
    try {
      const reg = await navigator.serviceWorker.register('/sw.js');
      watchForUpdates(reg);
    } catch (err) {
      console.warn('Service worker registration failed', err);
    }
  });

  // After "Refresh", the new worker takes over: reload once to use its files.
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloading) return;
    reloading = true;
    window.location.reload();
  });
}

function watchForUpdates(reg: ServiceWorkerRegistration) {
  const offer = (worker: ServiceWorker) => {
    waitingWorker = worker;
    setState({updateReady: true});
  };
  // Only an update if a worker already controls the page (not the first install).
  if (reg.waiting && navigator.serviceWorker.controller) offer(reg.waiting);
  reg.addEventListener('updatefound', () => {
    const worker = reg.installing;
    worker?.addEventListener('statechange', () => {
      if (worker.state === 'installed' && navigator.serviceWorker.controller) offer(worker);
    });
  });
  // Phones keep apps open for days: look for a new version when it comes back.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') reg.update().catch(() => {});
  });
}

// Opens the browser's own install window. Must run inside a tap/click.
// Resolves true if the user chose "Install".
export async function promptInstall(): Promise<boolean> {
  if (!deferredPrompt) return false;
  const event = deferredPrompt;
  deferredPrompt = null; // a prompt can only be used once
  setState({canInstall: false});
  await event.prompt();
  const {outcome} = await event.userChoice;
  return outcome === 'accepted';
}

export function applyUpdate(): void {
  if (waitingWorker) waitingWorker.postMessage({type: 'SKIP_WAITING'});
  else window.location.reload();
}

export function usePwa(): PwaState {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => state
  );
}
