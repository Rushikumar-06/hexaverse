# Deployment

Target: Vercel (app) + MongoDB Atlas (database, Mumbai `ap-south-1`) + Cloudinary (images). Put the Vercel functions in the region nearest Atlas: **Mumbai (`bom1`)**, set under Project → Settings → Functions.

## Before the first deploy

1. Finish `docs/hosting-checks.md` (Atlas transactions, Vercel plan terms, Cloudinary authenticated delivery, load-test permission).
2. Atlas: create the cluster, a database user with read/write on the app database only, and allow Vercel's egress (Atlas → Network Access). Turn on Atlas backups if the tier allows (see `docs/backup-restore.md`).
3. Cloudinary: note the cloud name, API key and secret. Images are uploaded as `authenticated` and only served through `/api/public/media/[id]`.

## Vercel project

1. Import the GitHub repository. Framework preset: Next.js. Build command and output: defaults.
2. Environment variables (Production, and Preview if previews should work): `MONGODB_URI`, `AUTH_SECRET`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `APP_ORIGIN` (the production URL, e.g. `https://hexaverse.example`, no trailing slash).
3. Deploy. Then, from a trusted machine with the production `MONGODB_URI` in an env file, create the Super Admin:

   ```bash
   read -rs PW; echo "$PW" | npx tsx --conditions=react-server --env-file=.env.production scripts/setup-super-admin.mts admin@niat.in "Name"
   ```

4. Sign in at `/admin/login`, create a branch and its Branch Admin, and run one pilot event through publish → schedule → winner → points → refresh the public page.

## How public pages stay fresh

Public pages render per request; their database reads are cached (`src/lib/invalidate.ts`, Next.js data cache) and purged by every successful admin write (`route()` in `src/lib/errors.ts`). Purges expire at once, so the next refresh after a write shows it. On Vercel the data cache and its purges are shared by every instance. Self-hosting with several instances needs a shared cache handler; one instance works as is.

Writes made outside the app (mongosh, scripts such as `seed-demo`) do not purge; they show within 5 minutes (`SAFETY_TTL_SEC`), or redeploy to clear the cache at once.

## Operator scripts

All run from a trusted machine with the production env file (`--env-file=…`):

| Script | When |
|---|---|
| `scripts/setup-super-admin.mts` | Once, first Super Admin |
| `scripts/resume-deletions.mts` | The Super Admin dashboard says deleted branches/events still have images waiting to be removed |
| `scripts/export-logs.mts`, `scripts/delete-expired-logs.mts` | Log archives, see `docs/log-archives.md` |
| `scripts/reconcile.mts [eventId]` | Ledger check after a restore or whenever points look wrong |

## Known limits

- Login rate limits key on the client IP from `x-forwarded-for` (rightmost entry). Correct on Vercel; behind another proxy, make sure it overwrites or appends that header.
- Uploads are capped at 4 MB (Vercel's request body limit is 4.5 MB).
- Images replaced in an event stay in Cloudinary (not public) until the event or branch is deleted.
