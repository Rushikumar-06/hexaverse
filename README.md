# Hexaverse

Sports event platform for NIAT's multi-branch college fest. Each branch runs its own events, houses, matches, results, leaderboard and announcements; visitors browse without logging in, Branch Admins run their branch, and a Super Admin manages branches and admin accounts.

Stack: Next.js 16 (App Router), TypeScript, Tailwind, MongoDB (Mongoose, replica set for transactions), Auth.js v5 credentials, Cloudinary (authenticated images), Vitest, Playwright, k6.

Spec: `Hexaverse_Final_Project_Plan_v1.4.md` · Plan: `docs/superpowers/plans/2026-12-05-hexaverse-platform.md` · Product notes: `PRODUCT.md` · Design: `DESIGN.md`

## Local setup

```bash
npm install
npm install-scripts approve mongodb-memory-server esbuild   # npm 11 blocks their install scripts
cp .env.example .env.local                                   # fill in the values (see below)
node scripts/dev-db.mjs                                      # throwaway replica-set MongoDB on :27117 (in-memory)
npm run dev
```

| Variable | What |
|---|---|
| `MONGODB_URI` | MongoDB connection string. Must be a replica set (transactions). Locally: `mongodb://127.0.0.1:27117/hexaverse?replicaSet=rs0` |
| `AUTH_SECRET` | Random secret for session tokens: `openssl rand -base64 32` |
| `CLOUDINARY_CLOUD_NAME` / `_API_KEY` / `_API_SECRET` | Cloudinary account for images and log archives |
| `APP_ORIGIN` | The site's public origin, e.g. `https://hexaverse.example`. Admin writes from any other origin get 403 (Vercel preview URLs are allowed automatically) |

First Super Admin (password read from stdin, at least 6 characters):

```bash
read -rs PW; echo "$PW" | npx tsx --conditions=react-server --env-file=.env.local scripts/setup-super-admin.mts you@niat.in "Your Name"
```

Demo data (3 branches, each with a live, a draft and a past event, admins `blr@niat.in` / `chn@niat.in` / `pune@niat.in`, password `demo123`; local only):

```bash
npx tsx --env-file=.env.local scripts/seed-demo.mts
```

## Tests

```bash
npm test                      # unit + service + route security tests (in-memory MongoDB)
npx playwright test           # e2e against next dev on :3100 with its own DB
E2E_PROD=1 npx playwright test  # same against a production build (public cache fully on)
npm run lint && npx tsc --noEmit
```

## Operations

- Deploy: `docs/deployment.md`
- Admin how-to: `docs/admin-guide.md`
- Backup, restore drill, ledger check: `docs/backup-restore.md`
- Log archives: `docs/log-archives.md`
- Hosting checks still owed: `docs/hosting-checks.md`
- Load tests: `docs/load-test-results.md`
