<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/9d6939e0-aa29-4ee7-8f04-fe429fd5e02e

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`

## Telegram Mini App (shop inside Telegram)

The same site runs as a Telegram Mini App: customers open the bot, tap the menu
button and order without leaving Telegram. Inside Telegram the app hides
Telegram's loader, opens full height, uses Telegram's own Back button, fills
the checkout name from the Telegram account and offers **ប្រើលេខ Telegram**
to share the phone number. In a normal browser nothing changes
(`src/lib/telegramWebApp.ts`).

1. Deploy to Vercel first: Telegram only opens public `https://` addresses.
2. Use the bot from the next section (or a separate one), with `TELEGRAM_BOT_TOKEN` in `.env.local`.
3. Run once: `npm run tg:miniapp -- https://your-app.vercel.app`
   It sets the bot's menu button (**🛒 កុម្ម៉ង់ចាបហួយ**) to open the shop and prints `https://t.me/<bot>`.
4. Optional, for a direct link like `https://t.me/<bot>/shop` you can share or put on a poster:
   in **@BotFather** send `/newapp`, choose the bot, and give the same URL and the short name `shop`.

The back office also works inside the Mini App at `/admin`.

## Low-stock alerts on Telegram

When a product's stock drops to or below its alert threshold (កម្រិតជូនដំណឹង), the
server sends one message to a Telegram chat. A second message goes out when it
reaches 0. Restocking above the threshold re-arms both alerts. The bot token
stays on the server: the browser never sees it.

### 1. Create the bot
1. In Telegram, open **@BotFather** and send `/newbot`.
2. Pick a name and a username ending in `bot`.
3. BotFather replies with a token like `123456789:AA...`. This is `TELEGRAM_BOT_TOKEN`. Keep it secret.

### 2. Get the chat_id
1. Add the bot to the group that should receive alerts (or open a private chat with it) and send any message, e.g. `hi`.
2. Open `https://api.telegram.org/bot<TOKEN>/getUpdates` in a browser.
3. Find `"chat":{"id": ...}`. That number is `TELEGRAM_CHAT_ID` (group ids start with `-100`).

### 3. Set the environment variables
- **Local:** add both to `.env.local` (see `.env.example`). `.env*` files are git-ignored.
- **Vercel:** Project → Settings → Environment Variables → add `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID`, then redeploy.
- Run the migration once so the per-product alert flags exist: `npm run db:migrate`.

### 4. Check it works
In the back office, open **ការកំណត់ → ការជូនដំណឹងស្តុកតាម Telegram** and press
**📨 ផ្ញើសារសាកល្បង** (send test message). **📋 សង្ខេបប្រចាំថ្ងៃ** (also on the stock page)
sends one list of every low / out-of-stock product. If sending fails, a red toast
shows the reason; the stock change itself is always saved.

### 5. Daily sales & expense report (5pm)
Every day at **17:00 Phnom Penh** (`0 10 * * *` UTC in `vercel.json`), Vercel Cron calls
`/api/cron/daily-report`, which sends a designed **Excel file** (`sales-report-YYYY-MM-DD.xlsx`)
with a short summary as its caption. Sheets: **សង្ខេប** (today's KPIs + 7-day
និន្នាការចំណូលលក់ និងចំណាយ with data bars and SUM formulas), **ការបញ្ជាទិញថ្ងៃនេះ**,
**ចំណាយ ៧ ថ្ងៃ** and **ស្តុក**. Built with `exceljs` in `api/_lib/reportExcel.ts`. Set `CRON_SECRET` in Vercel to any long
random string: Vercel sends it with each cron call, and the endpoint refuses calls without it.
**📊 ផ្ញើរបាយការណ៍ឥឡូវ** on the settings page sends the same report immediately.

## SEO & Google Search Console

Each public page sets its own title, description, canonical link, Open Graph
tags and schema.org JSON-LD (`src/lib/seo.ts`): **Restaurant** + **WebSite** on
the home page, **Product** (price in KHR, in/out of stock) + **BreadcrumbList**
on each product, and an **ItemList** of the menu. Cart, checkout, order pages,
order tracking, `/admin` and 404 pages are `noindex`.

`/sitemap.xml` and `/robots.txt` are built live from the menu
(`api/_lib/routes/seo.ts`), so a new product shows up in the sitemap without a
redeploy.

### Connect Google Search Console
1. **Vercel → Settings → Environment Variables:** set `SITE_URL` to the one
   address you want in Google, e.g. `https://your-app.vercel.app` (no trailing slash).
2. In [Search Console](https://search.google.com/search-console) choose
   **Add property → URL prefix**, enter the same address, pick **HTML tag** and
   copy only the `content="..."` value.
3. Set it in Vercel as `GOOGLE_SITE_VERIFICATION`, then **redeploy** (both
   values are read at build time).
4. Press **Verify** in Search Console.
5. **Sitemaps → Add a new sitemap:** enter `sitemap.xml` and submit.
6. Optional: **URL inspection** on the home page and a product page → **Request indexing**.

With your own domain you can instead add a **Domain** property and verify it with a DNS TXT record.
