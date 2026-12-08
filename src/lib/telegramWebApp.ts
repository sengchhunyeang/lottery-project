// Telegram Mini App support. index.html loads telegram-web-app.js, which sets
// window.Telegram.WebApp in every browser; it only has initData when the page
// was opened from a bot inside Telegram. Outside Telegram everything here is a
// no-op, so the site works the same in a normal browser.

interface TgUser {
  first_name?: string;
  last_name?: string;
}

interface TgBackButton {
  show(): void;
  hide(): void;
  onClick(cb: () => void): void;
  offClick(cb: () => void): void;
}

interface TgMainButton {
  setParams(p: { text?: string; is_active?: boolean; is_visible?: boolean }): void;
  show(): void;
  hide(): void;
  showProgress(leaveActive?: boolean): void;
  hideProgress(): void;
  onClick(cb: () => void): void;
  offClick(cb: () => void): void;
}

interface TgWebApp {
  initData: string;
  colorScheme: 'light' | 'dark';
  themeParams: { bg_color?: string; secondary_bg_color?: string };
  onEvent(event: 'themeChanged', cb: () => void): void;
  MainButton: TgMainButton;
  initDataUnsafe: { user?: TgUser };
  version: string;
  ready(): void;
  expand(): void;
  isVersionAtLeast(v: string): boolean;
  setHeaderColor(color: string): void;
  setBackgroundColor(color: string): void;
  disableVerticalSwipes?(): void;
  requestContact?(
    cb: (shared: boolean, res?: { responseUnsafe?: { contact?: { phone_number?: string } } }) => void
  ): void;
  BackButton: TgBackButton;
}

declare global {
  interface Window {
    Telegram?: { WebApp?: TgWebApp };
  }
}

const PAGE_COLOR = '#F3F3F3'; // --color-page in index.css

export function telegramApp(): TgWebApp | null {
  const app = typeof window !== 'undefined' ? window.Telegram?.WebApp : undefined;
  return app && app.initData ? app : null;
}

export function isTelegramMiniApp(): boolean {
  return telegramApp() !== null;
}

// Call once at start-up: tells Telegram the page is ready (hides its loader),
// opens it full height and follows the user's Telegram theme (light or dark).
// The colours themselves come from --tg-theme-* CSS variables (index.css),
// which the SDK sets on <html> and updates when the theme changes.
export function initTelegramMiniApp(): void {
  const app = telegramApp();
  if (!app) return;
  document.documentElement.classList.add('tg-mini-app');
  app.ready();
  app.expand();
  const applyTheme = () => {
    document.documentElement.style.colorScheme = app.colorScheme; // dark inputs & scrollbars in dark mode
    if (app.isVersionAtLeast('6.1')) {
      const page = app.themeParams.secondary_bg_color || app.themeParams.bg_color || PAGE_COLOR;
      app.setHeaderColor(page);
      app.setBackgroundColor(page);
    }
  };
  applyTheme();
  app.onEvent('themeChanged', applyTheme);
  // Scrolling a long page must not swipe the Mini App closed.
  if (app.isVersionAtLeast('7.7')) app.disableVerticalSwipes?.();
}

// Telegram's native Back button (top-left): shown on every page but home.
export function syncTelegramBackButton(show: boolean, onBack: () => void): () => void {
  const app = telegramApp();
  if (!app || !app.isVersionAtLeast('6.1')) return () => {};
  if (!show) {
    app.BackButton.hide();
    return () => {};
  }
  app.BackButton.show();
  app.BackButton.onClick(onBack);
  return () => app.BackButton.offClick(onBack);
}

export function telegramFirstName(): string {
  return telegramApp()?.initDataUnsafe.user?.first_name?.trim() ?? '';
}

export function telegramUserName(): string {
  const u = telegramApp()?.initDataUnsafe.user;
  return [u?.first_name, u?.last_name].filter(Boolean).join(' ').trim();
}

export function canRequestTelegramPhone(): boolean {
  const app = telegramApp();
  return Boolean(app?.requestContact && app.isVersionAtLeast('6.9'));
}

// Asks the user to share the phone number of their Telegram account.
// Resolves to a local Cambodian number ("012345678") or null if declined.
export function requestTelegramPhone(): Promise<string | null> {
  const app = telegramApp();
  if (!app?.requestContact) return Promise.resolve(null);
  return new Promise((resolve) => {
    app.requestContact!((shared, res) => {
      const raw = shared ? res?.responseUnsafe?.contact?.phone_number : undefined;
      resolve(raw ? toLocalPhone(raw) : null);
    });
  });
}

export function toLocalPhone(raw: string): string {
  const digits = raw.replace(/[^\d]/g, '');
  if (digits.startsWith('855')) return `0${digits.slice(3)}`;
  return raw.startsWith('+') ? `+${digits}` : digits;
}
