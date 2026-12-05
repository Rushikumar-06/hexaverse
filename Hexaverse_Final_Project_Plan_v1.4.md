# Hexaverse — Final Project Plan v1.4

Sports Event Management Platform

## 1. Project Overview

Hexaverse is a centralized sports event management platform for a college with multiple branches. Each branch can organize multiple sports events, independently manage houses and competitions, publish match schedules and results, and maintain a house leaderboard.

The platform consists of a public website, a Branch Admin dashboard, and a Super Admin dashboard. Students and spectators can view published information without logging in. Only authorized administrators can create, modify or delete data.

The platform should be designed for approximately 11-25 branches and 100-500 simultaneous visitors. Free-tier infrastructure is preferred. The development deadline has not yet been decided.

## 2. Project Objectives

- Provide a central website for sports events across all branches.
- Keep each branch's and each event's data independent.
- Allow administrators to create sports, houses, categories and rounds dynamically, without requiring code changes.
- Make match schedules, start times, playing areas, scores, results, announcements and leaderboards accessible to everyone.
- Enable manual management of scores and leaderboard points, with automatic ranking and refresh-based public updates.
- Provide secure, simple administrative tools and shareable public URLs.
- Support future events without rebuilding the website.

## 3. Platform Hierarchy And Data Isolation

```text
Hexaverse
  |-- Branch A
  |     |-- Event A1
  |     |     |-- Houses
  |     |     |-- Sports, categories and rounds
  |     |     |-- Matches and scores
  |     |     |-- Leaderboard and points history
  |     |     |-- Announcements
  |     |-- Event A2 (independent data)
  |-- Branch B
        |-- Event B1 (independent data)
        |-- Event B2 (independent data)
```

Every event has its own houses, sports, categories, rounds, matches, points and announcements. No house balance, score, sport entry or announcement is automatically carried over to another event or branch.

Use one MongoDB database with branch- and event-scoped records and server-side authorization. Separate databases for each branch are not required. Data isolation must be enforced on every applicable read and write, not merely by filtering the frontend.

## 4. User Roles And Permissions

### 4.1 Super Admin

- Access and manage all branches and their events.
- Create, edit and permanently delete branches.
- Create and manage Branch Admin accounts.
- Assign each Branch Admin to exactly one branch.
- Allow multiple Branch Admins within a single branch.
- Reset Branch Admin passwords and revoke access when necessary.
- Access the full management workspace of any branch.
- Perform all event, house, sport, match, points and announcement management operations across branches.

### 4.2 Branch Admin

- Access only the assigned branch's administrative workspace.
- Create and manage multiple events under that branch.
- Create, edit and delete event-specific houses, sports, categories, rounds, matches and announcements.
- Manage event branding, dates, guidelines and publication status.
- Schedule matches and manually update numerical scores and results.
- Add or deduct leaderboard points with a required reason.
- View the event's points transaction history.
- Cannot create branches, create admin accounts, reset other admins' passwords or modify another branch's data.

### 4.3 Public Visitors (Not An Authenticated Role)

- View all public branches and published events.
- View houses, sports, schedules, scores, winners, leaderboards, announcements and event guidelines.
- Filter matches and share event or match links.
- No registration, account, login or editing access.

## 5. Functional Requirements

### 5.1 Branch Management

Super Admin can create and manage branches and assign admins.
Proposed fields: name, unique URL slug, optional description and logo. The public homepage lists all branches. Selecting a branch displays its published events. Branches with no published events can display a clear empty state.

### 5.2 Event Management

Every branch can create any number of sports events, with no hardcoded application-level limit. Events can run on one day or multiple days.

Fields:
- Event name and URL slug (unique within the branch)
- Description, banner, rules and guidelines
- Start date and end date
- Publication state: Draft / Published
- Lifecycle: Upcoming / Ongoing / Completed

Draft events and all associated data must be hidden from the public, including direct URLs and APIs. Published completed events remain publicly accessible as historical records. Administrators may edit existing events and manage publication independently of lifecycle.

Admins set lifecycle manually. Dates are inclusive college-local calendar dates (Asia/Kolkata). Require end date on or after start date. To move a match outside the event window, extend the event dates first. Reject date edits that would exclude a scheduled match. Freeze branch slugs once public and event, house and sport slugs after their first public appearance so renaming a display label preserves shared links.

### 5.3 House Management

Houses are created separately for each event. Competitions use a house versus house format; houses internally choose their participants.

Fields: house name, event-scoped slug, logo, colour and description. Every new house starts with zero leaderboard points. There are no participant accounts, rosters, team registrations or captain profiles.

### 5.4 Sports Management

Admins can create any sport, including sports not initially anticipated.
Fields: sport name, event-scoped slug, image, description and rules. Categories are associated with sports (for example, Men's, Women's or Mixed), and are dynamically created by admins rather than hardcoded. The same house represents itself across all applicable categories. Sport pages display their associated competitions and matches.

### 5.5 Category And Round Management

Admins can create, edit and delete custom categories and match rounds for each event/competition. Examples include Qualifier, Semi-final and Final, but none are mandatory. No fixed progression or automatic fixture generation is required. Proposed: an optional display order for rounds, to keep match listings understandable.

### 5.6 Match Management

Matches are created and scheduled manually by an admin. Every match must involve exactly two distinct houses belonging to the same event. Multiple matches may run simultaneously.

Fields:
- Branch and event references
- Required sport and optional category and round. Both must belong to the selected sport. A category-specific round requires its matching category.
- House 1 and House 2
- Match date and start time
- Playing area (free-text input, e.g. Court 1, Ground 2, Block B)
- House 1 score and House 2 score (numerical, initially unset)
- Winning house (manually selected; required for completed matches)
- Match status: Upcoming / Ongoing / Completed / Postponed / Cancelled

The system must support rescheduling by editing the date, start time or playing area. All statuses appear in the public matches list and can be filtered. No match end time, court-conflict checks, venue map or playing-area directory is required. No automatic brackets or advancement.

### 5.7 Score And Result Management

- Admins manually enter and periodically update numerical scores.
- Admins manually select exactly one of the two participating houses as the winner and mark matches completed. A completed match requires both final numerical scores and a winner.
- The winning house and scores appear on the public matches listing and individual match page.
- Completed results remain editable by authorized admins.
- Match results do not automatically award leaderboard points.
- Public pages show the latest committed data on refresh or a new navigation. No WebSockets, polling, automatic client refresh or real-time push is required.
- Scores use numeric values, not complex sport-specific score strings. Proposed validation: finite, non-negative numbers; unset differs from zero.
- Draws are not allowed. A match may have equal scores while ongoing, but cannot be completed without a decisive winner. Reject equal final scores; if a sport needs a separate tie-break, record the decisive final numerical scores. Never infer the winner from scores alone, because different sports may have different scoring conventions. Upcoming, ongoing, postponed and cancelled matches may have no winner.

Save both scores, winner and status together when finalizing or correcting a result. Every match edit must supply the revision the admin opened. Validate the complete resulting record and update only if that revision still matches. Return HTTP 409 on a stale edit and let the admin reload the current record. Clear the winner when reopening a completed match.

### 5.8 Leaderboard And Points Management

Every event has an independent house leaderboard. No cumulative branch-wide or cross-branch leaderboard is required.

- Start each house with zero points.
- Admins can add or deduct points manually.
- Every points transaction requires a reason.
- Retain points transaction history with amount, direction, house, reason, timestamp and the acting admin reference where available.
- A house's total must never become negative.
- A match win does not automatically change leaderboard points.
- Automatically recompute leaderboard order whenever points are successfully added or deducted; no manual ranking edits are required. The public leaderboard shows the new order when visitors refresh or navigate to it, not through live updates.
- Corrections should use a compensating points transaction rather than silently rewriting a prior transaction (implementation choice).

**Example:**

```text
  Red House starts with 0 points.
  Add 100 points: Football final victory. Balance = 100.
  Deduct 20 points: Rule violation. Balance = 80.
  Deduct 90 points: Rejected, as this would result in negative points.
```

**Ranking rules (confirmed):**

1. Sort houses by total points in descending order.
2. If houses have equal points, the house that reached that total first ranks higher.
3. Display distinct sequential ranks (1, 2, 3, ...). Recalculate ranks after every committed points change.
4. Public visitors see the latest ranking after refreshing the page or opening it again. No automatic live refresh is required.

Example: Red reaches 100 points first, then Blue reaches 100. Red is ranked above Blue. If Blue later reaches 120, Blue moves above Red automatically.

Tie-break rule for implementation: reaching a balance means the most recent time a house entered its current points total, whether through an addition or deduction. Leaving a total and returning to it resets its tie-break position. Newly created zero-point houses are ordered by creation order. Record an event-scoped, monotonically increasing sequence for balance changes (including house creation), so simultaneous updates have deterministic ordering. No-op point transactions are rejected.

### 5.9 Announcements

- Announcements are specific to one branch and one event.
- Admins may create, edit and permanently delete announcements.
- Display them in both a scrolling banner and a dedicated section.
- Proposed fields: title, message, created time, updated time and optional pinned/display order.
- Show only announcements from the selected published event.
- Provide a keyboard-accessible pause control and a static announcement list. Honor reduced-motion preferences.

### 5.10 Deletion And History

Deletion is permanent. There is no trash or restore interface. Provide confirmation dialogs for destructive actions. Use deliberate cascading cleanup for deleting an event or branch and its dependent data. Block deletion of a house, sport, category or round referenced by existing matches/points until the admin resolves those references; show the reason. This is a proposed safeguard against orphaned data. A general activity log is not required; points history is required.

Branch deletion includes its assigned admin accounts and sessions, all events, points history and media. Event deletion includes its ledger. Show these consequences and the affected event or branch name in the confirmation. A deleted admin’s actions on retained events remain in their points history with a historical actor identifier. Within a retained event, a house with ledger history must be kept even at zero balance. Block deleting a sport or category with dependent categories or rounds until those children are removed.

For branch and event cascades, mark the parent as deleting first and immediately exclude it from public and admin access. Serialize child writes against that transition using a shared parent write guard in the same transaction. Apply equivalent coordination to reference creation and restricted child deletion. Remove descendants in retryable batches. Persist Cloudinary asset identifiers until external deletion succeeds, retain failed cleanup for operator retry, and remove the parent last.

## 6. Public Website And UI Requirements

| Page / Screen | Purpose |
|---|---|
| Homepage | Display all branches |
| Branch page | Published events for selected branch |
| Event overview | Banner, dates, status, key event info |
| Matches | All matches, scores, results and filters |
| Match details | Shareable individual match information |
| Leaderboard | House standings and numerical points |
| Houses | House logos, colours, names and details |
| House details | House information and relevant matches |
| Sports | All sports within the selected event |
| Sport details | Rules, categories and related matches |
| Announcements | Event-specific announcements |
| Guidelines | Event rules and participation guidelines |

Match filters: sport, category, round, date, house and status. Use an All option and clear filters. Proposed: preserve filters in URL query parameters for navigation and sharing. Display the match date, start time, playing area, houses, scores, status and winner where applicable. Provide appropriate empty, loading, error and not-found states.

The interface must use the existing Hexaverse brand kit once supplied. Design mobile-first, with responsive layouts for desktop and tablet. Use accessible contrast, keyboard navigation, readable typography and text labels in addition to house colours. Do not invent final brand colours or logos before receiving the brand kit.

## 7. Admin Dashboards

### Super Admin Dashboard

- Overview of branches, events and admin accounts
- Branch management
- Branch Admin account creation, assignment, password reset and access management
- Branch selector and full branch/event workspace access

### Branch Admin Dashboard

- Overview of assigned branch and its events
- Event list, event creation, edit, draft and publish actions
- Event settings and branding
- House, sport, category and round management
- Match creation, scheduling, filtering, score and result editing
- Leaderboard management, add/deduct points and transaction history
- Announcement creation, editing and deletion

Reuse the same event management components for both admin roles. Provide a clear indication of the branch and event being edited. All forms must include validation, error feedback and save states.

## 8. Final Technology Stack

Confirmed core technologies:
- Next.js (App Router) and MongoDB

Proposed supporting technologies:
- Language: TypeScript
- UI: React, Tailwind CSS, shadcn/ui
- Icons: Lucide React; optional Motion for animations
- Backend: Next.js Route Handlers and shared server-side services
- Database hosting: MongoDB Atlas
- ODM: Mongoose
- Authentication: Auth.js with admin-only credentials authentication
- Password hashing: bcrypt (or a compatible secure password hasher)
- Authorization: server-side role and scope checks (RBAC)
- Media: Cloudinary for uploaded images and logos (branch/house logos, sport images and event banners); Next.js `public/` for bundled brand assets
- Technical logging: Next.js server/runtime logs via `console.error`, `console.warn` and structured server messages; Cloudinary private raw-file storage for sanitized log archives when required. No general admin activity log. Cloudinary is an archive, not the live logging pipeline.
- Validation: Zod, React Hook Form
- Client-side data fetching: TanStack Query where useful
- Deployment: Vercel, subject to applicable plan eligibility and limits
- Source control: Git and GitHub
- Testing: Vitest (unit/integration), Playwright (end-to-end) and k6 (load testing)

Use compatible stable package versions at implementation time. No separate Express backend, Redis, WebSockets or microservices are required for the initial version.

## 9. System Architecture And Database Design

```text
Public website / Branch Admin / Super Admin
                    |
            Next.js application
                    |
     Server components / API route handlers
                    |
     Authentication / RBAC / validation
                    |
          Server-side data services
                    |
          /                         \
   MongoDB Atlas                 Cloudinary
   (application data)      (images, logos, private log archives)
```

Use server components for public content where practical and client components for interactive forms and filters. Reuse database connections across server requests where the runtime permits.

Media handling: use Cloudinary for editable branch/house logos, sport images and event banners. Bundle fixed brand assets in Next.js `public/` if appropriate. Store Cloudinary asset identifiers and metadata in MongoDB, not image binaries. Authorize upload and deletion server-side, validate content type and file size, use signed uploads and optimize delivery. Store event originals and derivatives with authenticated Cloudinary delivery throughout their lifetime. Serve event images through the application media route, which checks current publication or admin scope on each request and streams the selected size server-side. Keep signed origin URLs server-side. Use private, no-store responses and bypass shared image optimization caches for these images. Unpublishing must deny subsequent anonymous fetches, including requests to previously shared image paths. Files already downloaded are outside the revocation guarantee. Do not rely on an unguessable URL for privacy. Keep Cloudinary credentials server-side.

Technical log storage: use Next.js runtime logs for operational diagnosis. Provide and test a manual operator export of sanitized log batches as private/authenticated Cloudinary raw assets, accessible only to authorized operators. Do not upload secrets or personal data or expose archives publicly. Proposed implementation: batch archives rather than upload each log message; document the export process, retention and deletion policy. No automatic archival schedule or separate logging service is required unless later specified. Verify the chosen Cloudinary plan supports the required restricted raw-file delivery before deployment.

Proposed MongoDB collections and key fields:

```text
users
  _id, name, email (unique), passwordHash, role, branchId (nullable
  only for super admins), active, sessionVersion, mustChangePassword, temporaryPasswordExpiresAt, timestamps

branches
  _id, name, slug (globally unique), description, logo, timestamps

events
  _id, branchId, name, slug, description, banner, rules, guidelines,
  startDate, endDate, publicationState, lifecycleStatus, pointsSequence, timestamps

houses
  _id, branchId, eventId, name, slug, logo, colour, description,
  totalPoints, pointsReachedAt, pointsReachedOrder, timestamps

sports
  _id, branchId, eventId, name, slug, image, description, rules,
  timestamps

categories
  _id, branchId, eventId, sportId, name, timestamps

rounds
  _id, branchId, eventId, sportId, optional categoryId, name,
  optional displayOrder, timestamps

matches
  _id, branchId, eventId, sportId, optional categoryId, optional roundId, revision, house1Id,
  house2Id, scheduledAt, playingArea, house1Score, house2Score,
  winnerHouseId, status, timestamps

pointTransactions
  _id, branchId, eventId, houseId, amount, reason, adminId,
  requestId for idempotency, balanceAfter, pointsReachedOrder, createdAt

announcements
  _id, branchId, eventId, title, message, optional displayOrder,
  timestamps

media
  _id, branchId, optional eventId, cloudinaryPublicId, resourceType,
  deliveryType, contentType, byteSize, originalName, timestamps

logArchives (optional archive metadata; not an admin activity log)
  _id, cloudinaryPublicId, deliveryType, periodStart, periodEnd,
  byteSize, createdAt, expiresAt
```

Image fields in the other collections reference Cloudinary-backed media IDs or bundled static assets. Technical log archives remain private and are never referenced by public event records.

Use MongoDB ObjectId references. Store timestamps consistently; display match times in the college's local timezone (proposed: Asia/Kolkata). Validate event and branch ownership for every reference. Mongoose schema validation alone does not enforce cross-document relationships.

Indexes (initial proposals):
- users: unique email
- branches: unique slug
- events: unique (branchId, slug); (branchId, publicationState, startDate)
- houses and sports: unique (eventId, slug)
- categories and rounds: scoped unique names in their parent contexts
- matches: (eventId, scheduledAt), (eventId, sportId, status), plus additional indexes only after query profiling
- houses: (eventId, totalPoints descending, pointsReachedOrder ascending, _id ascending)
- pointTransactions: (eventId, houseId, createdAt descending); unique (eventId, requestId)
- announcements: (eventId, createdAt descending)

Points consistency:
Maintain a materialized house total for fast leaderboard reads, with pointTransactions as the history/source for reconciliation. Write the transaction record, increment the event pointsSequence, and change the house total, pointsReachedAt and pointsReachedOrder in the same MongoDB transaction. Allocate a sequence for house creation too. Deduct only if the resulting total is non-negative. Require a nonzero amount and an idempotency key. Reuse the same request key on retry. After authorization, return the original receipt for an identical replay by the same admin. For reuse with different details or actor, return HTTP 409 without exposing the receipt. Neither case advances the sequence or changes the balance. Use signed whole-number points within the application’s safe integer range and reject overflow. Verify transaction support on the selected Atlas deployment. Query the leaderboard ordered by totalPoints descending, pointsReachedOrder ascending, then _id ascending as a defensive fallback. Assign ranks from the sorted results. Invalidate affected public caches after commit; the next visitor refresh must read committed standings. If reliable invalidation is not available, use uncached leaderboard reads.

## 10. Dynamic Routing

### Public routes

```text
  /
  /branches
  /branches/[branchSlug]
  /branches/[branchSlug]/[eventSlug]
    /matches
    /matches/[matchId]
    /leaderboard
    /houses
    /houses/[houseSlug]
    /sports
    /sports/[sportSlug]
    /announcements
    /guidelines
```

### Branch Admin routes

```text
  /admin/login
  /admin/dashboard
  /admin/events
  /admin/events/new
  /admin/events/[eventId]
    /settings
    /houses
    /sports
    /categories
    /rounds
    /matches
    /leaderboard
    /announcements
```

### Super Admin routes

```text
  /super-admin/dashboard
  /super-admin/branches
  /super-admin/branches/new
  /super-admin/branches/[branchId]
  /super-admin/branches/[branchId]/events
  /super-admin/branches/[branchId]/events/[eventId]/[section]
  /super-admin/admins
```

All public pages use dynamic branch and event slugs. Individual matches have shareable URLs. Resolve an event within the selected branch and resolve children within the selected event. Invalid or mismatched paths must not expose unrelated data. Keep published slugs stable to avoid breaking previously shared links.

## 11. Backend API Plan

Illustrative route families; finalize request/response schemas during implementation. Public read endpoints are optional when Server Components can use shared data services directly.

### Public read routes

```text
  GET /api/public/media/[id] (stream eligible public media after checking ownership and publication)
  GET /api/public/branches
  GET /api/public/branches/[branchSlug]/events
  GET /api/public/branches/[branchSlug]/events/[eventSlug]
  GET /api/public/branches/[branchSlug]/events/[eventSlug]/matches
  GET /api/public/branches/[branchSlug]/events/[eventSlug]/matches/[id]
  GET /api/public/branches/[branchSlug]/events/[eventSlug]/leaderboard
  GET /api/public/branches/[branchSlug]/events/[eventSlug]/houses
  GET /api/public/branches/[branchSlug]/events/[eventSlug]/sports
  GET /api/public/branches/[branchSlug]/events/[eventSlug]/announcements
```

### Authenticated management route families

```text
  /api/admin/branches                        (Super Admin only)
  /api/admin/users                           (Super Admin only)
  /api/admin/users/[id]/reset-password        (Super Admin only)
  /api/admin/branches/[branchId]/media
  /api/admin/branches/[branchId]/events
  /api/admin/branches/[branchId]/events/[eventId]
    /houses
    /sports
    /categories
    /rounds
    /matches
    /matches/[id]/score
    /matches/[id]/result
    /points
    /announcements
```

Use GET for reads, POST for creation and points transactions, PATCH for updates and DELETE for permanent deletion where applicable. Collection routes can have /[id] child routes for individual resources. Points history is read-only after posting; corrections use new transactions. Only authorized admins may call management endpoints. Validate payloads, IDs and ownership server-side. Return appropriate 400, 401, 403, 404, 409 and 500 errors without exposing sensitive internals.

## 12. Security Requirements

- No public signup; provision the initial Super Admin through a secure one-time setup process. Never commit default passwords.
- Hash passwords securely; never store plaintext passwords.
- Use secure, HttpOnly session cookies and appropriate CSRF protection.
- On privileged requests, verify the account remains active, its role, and its current branch assignment using server-side authorization.
- Password reset or admin deactivation must invalidate old sessions. Issue a single-use temporary password valid for 24 hours. Restrict its session to password change and logout. On password change, reset, deactivation or reassignment, increment sessionVersion and compare it with the session on every privileged request. Share login attempt limits across server instances.
- Scope every Branch Admin read/write to the assigned branch and event.
- Public queries return only published events and public fields.
- Never expose database credentials, password hashes, session secrets or other privileged environment variables to the browser.
- Rate-limit authentication and sensitive actions; validate all input.
- Require server-side authorization for Cloudinary signed uploads and asset deletion; validate actual image content, MIME type and size, enforce branch/event media ownership, and never expose the Cloudinary API secret.
- Sanitize user-generated content when rendered; avoid unsafe HTML.
- Use least-privilege database credentials and HTTPS.
- Protect draft content, including draft media where confidentiality is required, and invalidate relevant public caches when unpublishing.
- Use explicit deletion confirmations and referential integrity checks.
- Use Next.js server/runtime logs for technical errors and operational diagnosis. Store sanitized log archives in restricted Cloudinary raw-file storage when required, never public delivery. Avoid logging secrets, passwords, session tokens or sensitive data. Set retention and deletion policies; runtime log retention depends on hosting limits. No dedicated general admin activity log is required; leaderboard points history remains a business record.

## 13. Performance And Deployment

Initial deployment target: Vercel + MongoDB Atlas + Cloudinary, using free tiers where allowed and sufficient. GitHub hosts the codebase. Design for 350 simultaneous visitors at peak, with a 500-visitor safety margin across 11-25 branches. These are design and test targets, not a capacity guarantee.

### 13.1 Public Read Architecture And Caching (Critical)

```text
Visitor -> Vercel CDN / Next.js public cache
                  |-- Cache hit: return cached published content
                  |-- Cache miss: Next.js server -> pooled MongoDB connection
Admin -> authenticated write -> MongoDB commit -> invalidate affected public caches
```

- Use Next.js Server Components for public pages where possible; use client components only where interaction is needed. Serve cacheable public content through Vercel's CDN and Next.js server cache. Do not perform an extra internal HTTP/API call when a Server Component can use the shared server-side data service directly.
- Cache published data with branch- and event-specific keys/tags, including relevant match filters and pagination parameters. Do not cache authenticated admin responses, private drafts or permission-dependent data in a shared public cache. Keep admin session reads out of the public rendering path.
- Use on-demand invalidation after successful database commits for changes to scores, winners, points, schedules, announcements, houses, sports and event publication. Invalidate affected detail pages, lists, event overview, leaderboard and branch/home listings where applicable. Include old paths when a slug changes or a record is deleted. Do not globally purge unrelated events.
- Select the immediate-expiration mechanism supported by the installed Next.js version and mutation context (e.g. `updateTag` from Server Actions, or appropriate immediate-expiration `revalidateTag`/path invalidation for Route Handlers). A stale-while-revalidate-only policy is insufficient for the refresh requirement. Verify CDN, server, browser and client-router caches together; avoid stale independent cache layers on mutable public data.
- After an admin's successful update, a visitor's next full refresh must display the latest committed scores, points and leaderboard ranking. No push, WebSockets, polling or auto-refresh. Existing open pages need not change until refreshed or navigated again.
- Treat cache invalidation failures as observable errors; retry or bypass affected stale caches rather than silently serving outdated results. If immediate refresh freshness cannot be guaranteed with a particular cache configuration, use uncached reads for that data and retest capacity. Protect against cache stampedes during cold starts and simultaneous refreshes after invalidation; validate whether request coalescing or other supported cache controls are needed.
- Cache immutable static assets for longer periods, use bounded cache lifetimes as a recovery safeguard, and avoid unnecessary client refetches, duplicate API calls and speculative prefetches on large lists. Public routes must never leak draft or private data through cached responses.

### 13.2 MongoDB And Backend Optimizations (Critical)

- Reuse a single cached Mongoose connection/client promise per warm server instance, including during concurrent initialization. Do not connect and disconnect on every request. Set a bounded `maxPoolSize`, keep minimum pool size low, and configure sensible connection/wait timeouts. Tune pool size using measured per-instance concurrency and Atlas connection limits; a separate connection pool may exist in every scaled Vercel instance.
- Maintain compound indexes described in Section 9 for scoped event/branch reads, match filters, chronological scheduling and leaderboard ordering. Verify representative queries with `explain` and avoid collection scans, unnecessary indexes and N+1 queries.
- Use field projections, lean reads where appropriate, bounded pagination for long match lists and point histories, and database-side filters/sorts. Avoid retrieving full event histories when only a page of results is needed.
- Use the indexed materialized points balance and tie-break sequence for leaderboard reads instead of aggregating the entire transaction history per visitor. Keep points writes atomic and idempotent. Invalidate cache only after commit.
- Deploy the Next.js server functions in a supported region close to the Atlas cluster and primary audience in India; select the actual region based on availability and measured latency. Enable Vercel Fluid Compute where supported and appropriate. Avoid unnecessary cross-region requests.
- Apply input limits, reasonable rate limits (especially to authentication and write endpoints), timeouts and controlled retries. Monitor function errors, latency, database operations, connections, query performance and resource quotas. Keep private log archives sanitized, asynchronous or batched where appropriate, and off the public request critical path.

### 13.3 Frontend And Media Optimizations (High Priority)

- Deliver responsive sizes from Cloudinary, streaming publication-controlled images through the checked application route as specified in Section 9, automatic format/quality optimization where appropriate, and lazy loading of off-screen media. Prioritize only essential above-the-fold assets. Reserve image dimensions to reduce layout shifts. Keep draft media and private log archives restricted.
- Minimize client JavaScript and large animation libraries; split heavy dashboard components and avoid loading them on public pages. Optimize fonts, static assets and bundle sizes; use loading and error states for slow connections.
- Use pagination and server-side filtering for potentially large lists. Keep leaderboard reads lightweight and avoid auto-refreshing the page or sending repeated background requests.

### 13.4 Capacity And Load Testing (Mandatory Before Launch)

Use k6 against an authorized production-like deployment with representative event data, safe test accounts and controlled writes. Use separate test data and avoid disrupting live events. Test public branch/event pages, match listings and filters, individual match pages, announcements and leaderboards. Include occasional authorized admin score and points updates during public traffic. Use realistic navigation and think times as well as synchronized refresh bursts; 350 concurrent visitors does not automatically mean 350 requests per second.

| Concurrent virtual users | Test purpose |
|---:|---|
| 50 | Baseline and correctness |
| 100 | Normal traffic |
| 350 | Expected event peak |
| 500 | Safety margin |
| 1,000 | Optional controlled stress test to find limits; not a launch capacity requirement |

Proposed test protocol: ramp gradually to each level, sustain 350 and 500 users for at least 10 minutes each, then cool down. Separately test warm caches, cold caches, simultaneous 350-user refreshes after an admin points update, and concurrent score/points mutations. Exercise traffic across branches as well as all users viewing a single event. Respect service testing policies and quotas; run the optional 1,000-user test only when authorized and affordable.

Launch acceptance targets (proposed):
- Public page/API HTTP response latency p95 below 1 second and unexpected request error rate below 1% at sustained 350 and 500 concurrent users, measured from a representative region. Measure browser loading separately; HTTP latency does not include complete browser rendering.
- Correct, current rankings and scores on refresh after committed changes, including cache invalidation under peak traffic; no cross-event or cross-branch leakage, negative points or inconsistent balances.
- No sustained database throttling, connection exhaustion or function timeouts at the required sustained load. Record cold-cache and synchronized-burst results separately; improve and retest unacceptable spikes.
- Capture request throughput, p50/p95/p99 latency, HTTP errors (including 429/5xx), cache hit/miss rates where observable, database operations/connections, CPU and data transfer/usage. Document test environment, data size, scenario, limitations and results. Review monthly usage projections and quota headroom before event day.

Illustrative traffic model: 350 users making one page request every 15 seconds averages about 23.3 page requests/sec. If an uncached request causes three database operations, that is about 70 operations/sec; at a 90% effective cache hit rate, approximately seven operations/sec. These are assumptions, not measured performance or guaranteed cache rates; synchronized requests, assets, admin writes and other backend work can change actual load substantially.

At 500 visitors the same uncached model reaches 100 database operations per second before admin writes. Measure actual database work per navigation, including protected image checks, during the early staging test.

If the 350/500-user targets fail, profile queries and caching first, tune pool and deployment settings, and retest. If the free tiers cannot sustain the measured traffic, upgrade the bottleneck service or select an eligible alternative before launch rather than relying on untested capacity.

### 13.5 Hosting, Monitoring And Operational Readiness

- Maintain separate development and production configurations. Document database/media backup, export and recovery procedures; do not assume free-tier automatic backups are included.
- Monitor Vercel function usage, CDN/cache behavior, runtime errors, Atlas resource consumption and Cloudinary storage/bandwidth during events. Document private log archive export and retention; never expose sensitive records or credentials.
- Verify the current Vercel plan's eligibility for college/institutional use (Hobby is intended for personal non-commercial projects), Atlas operations/storage/connection limits, Cloudinary storage/bandwidth and restricted raw delivery limits, runtime log retention, and backup availability before deployment. Do not assume free tiers guarantee peak capacity. Confirm the chosen plan permits the intended load testing and deployment.
- Zero initial infrastructure spend is a preference, not a guarantee. A paid plan or alternative host may be necessary based on eligibility, measured traffic or reliability. Domain registration, if needed, is separate.

## 14. Development Roadmap

No calendar deadline has been set. The following phases are ordered by dependency, not by promised dates.

### Phase 1 - Foundation

- Initialize Next.js, TypeScript, styling, Git repository and linting.
- Create reusable bounded MongoDB connection pooling, models, compound indexes and environment config.
- Define validation schemas, shared data services and project structure.
- Implement authentication and server-side branch/event authorization.
- Confirm hosting eligibility, load-test permission and availability of a transaction-capable database before relying on the target tiers. Exercise a real multi-document transaction in integration tests.

Exit criteria: protected routes and tested role/data isolation.

### Phase 2 - Super Admin

- Build the Super Admin dashboard and branch creation and editing. Enable permanent branch deletion in Phase 3 once cascading cleanup is tested.
- Implement Branch Admin creation, branch assignment and password reset.
- Implement cross-branch workspace access for Super Admin.
Exit criteria: Super Admin can create branches and assign multiple admins; each Branch Admin is restricted to exactly one branch.

### Phase 3 - Event And Master Data

- Build event management, draft/publish controls and event branding.
- Build house, sport, category and round management.
- Implement authorized Cloudinary image/logo upload and delivery, restricted log archive storage workflow and permanent deletion safeguards.
Exit criteria: admins can create a complete independent event setup.

### Phase 4 - Competition Management

- Build manual match creation, scheduling and rescheduling.
- Implement scores, mandatory winners for completed matches, no-draw validation, match statuses and result editing.
- Implement points transactions, non-negative balances, automatic leaderboard sorting and first-to-reach tie-breaking.
- Implement announcement management.
- On staging, expose a representative published match and leaderboard to a separate visitor session. Warm the cache, change a score, post points and unpublish. Verify full refresh and fresh navigation after each operation. Simulate invalidation failure and verify freshness and draft protection. Start with uncached mutable reads where needed. Measure the resulting database operations before extending this approach to all public pages.

Exit criteria: an admin can run a full house-versus-house competition.

### Phase 5 - Public Website

- Build branch homepage, event pages and dynamic routing.
- Build match filters, individual match pages, houses and sports pages.
- Build leaderboards with refresh-based updates, announcement ticker and announcement section.
- Ensure draft content is inaccessible and completed events remain public.
Exit criteria: visitors can view and share published event information without logging in.

### Phase 6 - Branding And Polish

- Apply Hexaverse brand kit when provided.
- Refine responsive layouts, loading states, errors and accessibility.
- Implement and verify scoped public caching, post-commit invalidation, responsive Cloudinary images, pagination, lightweight bundles and refresh freshness as specified in Section 13.
Exit criteria: consistent branding and usable mobile/desktop interface.

### Phase 7 - Testing And Deployment

- Run functional, security and concurrency tests, plus the k6 scenarios in Section 13, including sustained 350/500-user traffic and simultaneous post-update refreshes. Profile bottlenecks, fix and retest until launch targets are met.
- Validate production settings and free-tier eligibility.
- Deploy, seed authorized admin accounts and prepare a pilot event.
- Provide setup, deployment and admin-operation documentation.
- The college names a deployment owner and backup operator before the pilot. Restore a representative event and its media in isolation, reconcile balances with the ledger, and record recovery time and backup age. Agree acceptable recovery targets with the college before launch.

Exit criteria: acceptance criteria below pass and the pilot is usable.

## 15. Testing And Acceptance Criteria

- [ ] Super Admin can create and manage multiple branches.
- [ ] Multiple Branch Admins can manage one branch.
- [ ] Each Branch Admin is assigned to exactly one branch.
- [ ] Branch Admin A cannot read private or modify Branch B data via crafted URLs, API calls or mismatched database IDs.
- [ ] Events within one branch do not share houses, points or matches.
- [ ] Draft events and associated records are inaccessible publicly.
- [ ] Published and completed events are publicly accessible.
- [ ] Admins can create custom sports, categories and rounds.
- [ ] Every match has exactly two distinct houses from its own event.
- [ ] Match date, start time and free-text playing area are displayed.
- [ ] Simultaneous matches and rescheduling are supported.
- [ ] All match statuses can be viewed and filtered.
- [ ] Scores and winners can be edited after completion.
- [ ] Completed matches require a valid winning house and decisive final numerical scores; draws cannot be published.
- [ ] Ongoing matches can have equal scores without being treated as draws.
- [ ] Match results never automatically change leaderboard points.
- [ ] Points can be added/deducted with a required reason and history.
- [ ] Deductions that would produce negative points are rejected.
- [ ] Concurrent point deductions cannot create negative balances.
- [ ] Failed or retried points transactions do not corrupt balances.
- [ ] Leaderboard automatically orders houses by numerical points within the event.
- [ ] Equal-point houses rank by the first to reach the current total, with deterministic ordering for simultaneous updates.
- [ ] A house leaving and returning to a points total receives a new tie-break order (current-balance rule).
- [ ] A visitor sees the latest committed leaderboard and match data after refreshing, without live push or polling.
- [ ] Announcements can be created, edited and removed independently.
- [ ] Announcements appear in both public display locations.
- [ ] Individual match and event URLs work when opened directly.
- [ ] Invalid branch/event/child URL combinations do not leak data.
- [ ] Password reset/deactivation invalidates prior admin sessions.
- [ ] Destructive operations do not leave orphaned references.
- [ ] Public visitors can browse without authentication.
- [ ] Public and admin interfaces work on mobile, tablet and desktop.
- [ ] Cloudinary images and logos persist across deployments; draft media cannot be accessed publicly and uploads respect branch/event permissions.
- [ ] Sanitized technical log archives can be stored privately in Cloudinary and cannot be fetched by public visitors.
- [ ] Technical errors appear in Next.js runtime logs without exposing credentials or sensitive data.
- [ ] Public caches use correct branch/event scopes; relevant caches are invalidated after committed admin writes, deletions, and publication changes. Full refresh returns current data without polling or live push.
- [ ] Warm server instances reuse bounded MongoDB connection pools; representative queries use indexes, field projections and pagination without unnecessary repeated queries.
- [ ] Cloudinary delivery uses appropriate responsive image dimensions and optimization; public pages avoid unnecessary JavaScript and API requests.
- [ ] k6 tests cover 50, 100, 350 and 500 concurrent users, including warm/cold caches, synchronized refresh after points updates, and occasional admin writes; optional authorized 1,000-user stress test is documented if performed.
- [ ] Sustained 350/500-user scenarios meet the proposed p95 HTTP latency below 1 second and error rate below 1%, with no sustained database throttling, connection exhaustion or function timeouts. Peak bursts are measured and unacceptable spikes addressed.
- [ ] Load-test measurements, cache behavior, resource headroom, hosting eligibility and remediation decisions are documented before launch.

- [ ] A saved public media path, including each supported derivative, denies anonymous access immediately after unpublishing. Test with a warm cache and a separate browser session.
- [ ] Two admins opening the same match revision cannot overwrite each other. An old session loses access after branch reassignment and a temporary credential expires or is consumed.
- [ ] A lost points response followed by retry returns one receipt and one ledger entry. Reusing the key for another amount fails without changing standings.
- [ ] Deletion racing a child write leaves no orphan. Interrupted media cleanup can resume, and deleting a branch revokes its admins’ access.
- [ ] An event without categories or rounds supports a complete match. A category-specific round rejects a mismatched category.
- [ ] An operator successfully restores event data and media and demonstrates restricted log export and deletion.

## 16. Out Of Scope For Initial Release

- Student, participant or team registrations and accounts
- Payments, fees, player rosters, player profiles and captain management
- Automatic fixture generation, brackets or tournament progression
- More than two houses in a single match
- Automatic leaderboard points based on match outcomes
- Separate venue maps or playing-area management directories
- Match end times and automatic schedule conflict detection
- Sport-specific complex textual score formats
- Draws or tied match results
- WebSockets, polling or automatic real-time score/leaderboard push
- Cross-event or cross-branch cumulative leaderboards
- General administrator activity logs and recoverable trash
- Certificates, medals, individual player statistics and notification integrations unless separately requested as future features

## 17. Pending Decisions And Assumptions

Pending user decisions:
- Final Hexaverse brand kit assets (logo, colours, typography, etc.).
- Development deadline and launch date.

College decisions before launch also include the hosting account and budget, operational ownership and recovery targets.

Implementation defaults for v1.4:
- Supporting stack beyond confirmed Next.js, MongoDB and Cloudinary, including Atlas, Mongoose, Auth.js and initial deployment provider. Next.js runtime logs are retained for diagnostics; Cloudinary stores images, logos and restricted technical log archives. The deployment owner exports sanitized archives on demand and removes each archive within 30 days by default. Record the expiry at export and verify removal during operator review.
- One multi-tenant database, with server-side scope enforcement.
- Points transaction history plus an atomic materialized balance and event-scoped sequence for first-to-reach tie-breaking. Pilot defaults: use most recent arrival at a balance, zero-point creation order, reject equal final scores.
- Stable URLs, optional round order, scoped categories and rounds.
- Safe deletion of dependencies and compensating points corrections.
- Local timezone, secure admin password reset and session handling.
- API shapes, database indexes, validation and phased delivery approach. Section 13 defines the proposed 350-user peak, 500-user margin, cache/pool strategy and performance acceptance targets; exact cache lifetimes, pool sizes, deployment regions and plan tiers must be tuned using measurements.

The tie-break policy and prohibition on draws are confirmed. Use the documented tie-break, export and retention defaults for the pilot. Record any approved changes before acceptance testing. The branding phase and release approval require the relevant outstanding inputs.

## 18. Expected Final Deliverables

- Complete Next.js source code in a Git repository.
- MongoDB models, indexes and initial Super Admin setup procedure.
- Fully functional Super Admin and Branch Admin dashboards.
- Responsive public Hexaverse sports event website.
- Working dynamic routes, match management, score updates, automatic leaderboard with first-to-reach tie-breaking and refresh-based public updates, and announcement functionality.
- Cloudinary integration for images and logos, with a documented private technical log archive workflow.
- Environment variable example file without secrets.
- Test suite, k6 load-test scripts/scenarios and documented results for 350/500 concurrent visitors, including latency, errors, cache behavior, database capacity and deployment readiness.
- Deployment instructions and an administrator usage guide.
- Deployed production website after hosting configuration and approval.

---

*End of project plan.*
