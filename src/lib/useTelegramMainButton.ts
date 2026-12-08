import { useEffect, useRef } from 'react';
import { telegramApp } from './telegramWebApp';

// Telegram's MainButton: the big native button at the bottom of the Mini App.
// Pass null to hide it. Outside Telegram this does nothing.
export interface MainButtonConfig {
  text: string;
  onClick: () => void;
  disabled?: boolean;
  loading?: boolean;
}

export function useTelegramMainButton(config: MainButtonConfig | null): void {
  // Keep the latest onClick without re-registering on every render.
  const onClickRef = useRef(config?.onClick);
  onClickRef.current = config?.onClick;

  const text = config?.text ?? '';
  const disabled = Boolean(config?.disabled);
  const loading = Boolean(config?.loading);

  useEffect(() => {
    const app = telegramApp();
    if (!app) return;
    const button = app.MainButton;
    if (!text) {
      button.hide();
      return;
    }
    const handler = () => {
      if (!disabled && !loading) onClickRef.current?.();
    };
    button.setParams({ text, is_active: !disabled, is_visible: true });
    if (loading) button.showProgress(false);
    else button.hideProgress();
    button.onClick(handler);
    return () => button.offClick(handler);
  }, [text, disabled, loading]);

  // Leaving the page hides the button; the next page shows its own.
  useEffect(() => () => telegramApp()?.MainButton.hide(), []);
}
