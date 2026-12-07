# Deploy — ចាបហួយ ភ្នំពេញ (ប្រព័ន្ធគ្រប់គ្រងការលក់)

ឯកសារនេះពន្យល់ពីរបៀប deploy app នេះទៅ **Vercel** ដោយប្រើ **Neon** (Postgres + Object Storage)។

## ស្ថាបត្យកម្ម (Architecture)

| ផ្នែក | បច្ចេកវិទ្យា | ទីតាំង |
|---|---|---|
| Frontend | React + Vite (SPA) | `src/` → build ទៅ `dist/` |
| API | Vercel Function មួយ | `api/main.ts` (routes នៅ `api/_lib/routes/`) |
| Database | Neon Postgres | migrations នៅ `db/migrations/` |
| រូបភាពផលិតផល | Neon Object Storage (bucket `uploads`, private) | កំណត់ក្នុង `neon.ts` |

`vercel.json` បញ្ជូន `/api/<path>` ទៅ `/api/main?__path=<path>` ហើយ route ផ្សេងទៀតទាំងអស់ទៅ `index.html` (SPA routing)។

## 1. Environment Variables

App ត្រូវការ variables ទាំងនេះ (ទាញពី Neon ដោយ `neon env pull` ចូល `.env.local`)៖

| Variable | ប្រើសម្រាប់ | ត្រូវការលើ Vercel? |
|---|---|---|
| `DATABASE_URL` | Connection (pooled) សម្រាប់ API | ✅ |
| `DATABASE_URL_UNPOOLED` | Connection ផ្ទាល់ សម្រាប់ migration | ❌ (local ប៉ុណ្ណោះ) |
| `AWS_ACCESS_KEY_ID` | Object Storage | ✅ |
| `AWS_SECRET_ACCESS_KEY` | Object Storage | ✅ |
| `AWS_ENDPOINT_URL_S3` | Object Storage | ✅ |
| `AWS_REGION` | Object Storage | ✅ |
| `SEED_STAFF_PASSWORD` | ពាក្យសម្ងាត់ demo staff (`db:seed`) | ❌ |
| `TELEGRAM_BOT_TOKEN` | Bot ផ្ញើការជូនដំណឹងស្តុក (មើល README) | ✅ |
| `TELEGRAM_CHAT_ID` | Chat/Group ទទួលការជូនដំណឹង | ✅ |
| `APP_URL` | Link ក្នុងសារ Telegram | ✅ |
| `CRON_SECRET` | ការពារ cron របាយការណ៍ម៉ោង ៥ ល្ងាច | ✅ |

> ⚠️ កុំ commit `.env.local` — វាត្រូវបាន ignore រួចហើយក្នុង `.gitignore`។

## 2. រៀបចំ Database (ធ្វើពី local)

```bash
npm install
neon env pull          # បង្កើត .env.local
npm run db:migrate     # អនុវត្ត db/migrations/*.sql (ម្តងមួយៗ, មិនធ្វើឡើងវិញ)
npm run db:seed        # បំពេញទិន្នន័យ demo + staff accounts (បើ database ទទេ)
```

- `npm run db:seed -- --reset` — លុបទិន្នន័យអាជីវកម្ម ហើយដាក់ demo data ឡើងវិញ (**ប្រយ័ត្ន** នៅលើ production)។
- បើគ្មាន `SEED_STAFF_PASSWORD` ទេ script នឹងបង្កើតពាក្យសម្ងាត់ថ្មី ហើយរក្សាទុកក្នុង `.env.local`។

## 3. សាកល្បងនៅ Local

```bash
npm run dev     # http://localhost:3000 — Vite serve ទាំង frontend និង /api
npm run lint    # ពិនិត្យ TypeScript
npm run build   # ត្រូវតែ build ជោគជ័យ មុន deploy
```

## 4. Deploy ទៅ Vercel

### ជម្រើស A — Git (auto deploy រាល់ពេល push)

1. Push code ទៅ GitHub (`origin` → `main`)។
2. នៅ Vercel → **Add New Project** → import repo នេះ។
3. Settings៖
   - Framework Preset: **Vite**
   - Build Command: `npm run build`
   - Output Directory: `dist`
4. **Settings → Environment Variables**៖ បន្ថែម variables ដែលមាន ✅ ក្នុងតារាងខាងលើ (Production + Preview)។
5. Deploy។ បន្ទាប់មក រាល់ `git push` ទៅ `main` នឹង deploy production ដោយស្វ័យប្រវត្តិ ហើយ branch ផ្សេងៗនឹងទទួលបាន Preview URL។

### ជម្រើស B — Vercel CLI

```bash
npm i -g vercel
vercel link              # ភ្ជាប់ folder ទៅ project
vercel env add DATABASE_URL production   # ធ្វើដូចគ្នាសម្រាប់ AWS_* ទាំងអស់
vercel                   # deploy preview
vercel --prod            # deploy production
```

## 5. ពិនិត្យក្រោយ Deploy

- [ ] ទំព័រដើមបង្ហាញ menu/ផលិតផល (មានន័យថា `DATABASE_URL` ដំណើរការ)
- [ ] Refresh លើ route ដូចជា `/admin` មិនចេញ 404 (SPA rewrite ដំណើរការ)
- [ ] Login admin ជាមួយ staff account បាន
- [ ] Upload រូបភាពផលិតផល ហើយរូបបង្ហាញ (`AWS_*` ត្រឹមត្រូវ)
- [ ] បញ្ជាទិញសាកល្បង ហើយតាមដានវានៅ Track Order
- [ ] **ការកំណត់ → ៣. Telegram → 📨 ផ្ញើសារសាកល្បង** ហើយសារចូល group (`TELEGRAM_*` ត្រឹមត្រូវ)
- [ ] **📋 សង្ខេបប្រចាំថ្ងៃ** និង **📊 ផ្ញើរបាយការណ៍ឥឡូវ** ផ្ញើបាន ហើយប៊ូតុងក្នុងសារបើក website ត្រឹមត្រូវ (`APP_URL`)
- [ ] Vercel → **Settings → Cron Jobs** មាន `/api/cron/daily-report` (`0 10 * * *` = ម៉ោង ៥ ល្ងាចភ្នំពេញ)

## 6. ការដោះស្រាយបញ្ហា (Troubleshooting)

| រោគសញ្ញា | មូលហេតុដែលអាចកើត |
|---|---|
| `/api/...` ចេញ 500 | ខ្វះ `DATABASE_URL` លើ Vercel — មើល **Runtime Logs** |
| `AWS_ENDPOINT_URL_S3 is not set` | មិនទាន់បន្ថែម `AWS_*` variables |
| `relation "..." does not exist` | មិនទាន់រត់ `npm run db:migrate` លើ database ត្រឹមត្រូវ |
| Refresh ទំព័រចេញ 404 | `vercel.json` មិនត្រូវបាន deploy ឬត្រូវបានកែ |
| ប្តូរ env ហើយមិនមានឥទ្ធិពល | ត្រូវ **Redeploy** បន្ទាប់ពីកែ Environment Variables |
| `Telegram មិនទាន់បានកំណត់ទេ` | ខ្វះ `TELEGRAM_BOT_TOKEN` ឬ `TELEGRAM_CHAT_ID` លើ Vercel |
| `Telegram បដិសេធ (400): chat not found` | `TELEGRAM_CHAT_ID` ខុស ឬ bot មិនទាន់នៅក្នុង group |
| `Telegram បដិសេធ (401)` | Token ខុស ឬត្រូវបាន `/revoke` នៅ @BotFather |
| ម៉ោង ៥ ល្ងាច គ្មានរបាយការណ៍ | ខ្វះ `CRON_SECRET` ឬមើល **Cron Jobs → logs** (Hobby plan អាចយឺតរហូតដល់ ៥:៥៩) |
| ស្តុកធ្លាក់ តែគ្មានការជូនដំណឹង | ផ្ញើតែពេល*ឆ្លង*កម្រិតម្តងប៉ុណ្ណោះ; មិនទាន់រត់ migration `002` |

## 7. បន្ថែម Migration ថ្មី

1. បង្កើតឯកសារ `db/migrations/002_<ឈ្មោះ>.sql` (លេខរៀងបន្ត)។
2. រត់ `npm run db:migrate` (script កត់ត្រាក្នុង `schema_migrations` ដូច្នេះមិនរត់ម្តងទៀតទេ)។
3. Commit ហើយ push — Vercel នឹង deploy code ថ្មី។

> គន្លឹះ៖ សាកល្បង migration លើ Neon branch ផ្សេងសិន (`neon checkout <name>`, auto-expire 7 ថ្ងៃ) មុនអនុវត្តលើ branch default។
