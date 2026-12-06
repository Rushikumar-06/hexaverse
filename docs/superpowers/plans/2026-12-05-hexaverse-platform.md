# Hexaverse Platform Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking. UI tasks (marked 🎨) REQUIRED SUB-SKILL: impeccable:impeccable. Every code task: ponytail full mode (stdlib/native/installed deps first, no speculative abstractions).

**Goal:** Multi-branch college sports event platform: public site, Branch Admin and Super Admin dashboards, manual house-vs-house matches with winners, ledger-backed house leaderboard with first-to-reach tie-break.

**Architecture:** One Next.js App Router app. Server Components read through shared `src/services/*` functions; admin UI writes through thin Route Handlers that call the same services. One MongoDB (Atlas, replica set) with branch/event-scoped docs; every event-scoped write runs in a transaction that bumps the event's `guardVersion` (serializes writes against deletion and reference races). Cloudinary `authenticated` assets streamed through an app route that re-checks publication per request.

**Tech Stack:** Next.js (App Router, latest stable), TypeScript, Tailwind, shadcn/ui, Lucide, Mongoose, Auth.js v5 (credentials, JWT), bcrypt, Zod, React Hook Form, Cloudinary SDK, Vitest + mongodb-memory-server (replica set), Playwright, k6.

**Spec:** `Hexaverse_Final_Project_Plan_v1.4.md` (section refs below as §N)

## Global Constraints

- Timezone: `Asia/Kolkata`. Event `startDate`/`endDate` stored as `YYYY-MM-DD` strings (inclusive calendar dates); `scheduledAt` stored as UTC `Date`.
- Points: signed whole numbers, nonzero, `Number.isSafeInteger`; total never negative, never exceeds `Number.MAX_SAFE_INTEGER`.
- Matches: house vs house only — no scores, start time or playing area. `scheduledAt` holds the match day (Kolkata midnight). A completed match needs a winner.
- Category and round are fixed options in code (`src/lib/utils.ts`): category `mens | womens`, round `qualifier | semi-final | final`, both optional. No category/round collections.
- Passwords: at least 6 characters (admins and Super Admin). The Super Admin sets Branch Admin passwords directly; no temporary passwords or forced change.
- Match statuses: `upcoming | ongoing | completed | postponed | cancelled`. Event publication: `draft | published`; lifecycle: `upcoming | ongoing | completed` (manual).
- Draft events and all their children/media: 404 for anonymous users on pages, APIs and media.
- Errors: 400 validation, 401 unauthenticated, 403 out of scope, 404 not found/hidden, 409 conflict (stale revision, idempotency mismatch, blocked delete), 500 generic (no internals).
- No WebSockets, polling, Redis, Express, microservices. Refresh/navigation shows committed data.
- Never commit secrets or default passwords; `.env.example` only.
- Brand: `brand/tokens.css`, "floodlit night stadium" (logo navy fields, cobalt actions, signal ice-blue owns every live state). Never use yellow, red or green in UI; the logo `brand/hexaverse-logo.png` (plus crest-only `public/brand/hexaverse-mark.png`) is used as-is and is the only exception; house colours are admin data. Light porcelain content ground for phones outdoors. Fonts: Big Shoulders (display) + Hanken Grotesk (body) via `next/font`. Motion is CSS-only and off under `prefers-reduced-motion`. UI name is "Hexaverse", never "Hexaverse 3.0".
- Git commits: **no co-author trailers** (user's global rule).
- Upload cap: 4 MB (Vercel function body limit 4.5 MB); types: JPEG, PNG, WebP (magic-byte checked).

## Review Focus

1. Crafted IDs across scopes (house from event B in a match of event A; Branch Admin A hitting `/api/admin/branches/B/...`) → 404/403, never data. Tests in Tasks 6, 12, 17.
2. Double-submit / network retry of points form → exactly one ledger entry. Test in Task 18.
3. Admin edits event dates while a match sits on the removed day → 409 with reason. Test in Task 11.
4. Slug edit after publication → rejected; display-name edit still works and old links resolve. Test in Task 11/12.
5. Unpublish while visitor has image URL open → next fetch 404 with `Cache-Control: private, no-store`. Test in Task 13.

---

## File Structure

```text
src/
  lib/env.ts            zod-parsed env (server only)
  lib/db.ts             cached mongoose connection
  lib/errors.ts         AppError + route() wrapper (status mapping, Origin check)
  lib/time.ts           toKolkataDate(date) -> 'YYYY-MM-DD'
  lib/ratelimit.ts      Mongo TTL rate limiter
  lib/cloudinary.ts     configured SDK + signedUrl()
  models/*.ts           one file per collection (§9) + rateLimits
  auth.ts               Auth.js config (credentials)
  services/
    guard.ts            requireActor, assertBranch, guardEvent, guardBranch
    users.ts branches.ts events.ts houses.ts sports.ts
    matches.ts points.ts announcements.ts media.ts deletion.ts public.ts
  app/(public)/...      §10 public routes
  app/admin/...  app/super-admin/...   thin pages over components/admin/*
  app/api/...           §11 route handlers (thin)
  components/admin/event/*   shared section components for both admin roles
  components/public/*
scripts/ setup-super-admin.mts, export-logs.mts, delete-expired-logs.mts, resume-deletions.mts, seed-demo.mts
tests/ helpers/db.ts, services/*.test.ts
e2e/*.spec.ts   k6/*.js   docs/*.md
```

---

## Phase 1 — Foundation (exit: protected routes + tested role/data isolation)

### Task 1: Scaffold

**Files:** Create: project via `create-next-app`, `vitest.config.ts`, `tests/helpers/db.ts`, `.env.example`, `.gitignore`

**Interfaces:** Produces: `startTestDb(): Promise<void>`, `stopTestDb()`, `clearTestDb()` in `tests/helpers/db.ts` (MongoMemoryReplSet, 1 member, sets `process.env.MONGODB_URI`).

- [x] **Step 1:** `git init`; `npx create-next-app@latest . --ts --tailwind --eslint --app --src-dir --import-alias "@/*"`
- [x] **Step 2:** Install: `mongoose next-auth@beta bcryptjs zod react-hook-form @hookform/resolvers cloudinary lucide-react`; dev: `vitest mongodb-memory-server @playwright/test`. `npx shadcn@latest init`.
- [x] **Step 3:** Write `tests/smoke.test.ts`: starts test DB, runs `mongoose.connection.transaction(async s => Model.create([{}], {session: s}))`, asserts 1 doc. (Proves transactions work — §14 Phase 1.)
- [x] **Step 4:** Run `npx vitest run` → PASS. `npm run lint && npm run build` → success.
- [x] **Step 5:** `.env.example`: `MONGODB_URI= AUTH_SECRET= CLOUDINARY_CLOUD_NAME= CLOUDINARY_API_KEY= CLOUDINARY_API_SECRET= APP_ORIGIN=`. Commit `chore: scaffold`.

### Task 2: Env + DB connection

**Files:** Create `src/lib/env.ts`, `src/lib/db.ts`; Test `tests/lib/db.test.ts`

**Interfaces:** Produces `env` (typed), `connectDb(): Promise<typeof mongoose>`.

- [x] **Step 1:** Test: `Promise.all([connectDb(), connectDb(), connectDb()])` → all resolve to same instance and `mongoose.connections.length === 1`.
- [x] **Step 2:** Run → FAIL.
- [x] **Step 3:** Implement: cache promise on `globalThis.__mongoose`; options `{ maxPoolSize: 10, minPoolSize: 0, serverSelectionTimeoutMS: 5000, waitQueueTimeoutMS: 5000 }` (`// ponytail: pool sizes are starting values, tune after k6 (Task 28)`). `env.ts` parses with zod, throws on missing; import `server-only`.
- [x] **Step 4:** Run → PASS. Commit `feat: cached db connection`.

### Task 3: Models + indexes

**Files:** Create `src/models/{User,Branch,Event,House,Sport,Match,PointTransaction,Announcement,Media,LogArchive,RateLimit}.ts`; Test `tests/models/indexes.test.ts`

**Interfaces:** Produces Mongoose models with §9 fields plus these decisions:
- `Branch`, `Event`: `deletionState: 'active'|'deleting'` (default active), `guardVersion: number` (default 0).
- `Event`: `firstPublishedAt: Date|null`, `pointsSequence: number` (default 0), `startDate`/`endDate: string`.
- `User`: `role: 'super_admin'|'branch_admin'`, `sessionVersion`; no temporary-password fields.
- `Match`: `revision: number` default 0; `category`/`round` string enums (nullable); no scores or playing area.
- `PointTransaction`: `adminId`, `adminName` (historical actor id survives deletion).
- `Media`: `pendingDeletion: boolean`.
- `RateLimit`: `{ key (unique), count, expiresAt }` TTL index `expireAfterSeconds: 0`.
- Indexes exactly as §9 list.

- [x] **Step 1:** Test: after `Promise.all(models.map(m => m.syncIndexes()))`, inserting two branches with same slug throws code 11000; same house slug in two different events succeeds; same house slug in one event throws.
- [x] **Step 2:** Run → FAIL. **Step 3:** Implement models (`timestamps: true`; reuse `mongoose.models.X ??` pattern for HMR). **Step 4:** Run → PASS. **Step 5:** Commit `feat: models and indexes`.

### Task 4: Errors + route wrapper + time helper

**Files:** Create `src/lib/errors.ts`, `src/lib/time.ts`; Test `tests/lib/errors.test.ts`, `tests/lib/time.test.ts`

**Interfaces:** Produces
- `class AppError extends Error { constructor(status: 400|401|403|404|409, message: string) }`
- `route(handler: (req: Request, ctx) => Promise<unknown>): (req, ctx) => Promise<Response>` — JSON-encodes result; maps `AppError`→its status, `ZodError`→400 with `issues`, Mongo 11000→409, else 500 `{error:'Internal error'}` + `console.error`. For non-GET: reject 403 if `Origin` header ≠ `env.APP_ORIGIN` (CSRF).
- `toKolkataDate(d: Date): string` via `Intl.DateTimeFormat('en-CA', {timeZone:'Asia/Kolkata'})`.

- [x] **Step 1:** Tests: `toKolkataDate(new Date('2026-03-01T19:00:00Z')) === '2026-03-02'`; wrapper returns 400 for ZodError, 409 for `{code:11000}`, 500 body without stack, 403 for POST with `Origin: https://evil.test`.
- [x] **Step 2–4:** FAIL → implement → PASS. **Step 5:** Commit.

### Task 5: Authentication

**Files:** Create `src/auth.ts`, `src/app/api/auth/[...nextauth]/route.ts`, `src/lib/ratelimit.ts`, `src/services/users.ts` (auth part), `src/app/admin/login/page.tsx`, `src/app/admin/change-password/page.tsx`, `scripts/setup-super-admin.ts`; Test `tests/services/auth.test.ts`

**Interfaces:** Produces
- `verifyLogin(email, password, ip): Promise<{id, sessionVersion}>` — throws 401 generic (wrong password, unknown or inactive user).
- `hit(key: string, limit: number, windowSec: number): Promise<void>` throws 429-style `AppError` (add 429 to AppError union). Login: `login:${email}` 5/900s and `login-ip:${ip}` 20/900s.
- `changePassword(userId, current, next)`: min length 6, bcrypt cost 12, `sessionVersion++`, limited `hit('pwchange:'+userId, 5, 900)`.
- JWT carries `{ uid, sv }` only. Cookies: Auth.js defaults (HttpOnly, Secure in prod, SameSite=Lax).
- `scripts/setup-super-admin.ts`: reads email/name from argv, password prompted from stdin, refuses if any super admin exists (one-time).

- [x] **Step 1:** Tests: correct password ok; wrong → 401; 6th attempt in window → 429 even with right password; inactive user → 401; changePassword bumps `sessionVersion`.
- [x] **Step 2–4:** FAIL → implement → PASS.
- [x] **Step 5:** Login page: email/password form (RHF+zod), generic error. Commit `feat: admin auth`.

### Task 6: Authorization guards

**Files:** Create `src/services/guard.ts`, `src/proxy.ts` (Next 16 name for middleware; only redirect unauthenticated `/admin/*`, `/super-admin/*` to login — not the security boundary); Test `tests/services/guard.test.ts`

**Interfaces:** Produces
- `type Actor = { id: string; name: string; role: 'super_admin'|'branch_admin'; branchId: string|null }`
- `requireActor(): Promise<Actor>` — reads Auth.js session, loads user lean; 401 if missing/inactive/`sv !== sessionVersion`/branch admin whose branch is `deleting`.
- `requireSuperAdmin(): Promise<Actor>`
- `assertBranch(actor, branchId): void` — 403 unless super admin or `actor.branchId === branchId`.
- `guardEvent(branchId, eventId, session): Promise<EventDoc>` — `findOneAndUpdate({_id: eventId, branchId, deletionState:'active'}, {$inc:{guardVersion:1}}, {session, new:true})`; null → 404. `// ponytail: serializes all writes per event; fine at college write volume`
- `guardBranch(branchId, session)` — same on Branch.
- `withTx<T>(fn: (s: ClientSession) => Promise<T>): Promise<T>` = `mongoose.connection.transaction`.
- For unit tests `requireActor` takes an injectable `getSession` default param.

- [x] **Step 1:** Tests: branch admin A `assertBranch(A, B)` → 403; deactivated user → 401; bumped sessionVersion → 401; reassigned admin (branchId changed + sv bump) → 401; `guardEvent(branchB, eventOfA)` → 404; `guardEvent` on deleting event → 404.
- [x] **Step 2–4:** FAIL → implement → PASS. **Step 5:** Commit `feat: rbac guards`.

### Task 7: Phase-1 gate (manual)

- [ ] Confirm: Atlas tier supports transactions (run smoke test against Atlas dev cluster); Vercel plan eligibility for college use; k6 load-test permission; Cloudinary plan supports authenticated raw delivery. Record in `docs/hosting-checks.md`. Commit.

---

## Phase 2 — Super Admin (exit: branches created, multiple admins, each locked to one branch)

### Task 8: Branch service + API

**Files:** `src/services/branches.ts`, `src/app/api/admin/branches/route.ts`, `.../[branchId]/route.ts`; Test `tests/services/branches.test.ts`

**Interfaces:** `branchInput = z.object({ name: z.string().trim().min(1).max(100), slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/).max(60), description: z.string().max(2000).optional(), logoMediaId: z.string().optional() })`; `createBranch(actor, input)`, `updateBranch(actor, id, patch)` (slug immutable — branches are public on creation), `listBranches(actor)`. Delete wired in Task 14.

- [x] Tests: non-super-admin → 403; duplicate slug → 409; patch with `slug` → 400 "slug cannot change". FAIL → implement → PASS → commit.

### Task 9: Admin accounts

**Files:** `src/services/users.ts` (management), `src/app/api/admin/users/route.ts`, `[id]/route.ts`, `[id]/password/route.ts` (sets a new password); Test `tests/services/users.test.ts`

**Interfaces:** `createBranchAdmin(actor, {name,email,branchId,password}) -> {user}`; `setPassword(actor, id, {password})`; `updateAdmin(actor, id, {active?, branchId?, name?})`. The Super Admin types the password (min 6); no temporary passwords. Set password/deactivate/reassign → `sessionVersion++`. Super-admin-only. `passwordHash` never returned (`select: false`). Sensitive-action limit: `hit('reset:'+actor.id, 10, 3600)`.

- [x] Tests: two admins same branch OK; admin requires existing active branch; set password bumps sv and the new password logs in; password under 6 chars → 400; response JSON contains no `passwordHash`. FAIL → implement → PASS → commit.

### Task 10: 🎨 Admin shell + Super Admin UI

**Files:** `src/components/admin/{Shell,ScopeBar,ConfirmDialog,FormField}.tsx`, `src/app/super-admin/{dashboard,branches,branches/new,branches/[branchId],admins}/page.tsx`

- [x] **Step 1:** Run `impeccable:impeccable` to set the admin design direction (neutral tokens; brand kit pending). Install shadcn components needed (button, input, form, table, dialog, select, badge, sonner).
- [x] **Step 2:** Build pages: overview counts, branch list/create/edit, admins list (first, add form beside it)/create with password/set password/deactivate/reassign. `ScopeBar` always shows current branch/event (§7).
- [x] **Step 3:** Playwright `e2e/super-admin.spec.ts`: login super admin → create branch → create admin with a password → logout → login as that admin → lands on `/admin/dashboard`. Run `npx playwright test e2e/super-admin.spec.ts` → PASS. Commit.

---

## Phase 3 — Event & master data (exit: complete independent event setup)

### Task 11: Events

**Files:** `src/services/events.ts`, `src/app/api/admin/branches/[branchId]/events/route.ts`, `[eventId]/route.ts`; Test `tests/services/events.test.ts`

**Interfaces:** `createEvent(actor, branchId, input)`, `updateEvent(actor, branchId, eventId, patch)`, `listEvents(actor, branchId)`, `getEventForAdmin(actor, branchId, eventId)`. Rules: `endDate >= startDate`; slug unique per branch; slug change 400 if `firstPublishedAt`; first publish sets `firstPublishedAt`; date edit rejected 409 if any match has `toKolkataDate(scheduledAt)` outside new window (message names count); all writes via `withTx` + `guardBranch`.

- [x] Tests: end<start → 400; Branch Admin of other branch → 403; publish then slug edit → 400, name edit → OK; date shrink excluding a match → 409; publication and lifecycle change independently. FAIL → implement → PASS → commit.

### Task 12: Houses, sports

**Files:** `src/services/{houses,sports}.ts`, matching `api/admin/.../[eventId]/{houses,sports}/route.ts` + `[id]/route.ts`; Tests per service

**Interfaces:** CRUD `create/update/remove/list` with signature `(actor, branchId, eventId, ...)`. Decisions:
- `createHouse`: inside tx, `ev = guardEvent(...)`, `$inc pointsSequence`, house gets `totalPoints:0, pointsReachedOrder: ev.pointsSequence, pointsReachedAt: now`; optional `logoMediaId` accepted on create (checked with `assertMedia`).
- House/sport slug editable only while `event.firstPublishedAt == null`.
- Categories and rounds are not records (fixed options on the match, Task 17).
- `remove*` → 409 with reason when referenced: house by matches or pointTransactions; sport by matches. Check inside the same tx after `guardEvent`.
- Every referenced id is looked up with `{_id, eventId}` → 404 otherwise.

- [x] Tests: new house sequence > previous house's; logo (on create or edit) must be media of this event; delete sport with a match → 409; delete house with ledger history → 409. FAIL → implement → PASS → commit.

### Task 13: Media

**Files:** `src/lib/cloudinary.ts`, `src/services/media.ts`, `src/app/api/admin/branches/[branchId]/media/route.ts`, `src/app/api/public/media/[id]/route.ts`; Test `tests/services/media.test.ts` (Cloudinary module mocked via `vi.mock`)

**Interfaces:**
- `uploadImage(actor, branchId, eventId|null, file: File): Promise<{id}>` — size ≤ 4 MB, magic bytes JPEG/PNG/WebP, upload `type:'authenticated'` via `upload_stream`, store Media doc.
- `canServeMedia(mediaId, actor|null): Promise<{publicId}|null>` — branch media: branch active; event media: event published & active, or actor in scope.
- Media route: `?w=` ∈ {320, 640, 1280} (default 640), signed URL `{type:'authenticated', sign_url:true, width:w, crop:'limit', fetch_format:'auto', quality:'auto'}`, `fetch` and stream body; headers `Cache-Control: private, no-store`. 404 when not servable. Use `<img>` / `next/image unoptimized` for these.

- [x] Tests: 5 MB → 400; PNG renamed with `.exe` content → 400; draft event media anonymous → null; published → ok; unpublish → null again; branch admin B uploading to branch A → 403. FAIL → implement → PASS → commit.

### Task 14: Deletion cascades

**Files:** `src/services/deletion.ts`, DELETE handlers in branch/event routes; Test `tests/services/deletion.test.ts`

**Interfaces:** `deleteEvent(actor, branchId, eventId)`, `deleteBranch(actor, branchId)` (super admin), `resumeDeletions(): Promise<void>` (operator script entry). Algorithm:
1. Tx: mark parent `deletionState:'deleting'` (+`guardVersion` inc). For branch: same tx marks all its events deleting and deactivates its admins with `sessionVersion++`.
2. Batches of 500 per child collection: `deleteMany({ eventId, _id: {$in: batchIds} })`.
3. Media: set `pendingDeletion`, call Cloudinary `destroy`, delete doc only on success; failures stay for `resumeDeletions`.
4. Delete parent last (only if no media left).

- [x] Tests: event deletion removes houses/matches/points/announcements of that event only; concurrent `createHouse` racing `deleteEvent` → either house deleted or 404, never orphan (run both with `Promise.allSettled`, then assert `House.countDocuments({eventId}) === 0`); Cloudinary destroy failing → parent kept, `resumeDeletions` finishes it; deleted branch's admin → `requireActor` 401. FAIL → implement → PASS → commit.

### Task 15: 🎨 Admin event workspace (shared by both roles)

**Files:** `src/components/admin/event/{EventArea,EventForm,MasterSections,RecordSection,ImageUpload}.tsx` (houses + sports in `MasterSections`); pages `src/app/admin/(branch)/{dashboard,events/[[...rest]]}/page.tsx` and `src/app/super-admin/branches/[branchId]/events/[[...rest]]/page.tsx` rendering the same components.

- [x] Use `impeccable:impeccable` for layout. Every form: zod resolver, inline errors, saving/saved state, server 400/409 message shown. Destructive actions use `ConfirmDialog` naming the target and consequences (§5.10).
- [x] Playwright: branch admin creates event, 2 houses, sport, publishes. PASS → commit.

### Task 16: Log archive scripts

**Files:** `scripts/export-logs.ts`, `scripts/delete-expired-logs.ts`, `docs/log-archives.md`

**Interfaces:** `export-logs <file>`: reads exported Vercel log file, redacts (`/(password|token|secret|authorization|cookie)\S*/gi`, emails), uploads as `resource_type:'raw', type:'authenticated'`, creates `LogArchive` with `expiresAt = now + 30d`. `delete-expired-logs`: destroys expired archives.

- [x] Test `tests/scripts/redact.test.ts`: `redact('password=abc a@b.com')` contains neither `abc` nor `a@b.com`. PASS → commit.

---

## Phase 4 — Competition (exit: admin runs full house-vs-house competition)

### Task 17: Matches

**Files:** `src/services/matches.ts`, `api/admin/.../matches/route.ts`, `[id]/route.ts`; Test `tests/services/matches.test.ts`

**Interfaces:** `createMatch(actor, branchId, eventId, input)`, `updateMatch(actor, branchId, eventId, matchId, patch & {revision:number})`, `listMatchesAdmin(...filters)`. Validation of the **resulting** record (`validateMatch(m, refs)`):
- house1 ≠ house2, both in event; sport in event; category ∈ `mens|womens`, round ∈ `qualifier|semi-final|final` (or null).
- `toKolkataDate(scheduledAt)` within event dates (else 400 "extend event dates first").
- `completed` ⇒ winner ∈ {house1, house2}. Winner never inferred.
- non-completed status from completed ⇒ winner cleared.
- Update: `findOneAndUpdate({_id, eventId, revision}, {$set: next, $inc:{revision:1}})` in tx with `guardEvent`; null ⇒ 409 "Match changed — reload".
- Never touches points.

- [x] Tests: same house twice → 400; house from other event → 404; complete without winner → 400; winner not in match → 400; unknown category → 400; stale revision → 409; reopen clears winner; completing does not change any `totalPoints`; match with no category/round valid. FAIL → implement → PASS → commit.

### Task 18: Points + leaderboard

**Files:** `src/services/points.ts`, `api/admin/.../points/route.ts`; Test `tests/services/points.test.ts`

**Interfaces:** `postPoints(actor, branchId, eventId, {houseId, amount, reason, requestId}) -> Receipt`, `listPoints(actor, branchId, eventId, {page})` (50/page), `getLeaderboard(eventId) -> {rank, house}[]`.

Algorithm (one `withTx`):
```text
existing = PointTransaction.findOne({eventId, requestId})
if existing: same adminId+houseId+amount+reason ? return receipt : 409 (no receipt body)
ev = guardEvent + $inc pointsSequence (one update)
house = findOneAndUpdate(
  {_id: houseId, eventId, totalPoints: {$gte: -amount, $lte: MAX_SAFE_INTEGER - amount}},
  {$inc:{totalPoints: amount}, $set:{pointsReachedOrder: ev.pointsSequence, pointsReachedAt: now}})
null ⇒ house exists ? 400 "would go negative/overflow" : 404
create PointTransaction{..., balanceAfter, pointsReachedOrder, adminName}
```
Leaderboard: `House.find({eventId}).sort({totalPoints:-1, pointsReachedOrder:1, _id:1}).select(public fields).lean()`, rank = index+1.

- [x] Tests (spec values): Red +100 → 100, −20 → 80, −90 → 400 and balance 80; amount 0 → 400; empty reason → 400; Red reaches 100 then Blue reaches 100 → Red rank 1; Blue +20 → Blue rank 1; Red leaves 100 and returns → ranks behind a house that sat at 100 earlier; replay same requestId → same receipt, one ledger row; same requestId different amount → 409, balance unchanged; 10 concurrent −30 on balance 100 → final ≥ 0 and ledger sum = balance. FAIL → implement → PASS → commit.

### Task 19: Announcements

**Files:** `src/services/announcements.ts`, routes; Test `tests/services/announcements.test.ts`

**Interfaces:** CRUD `(actor, branchId, eventId, ...)`; fields title ≤ 200, message ≤ 5000 (plain text, rendered as text — no HTML), optional `displayOrder`. List order: `displayOrder` asc (nulls last), then `createdAt` desc.

- [x] Tests: scoped to event; other branch → 403; ordering as above. PASS → commit.

### Task 20: 🎨 Admin competition UI

**Files:** `src/components/admin/event/{CompetitionSections,MatchForm,PointsForm}.tsx` (matches, points, announcements)

- [x] `impeccable:impeccable` pass. MatchForm: houses, sport, category/round selects, date (`type="date"` within event dates), status, winner; sends `revision`; on 409 shows "reload" action. PointsSection: add/deduct toggle, required reason, `requestId = crypto.randomUUID()` generated once per form open (reused on retry), ledger table paginated.
- [x] Playwright: schedule match, complete with winner, add/deduct points, leaderboard order updates. PASS → commit.

---

## Phase 5 — Public website (exit: visitors browse/share published info without login)

### Task 21: Public read service

**Files:** `src/services/public.ts`; Test `tests/services/public.test.ts`

**Interfaces:** `listPublicBranches()`, `getPublicBranch(slug)`, `getPublicEvent(branchSlug, eventSlug)` (published & active only, else `notFound`), `listPublicMatches(event, filters: {sport?, category?, round?, date?, house?, status?, page?})` (50/page, indexed query), `getPublicMatch(event, id)`, `listPublicHouses/Sports(event)`, `getPublicHouse/Sport(event, slug)`, `listPublicAnnouncements(event)`. All lean + projection of public fields only (no `adminId`, `guardVersion`, etc.). Invalid ObjectId → notFound.

- [x] Tests: draft event → null; match id from another event under this event's slug → null; projection lacks `adminId`; filters combine. PASS → commit.

### Task 22: 🎨 Public pages

**Files:** `src/app/(public)/page.tsx`, `branches/page.tsx`, `branches/[branchSlug]/page.tsx`, `branches/[branchSlug]/[eventSlug]/{page,layout}.tsx` + `matches`, `matches/[matchId]`, `leaderboard`, `houses`, `houses/[houseSlug]`, `sports`, `sports/[sportSlug]`, `announcements`, `guidelines`; `error.tsx` (no `loading.tsx`: a Suspense boundary streams HTTP 200 before `notFound()`, so draft URLs would not 404; the event tabs show a pending bar instead); `src/components/public/{MatchFilters,MatchCard,AnnouncementTicker,LeaderboardTable}.tsx`

- [x] `impeccable:impeccable` for the public direction (mobile-first, neutral tokens). Pages are Server Components with `export const dynamic = 'force-dynamic'` for now (uncached reads; caching in Task 25).
- [x] MatchFilters: plain `<form method="get">` with `<select>`s → URL query params (native, works without JS); "All" options + clear link.
- [x] AnnouncementTicker: CSS animation, pause `<button aria-pressed>`, `@media (prefers-reduced-motion: reduce)` → static; full list in section page.
- [x] House colours always paired with name text. Rules/guidelines rendered as plain text with `whitespace-pre-wrap`.
- [x] Commit.

### Task 23: Public E2E + freshness

**Files:** `e2e/public.spec.ts`, `e2e/freshness.spec.ts`, `e2e/seed.ts`, `scripts/seed-demo.mts` (demo data for local runs)

- [x] Tests: anonymous browse home→branch→event→matches→match (direct URL works); filters persist in URL; draft event URL 404 and absent from branch page; completed event visible; mismatched `/branches/a/eventOfB` 404; separate context: load leaderboard, admin posts points, reload → new order; admin unpublishes → reload 404 and media URL 404. PASS → commit.

---

## Phase 6 — Branding, caching, polish (exit: consistent branding, usable mobile/desktop)

### Task 24: 🎨 Brand kit + redesign

- [x] Copy `brand/` assets to `public/brand/` (transparent logo with glow + crest-only mark); import `brand/tokens.css` into `globals.css` and map to Tailwind `@theme`; fonts Big Shoulders + Hanken Grotesk.
- [x] Public: hero home with crest, branch cards, scoreboard-style match cards and match page, standings with point bars, house tiles. CSS-only motion (entrance, list deal-in, live ping, tab ink, standings bars), off under reduced motion.
- [x] Admin: branch control-room dashboard (live counts, shortcuts to update results, award points, post news); event tabs grouped "During the fest" / "Setup"; draft banner; sticky save bar on settings; Super Admin overview with stat tiles and branch cards.
- [x] Write `DESIGN.md` from the shipped design.

### Task 25: Public caching + invalidation

**Files:** `src/services/public.ts`, `src/lib/invalidate.ts`, `src/lib/errors.ts` (`route()` purges after every successful admin write); Test `tests/lib/invalidate.test.ts`

**As built:** Next 16 keeps `cacheComponents` off here, so `cacheTag` is unavailable; public reads use `unstable_cache` (shared across Vercel instances) with tags `public` (branches, branch pages, event lookup) and `event:{id}` (everything inside an event). The purge lives in one place, `route()`, mapping the write URL to tags; 4xx rejections never purge. 5-minute safety TTL for out-of-band writes.

**Interfaces:** Tags: `branches`, `branch:{branchId}`, `event:{eventId}`. `invalidate(...tags)` uses the installed Next.js immediate-expiration API (`revalidateTag(tag, {expire: 0})` in Route Handlers); called **after** tx commit; failure → `console.error` and rethrow 500 so admin sees it. Event-level tag is the granularity (`// ponytail: per-event purge; finer tags only if k6 shows need`). Slug changes are blocked post-publish, so no old-path purge needed except deletions (purge `branch:` + `branches`).

- [x] Tests: route purges the right tags (spy); `E2E_PROD=1 npx playwright test` (production build, cache on) → PASS. Commit.

### Task 26: Polish

- [x] `impeccable:impeccable` audit: responsive at 360/768/1280, keyboard nav, contrast, focus states, empty/loading/error states on every list, image `width/height` reserved, `loading="lazy"` off-screen, `srcset` via media route `w=`. Check public bundle has no admin/RHF code (`next build` output). Commit.

---

## Phase 7 — Testing, docs, deployment (exit: §15 acceptance passes, pilot usable)

### Task 27: Security + concurrency suite

**Files:** `tests/security/isolation.test.ts`

- [x] For every admin route family: Branch Admin A against branch B ids → 403/404 and no body data; mismatched child ids → 404; unauthenticated → 401; cross-origin POST → 403. Two admins same match revision → second 409. Run full `npx vitest run` + `npx playwright test` → all PASS. Commit.

### Task 28: k6 load tests

**Files:** `k6/public-browse.js`, `k6/refresh-burst.js`, `k6/admin-writes.js`, `docs/load-test-results.md`

- [x] Scenarios per §13.4: ramp 50→100→350 (hold 10m)→500 (hold 10m); think time 15s; cross-branch and single-event mixes; refresh burst of 350 after a points post; occasional admin writes. Thresholds: `http_req_duration{p(95)}<1000`, `http_req_failed<0.01`.
- [ ] Run against staging (authorized), record p50/p95/p99, errors, cache hits, Atlas ops/connections; tune pool/caching; rerun until thresholds pass. Commit results.

### Task 29: Docs + deploy

**Files:** `README.md`, `docs/deployment.md`, `docs/admin-guide.md`, `docs/backup-restore.md`

- [x] Docs: setup, env, `setup-super-admin`, deploy (Vercel region near Atlas Mumbai), backup (`mongodump` + Cloudinary asset list), restore drill steps, log export/retention.
- [ ] Restore drill: restore one event + media to isolated DB, reconcile `sum(pointTransactions.amount) === house.totalPoints` per house (`scripts/reconcile.mts`, written; drill itself pending Atlas access), record recovery time. 
- [ ] Deploy production, seed super admin, create pilot event. Walk §15 checklist and tick each. Commit.

---

## Pending inputs (blockers)

- Hosting account/budget, deployment owner, recovery targets → Tasks 7, 28, 29.
