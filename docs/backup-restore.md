# Backup and restore

What must survive: the MongoDB database (all data, including the points ledger) and the Cloudinary images it references.

## Backup

1. **Database.** If the Atlas tier has cloud backups, turn them on (daily snapshots, keep at least 7). Otherwise, from a trusted machine with the MongoDB Database Tools:

   ```bash
   mongodump --uri "$MONGODB_URI" --gzip --archive=hexaverse-$(date +%F).archive.gz
   ```

   Take one before every fest day and keep the last 7 off the laptop (encrypted storage). The dump contains password hashes: treat it as secret.
2. **Images.** Cloudinary keeps the originals. Keep a list of what the database references so a restore can be checked:

   ```bash
   mongoexport --uri "$MONGODB_URI" --collection media --fields _id,cloudinaryPublicId,branchId,eventId --type csv --out media-$(date +%F).csv
   ```

   If the Cloudinary account itself must be protected, export its assets with the Cloudinary Admin API or console backup on a paid plan.

## Restore

1. Restore into a **separate** database first, never over production:

   ```bash
   mongorestore --uri "$RESTORE_URI" --gzip --archive=hexaverse-YYYY-MM-DD.archive.gz --nsFrom 'hexaverse.*' --nsTo 'hexaverse-restore.*'
   ```

2. Check the ledger: every house total must equal the sum of its points history.

   ```bash
   MONGODB_URI="$RESTORE_URI" npx tsx scripts/reconcile.mts            # whole database
   MONGODB_URI="$RESTORE_URI" npx tsx scripts/reconcile.mts <eventId>  # one event
   ```

   It prints `OK` and exits 0, or lists each mismatch and exits 1.
3. Check images: pick a few rows of the media CSV and confirm the Cloudinary public ids exist.
4. Point a staging deployment at the restored database and click through one event.
5. Only then switch production's `MONGODB_URI` (or `mongorestore --drop` into production during a quiet window).

## Restore drill (before the fest)

Do the steps above for one event on a staging cluster, time it from "start restore" to "staging shows the event", and record it:

| Date | Who | Dump size | Recovery time | reconcile result | Notes |
|---|---|---|---|---|---|
| | | | | | |

Not done yet: needs the Atlas account (see `docs/hosting-checks.md`).
