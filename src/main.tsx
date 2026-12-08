import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import {initTelegramMiniApp} from './lib/telegramWebApp';

initTelegramMiniApp();

createRoot(document.getElementById('root')!).render(<App />);
