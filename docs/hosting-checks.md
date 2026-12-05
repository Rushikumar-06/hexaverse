# Hosting checks (Phase 1 gate, spec §13.5 / §14)

Status: **pending, needs the account owner.** These checks need the real accounts, which are not available yet.

| Check | How | Status |
|---|---|---|
| Atlas tier supports multi-document transactions | Set `MONGODB_URI` to the Atlas dev cluster, then `npx vitest run tests/smoke.test.ts` with `startTestDb` swapped for `connectDb()`. Or run any admin write: every write uses a transaction. Shared/M0 tiers are replica sets and support transactions. | Pending. Passes locally on a 1-node replica set (mongodb-memory-server 8.2). |
| Vercel plan allows this use (college, possibly non-hobby) | Read the Vercel plan terms for the owning account. | Pending |
| Permission to run k6 load tests against staging (Task 28) | Written OK from the hosting and DB account owners. | Pending |
| Cloudinary plan supports `authenticated` delivery for images and raw files | Upload one raw file with `type: 'authenticated'`, then fetch it through a signed URL. | Pending |

Record the date, who checked, and the result in each row once done.
