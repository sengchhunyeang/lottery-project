---
name: autolive
description: Make this shop app (ចាបហួយ ភ្នំពេញ — React/Vite + one Vercel Function + Neon) live on Vercel by following deploy.md — pre-flight checks, database migrations, commit and push to main so Vercel auto-deploys, then verify the live site, API health, env vars, cron and the Telegram bot / Mini App. Use when the user says autolive, /autolive, deploy, make it live, push live, ship to production, redeploy, ដាក់ឱ្យ live, បង្ហោះ, or asks why the live site is broken after a deploy.
---

# autolive — ship this project to production

`deploy.md` at the repo root is the source of truth (architecture, env vars,
checklist, troubleshooting). This skill is the order to run it in. Read
`deploy.md` first if anything below disagrees with it, and follow deploy.md.

How this repo goes live: **GitHub `origin` → branch `main` → Vercel builds on
every push** (deploy.md §4, option A). Pushing to `main` *is* the production
deploy, so treat the push as the irreversible step.

## Ground rules

- Ask the user before `git commit`, before `git push`, and before anything that
  changes production data or the live Telegram bot. One confirmation covering
  the listed steps is enough; say exactly what will be pushed / changed.
- Never commit or print secrets: `.env.local`, tokens, `DATABASE_URL`, `AWS_*`,
  `CRON_SECRET`, `TELEGRAM_BOT_TOKEN`. Check `git status` for stray env files.
- Never run `npm run db:seed -- --reset` against production (it wipes business data).
- If `main` is not the current branch, ask whether to merge into `main` or to
  push the branch for a Preview URL only.
- Report results faithfully: what passed, what failed (with output), what was skipped.

## 1. Pre-flight (local) — deploy.md §3

Run from the repo root:

```bash
git status --short            # what will ship; no .env*, no dist/ changes staged
npm run lint                  # TypeScript must pass
npm test                      # report failures; check whether they also fail on a clean tree
npm run build                 # must succeed — Vercel runs the same build
```

Stop and fix (or ask) if lint or build fails. A test failure that also fails
without the current changes is pre-existing: tell the user, don't block on it
unless they say so.

## 2. Database migrations — deploy.md §2 / §7

If the change adds files under `db/migrations/`:

```bash
npm run db:migrate            # applies each new .sql once (tracked in schema_migrations)
```

`.env.local` points at the database being migrated (`neon env pull`). Confirm
with the user that it is the production branch before migrating, and migrate
**before** pushing code that depends on the new schema. Suggest trying it on a
Neon branch first for risky changes.

## 3. Commit and push → Vercel auto-deploys

```bash
git add <the changed files>   # name files; never `git add .env*`
git commit -m "<what changed and why>"
git push origin main
```

Use the commit attribution lines the session asks for.

## 4. Watch the deployment

Prefer the Vercel MCP tools when connected; fall back to the `vercel` CLI.

- Find the deployment for the pushed commit (`list_deployments` / `vercel ls`)
  and wait until it is `READY`. Don't sleep-poll fast: builds take ~1–2 min.
- If it is `ERROR`: read the build logs (`get_deployment` / `vercel inspect --logs`),
  fix locally, repeat from step 1.
- Note the production URL (e.g. `https://<project>.vercel.app`).

## 5. Verify the live site — deploy.md §5

```bash
curl -s https://<prod-url>/api/health
# expect {"ok":true,"postgres":{"ok":true,...},"storage":{"ok":true,...}}
curl -s -o /dev/null -w "%{http_code}\n" https://<prod-url>/admin   # 200 (SPA rewrite works)
```

- `postgres.ok` false → `DATABASE_URL` missing/wrong on Vercel.
- `storage.ok` false → `AWS_*` missing on Vercel.
- After deploy, check `get_runtime_errors` / Runtime Logs for new 500s.

Env vars that must exist on Vercel (Production + Preview), names only — never
read or echo values: `DATABASE_URL`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`,
`AWS_ENDPOINT_URL_S3`, `AWS_REGION`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`,
`APP_URL`, `CRON_SECRET`. A changed env var needs a **redeploy** to take effect.

Hand the rest of the deploy.md §5 checklist to the user (it needs a staff login
or sends real messages): admin login, image upload, a test order + Track Order,
Telegram **📨 ផ្ញើសារសាកល្បង**, **📋 សង្ខេបប្រចាំថ្ងៃ**, **📊 ផ្ញើរបាយការណ៍ឥឡូវ**,
and Vercel → Settings → Cron Jobs shows `/api/cron/daily-report` (`0 10 * * *`).
Don't place test orders yourself on production without asking: they write
real data and can trigger stock alerts to the staff Telegram group.

## 6. Telegram Mini App (first deploy, or when the URL changes)

The shop also runs as a Telegram Mini App (README → "Telegram Mini App").
Telegram only opens `https://`, so this runs after the site is live:

```bash
npm run tg:miniapp -- https://<prod-url>
```

It sets the bot's menu button to open the shop — a live change to the bot, so
confirm first. Optional direct link `t.me/<bot>/shop`: user does `/newapp` in @BotFather.

## 7. Report

Finish with: commit hash pushed, deployment state + production URL, health
result, anything failing (with the fix or the deploy.md troubleshooting row),
and the manual checklist items left for the user.
