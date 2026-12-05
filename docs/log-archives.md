# Log archives

Runtime logs live in Vercel. When a batch must be kept longer (an incident, an audit), an operator archives it by hand. There is no automatic schedule.

## Export

1. In Vercel, open the project's **Logs**, filter the period you need and download it (JSON or text).
2. Archive it:

   ```bash
   npx tsx --conditions=react-server --env-file=.env scripts/export-logs.mts ./vercel-logs.txt
   ```

   The script redacts the file first (passwords, tokens, secrets, authorization headers, cookies, API keys, credentials in URLs, JWTs, email addresses), uploads it as a Cloudinary **raw, authenticated** asset under `hexaverse-logs/`, and records it in the `logArchives` collection with a 30-day expiry.
3. Delete the downloaded file from your machine.

Redaction is pattern-based. Skim the file before export; if something sensitive survives, add a pattern to `src/lib/redact.ts` with a test in `tests/scripts/redact.test.ts`.

## Access

Archives are never referenced by public records and have no public URL. Operators with Cloudinary console access can download them from **Media Library → hexaverse-logs** (authenticated delivery).

## Retention and deletion

Archives are kept 30 days. Run this at least weekly (it is safe to re-run):

```bash
npx tsx --conditions=react-server --env-file=.env scripts/delete-expired-logs.mts
```

It deletes each expired asset from Cloudinary, then its record. Failures are kept and retried next run (exit code 1).
