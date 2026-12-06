# Load test results (spec §13.4, plan Task 28)

Status: **not run yet.** Needs an authorized staging deployment (see `docs/hosting-checks.md`). Scripts are in `k6/`.

## How to run

Install k6 (https://k6.io/docs/get-started/installation/), seed a test event on staging, then:

```bash
export BASE_URL=https://<staging-host> EVENTS=<branch>/<event>,<branch2>/<event2>
k6 run k6/public-browse.js                    # cross-branch mix
MIX=single k6 run k6/public-browse.js         # everyone on the first event
# writes need a test Branch Admin of the first event's branch:
export ADMIN_EMAIL=… ADMIN_PASSWORD=… BRANCH_ID=… EVENT_ID=…
k6 run k6/admin-writes.js &                   # alongside public-browse
k6 run k6/refresh-burst.js                    # 350 simultaneous leaderboard loads after a points post
```

Thresholds (each script fails on breach): `p(95) < 1000 ms`, `http_req_failed < 1%`.

## What to record per run

| Run | Date | Peak VUs | Mix | p50 | p95 | p99 | Errors (429/5xx) | Atlas ops/s, connections | Notes |
|---|---|---|---|---|---|---|---|---|---|
| | | | | | | | | | |

Also check: Atlas `{eventId, status, scheduledAt}` index use (explain on the today view), whether match-card link prefetch adds DB load, and the pool size in `src/lib/db.ts` (`maxPoolSize: 10`). The public read cache (`src/lib/invalidate.ts`) purges per event on every admin write, so the refresh burst measures a cold event cache.
