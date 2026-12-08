// Turns the bot into the entry point of the Mini App: sets the menu button
// (bottom-left of the bot's chat) to open the shop inside Telegram.
// Run: npm run tg:miniapp -- https://your-app.vercel.app
// (or set APP_URL in .env.local and run without the URL).
// Telegram only opens https:// addresses in a Mini App.

const token = process.env.TELEGRAM_BOT_TOKEN;
const url = (process.argv[2] || process.env.APP_URL || '').trim().replace(/\/+$/, '');
const text = process.env.TELEGRAM_MENU_TEXT || '🛒 កុម្ម៉ង់ចាបហួយ';

if (!token) {
  console.error('TELEGRAM_BOT_TOKEN is not set (.env.local).');
  process.exit(1);
}
if (!/^https:\/\//.test(url)) {
  console.error('Give the public https:// address of the app, e.g.\n  npm run tg:miniapp -- https://your-app.vercel.app');
  process.exit(1);
}

async function call(method, body) {
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body ?? {}),
  });
  const data = await res.json().catch(() => ({}));
  if (!data.ok) {
    console.error(`${method} failed (${res.status}): ${data.description ?? 'unknown error'}`);
    process.exit(1);
  }
  return data.result;
}

const me = await call('getMe');
await call('setChatMenuButton', { menu_button: { type: 'web_app', text, web_app: { url } } });
await call('setMyDescription', {
  description: 'ចុចប៊ូតុង «កុម្ម៉ង់ចាបហួយ» ខាងក្រោម ដើម្បីមើលមុខម្ហូប និងកុម្ម៉ង់ភ្លាមៗក្នុង Telegram។',
});

console.log(`✅ @${me.username}: menu button "${text}" now opens ${url}`);
console.log(`   Open the bot: https://t.me/${me.username}`);
