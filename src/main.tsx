import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import {PwaPrompts} from './components/PwaPrompts';
import {initPwa} from './lib/pwa';
import {initTelegramMiniApp} from './lib/telegramWebApp';

initTelegramMiniApp();
initPwa();

createRoot(document.getElementById('root')!).render(
  <>
    <App />
    <PwaPrompts />
  </>
);
