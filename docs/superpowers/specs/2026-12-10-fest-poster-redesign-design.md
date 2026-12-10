# Hexaverse "Fest Poster" redesign: design

Date: 2026-12-10 · Branch: `redesign/fest-poster` (off `main` at 42ce886)

## Intent and why

The user wants every page of Hexaverse (public, branch admin and super admin) rebuilt to a premium standard, with real motion and 3D. At least six earlier redesign attempts were thrown away because they looked "generic, cheap", with bad colour combinations, bad layouts and bad design. The user's references are **apple.com** and the **F1 website**: big, bold type and smooth motion. An F1-flavoured mockup was rejected because it read as a racing site. This is an **all-sports fest platform**, and it must look like one.

In the browser mockups (`.superpowers/brainstorm/…/directions-v2.html`, direction A), the user chose **"Fest Poster"**: navy and gold taken from the fest's own athletes artwork, with a poster-style headline.

Success means the user opens the site and feels it is top-notch: distinctive, polished and clearly a multi-sport college fest. It still has to do its job, which is letting a student on a phone in sunlight find out "who plays when, and who's winning" in seconds.

## Goals

- One coherent visual system (colours, type, spacing, components, motion, 3D) applied to **every** page: public, branch admin and super admin.
- A multi-sport identity: sport icons, the athletes artwork (`public/brand/fest-athletes.webp`), the crest (`public/brand/hexaverse-mark.png`), and house-versus-house match cards.
- Apple- and F1-grade motion: staged headline reveals, leaderboard bars filling in, scroll-triggered entrances, and smooth route transitions.
- Real 3D (Three.js) in chosen places on both public and admin pages (see "3D").
- Readable on phones in direct sunlight (WCAG AA minimum), with large touch targets and colour never the only signal.

## Non-goals

- No changes to data, models, APIs, server actions, auth, caching or business rules. This is a presentation-layer rebuild. `export const dynamic = 'force-dynamic'` and the refresh-to-see-latest model stay as they are.
- No new product features: no live push, scores, brackets or registrations.
- No light/dark theme toggle. The site is navy-first.

## Anti-goals (a failure even if it works)

- **Generic or template-looking UI**: default shadcn look, stock gradient blobs, glassmorphism everywhere, or sections assembled from component libraries without being reworked.
- **Anything that reads as motorsport**: diagonal racing stripes, timing towers, slanted italic racing type, red-and-carbon.
- **Decorative noise**: colours other than navy, gold and house colours fighting for attention. Motion that delays reading the schedule or leaderboard.
- **Slow pages at the grounds**: 3D or animation that makes a mid-range Android phone stutter or delays the first useful content.
- Breaking any existing e2e or unit test because markup changed. Tests may be updated for new markup, but only where the behaviour they check is unchanged.

## Constraints

- **Stack (existing):** Next.js 16.5 (App Router; read `node_modules/next/dist/docs/` before writing code, per AGENTS.md), React 19.3, Tailwind CSS 4, shadcn/base-ui primitives in `src/components/ui`, `lucide-react` 1.x, `motion` is not on `main` yet. Tokens live in `brand/tokens.css`, imported by `src/app/globals.css`. Fonts load through `next/font/google` in `src/app/layout.tsx`.
- **Audience and load:** 350–500 simultaneous visitors at peak, mostly on phones, outdoors.
- **Data shapes that the design must handle:**
  - A match is two houses and, once completed, a winner. **There are no scores.**
  - Houses have an admin-entered `colour` (any hex, including red, yellow or green), an optional logo and a name. House colour is always shown next to the name.
  - Sports have a free-text `name`, an optional image, `participation` (solo/team) and optional categories (mens/womens/both). The sport icon must be chosen by matching the name (see "Sport icons"), with a generic fallback.
  - Events have an optional banner image, start and end dates, and a lifecycle status (upcoming/ongoing/completed).
  - Branches have an optional logo.
- **Brand:** the name is "Hexaverse — NIAT Sports Fest". The logo and crest are used as-is, in full colour. PRODUCT.md's "no yellow, red or green in the site palette" rule is **dropped** for this redesign (user decision, 2026-12-07; gold is now the accent). Update PRODUCT.md's Brand Commitments in the final phase.
- **Accessibility:** honour `prefers-reduced-motion` by turning off all non-essential motion and swapping 3D for a still image. Keep keyboard focus visible. Keep the touch targets used today.

## Approaches considered

1. **Rebuild the real site in stages (chosen).** Build the design system and shared components first. Then build the homepage and leaderboard for real, with their 3D, and get the user's approval from desktop and phone screenshots. Then roll out to the remaining public pages, then admin. This catches a wrong direction after two pages, gives every page one consistent kit, and shows real 3D, real data and real transitions, which decide whether it feels premium.
2. **Mock every page first, then build.** The user sees everything up front, but it takes about twice as long, and static mockups can't show real 3D, data or transitions. Rejected.
3. **Assemble from 21st.dev components and recolour them.** Fastest, but this is how sites end up generic, which is the failure the user keeps hitting. Rejected. 21st.dev may still be used to borrow a single component that is clearly better than a hand-built one, as long as it's restyled into this system.

## The design (decided with the user)

### Palette ("Fest Poster")

Taken from the athletes artwork and the crest.

| Role | Value | Use |
|---|---|---|
| Ground | `#0A1630` navy | page background |
| Surface | `#0F1F42` | section bands, panels |
| Raised | `#17295A` | cards, chips, inputs |
| Accent | `#FFC531` gold | primary actions, active states, key words in headlines, live indicators |
| Text | `#FFFFFF` | headings and body |
| Muted text | `#8FA0C8` | secondary text (builder: verify AA on each surface; lighten if it fails) |
| House colours | data | bars, stripes and dots, always next to the house name |

Text on gold is navy `#0A1630`. Errors and destructive actions need a status hue that isn't easily confused with a house colour, always paired with an icon and text. Builder's call, AA-checked.

### Type

- **Display:** Anton (or an equally condensed, heavy poster face if Anton fails a check), uppercase, very large on heroes (around 100px on desktop, clamped down on phones), with the key phrase in gold.
- **UI and body:** Archivo (500–900), the bold sans from the mockup.
- Numbers use tabular figures.

### Sport icons

Map sport names to lucide icons by case-insensitive keyword: basketball → `basketball`, badminton/shuttle → `shuttlecock`, football/soccer → `football`, volleyball → `volleyball`, chess → `chess-knight`, table tennis/TT/ping pong → `table-tennis`, tennis → `tennis-ball`, esports/gaming/BGMI/valorant/FIFA → `gamepad-2`, baseball → `baseball`. lucide has no cricket or kabaddi icon: the builder draws small matching custom SVGs for cricket (bat and ball) and kabaddi, at the same stroke and weight. Everything else falls back to `trophy`. Keep the map in one small module.

### Layout language

Taken from mockup A:
- A navy top bar with the crest, the wordmark and plain links. On phones it collapses to a bottom tab bar or a compact menu (builder's call; keep the existing `EventNav` behaviour and routes).
- Heroes pair the poster headline with the athletes artwork, which bleeds in from the right behind a gradient mask. On phones the artwork sits above or behind the headline.
- A row of sport chips works as a filter wherever matches are listed.
- Rounded panels (radius around 18px) on `#0F1F42` bands. Pill buttons, with gold for the main action.
- Match cards: a sport icon and label, a time or status line (LIVE in gold with a pulsing dot, the time, or FINAL), then "House vs House" in bold. A completed match shows the winner.
- Leaderboard: rank, name, points and a bar in the house colour, filled in proportion to the leader.

### Motion (Framer Motion via the `motion` package)

- **Headlines:** line-by-line rise with a slight clip reveal, staggered by about 80ms, easing like `cubic-bezier(.2,.8,.2,1)`, about 0.9s.
- **Artwork:** a slow zoom-in on load and gentle parallax on scroll.
- **Sections and cards:** rise and fade when scrolled into view, once only.
- **Leaderboard:** bars fill from zero and numbers count up when they come into view. Rows reorder smoothly using layout animation.
- **Route transitions:** a quick cross-fade or slide between pages.
- **Micro-interactions:** buttons and cards respond to press and hover.
- **Live:** the gold dot pulses.
- With reduced motion turned on, everything appears in its final state immediately.

### 3D (Three.js via React Three Fiber and drei)

| Where | What |
|---|---|
| Homepage hero | The crest as a 3D object, slowly turning, with sport balls (basketball, football, shuttlecock, cricket ball) orbiting it. It reacts subtly to the pointer and to scroll. |
| Leaderboard | A 3D podium that rises with the top three houses in their colours, with each house's name shown next to its step. |
| House detail | A 3D house badge in the house colour, with the logo on its face when one exists. |
| Admin login and dashboards | A subtle 3D crest in the background, away from forms, inputs and tables. |

Rules for all 3D:
- Load it on the client only, lazily, after the main content has appeared. It must never delay first paint of the schedule or leaderboard.
- Cap device pixel ratio and frame rate, and pause the scene when it's off-screen or the tab is hidden.
- Replace it with a still image when motion is reduced, when WebGL is unavailable, or on low-power devices (builder picks the heuristic, for example `hardwareConcurrency` or `deviceMemory`).
- Every 3D scene needs a meaningful text equivalent nearby, for example the podium's ranks are also in the leaderboard list.

### Pages in scope

- **Public:** `/` (home), `/branches`, `/branches/[branchSlug]`, `/branches/[branchSlug]/[eventSlug]` (event overview), and the event's `matches`, `matches/[matchId]`, `sports`, `sports/[sportSlug]`, `houses`, `houses/[houseSlug]` and `leaderboard`, plus `not-found` and `error`.
- **Branch admin:** `/admin/login`, `/admin/change-password`, `/admin/dashboard`, `/admin/events/**`.
- **Super admin:** `/super-admin/dashboard`, `/super-admin/admins`, `/super-admin/branches`, `/super-admin/branches/new`, `/super-admin/branches/[branchId]`, `/super-admin/branches/[branchId]/events/**`.

Admin gets the full look (type, palette, panels, motion and 3D backgrounds). Forms and tables stay fast and dense: no entrance animation on inputs that would delay typing, and confirm dialogs stay instant.

### Rollout order and the approval gate

1. Design system: tokens, fonts, shared components (buttons, chips, panels, match card, leaderboard row, sport icon map, nav, motion presets, the 3D canvas wrapper with fallbacks).
2. Homepage (`/`), event overview and event leaderboard, built for real with their 3D.
3. **Gate:** screenshots at 1280px and 390px, then the user's approval. No further pages until they approve.
4. The remaining public pages.
5. Admin and super-admin pages.
6. PRODUCT.md Brand Commitments updated; the e2e and unit suites pass; a mobile performance check.

### Release (user decision, 2026-12-10)

Everything launches at once and there is no deadline. The work stays on `redesign/fest-poster` until every page, public and admin, is done; then it merges as one release. Tokens and fonts change globally in phase 1. Admin looking half-finished on the branch in between is fine. Nothing is cut for time.

### Calls made after the builder check (my calls, user may override)

- **Which page gets mockup A.** `/` stays what it is today, a branch picker, but gets the poster hero, the athletes artwork and the 3D crest. Mockup A's event-level layout (live now, today's matches, leaderboard preview, sport chips) belongs on the **event overview** (`/branches/[branchSlug]/[eventSlug]`), using only the data that page already loads. No new cross-branch queries.
- **Sport chips are a restyle, not a new filter.** The existing `MatchFilters` sport filter on the matches page becomes chips: links that set the same URL params it sets today. Other pages that list matches get no new filtering. Where it makes sense, a sport chip links to that sport's page.
- **Performance bar.** On a throttled mid-range phone profile (Lighthouse mobile): LCP under 2.5s and no layout shift from 3D or motion on every public page. three, React Three Fiber and drei stay out of the first-load bundle; they load lazily with `next/dynamic` and `ssr: false` after the content. Use drei only for the helpers actually imported, and check the 3D chunk size. If the podium or house badge can't meet the bar on phones, show their still image on small screens and keep the 3D for desktop.

## Left to the builder

- Exact spacing scale, radii and shadows within the language above.
- The phone navigation pattern.
- Status and error hue (AA-checked).
- Which 21st.dev component, if any, is worth borrowing.
- The low-power heuristic for disabling 3D.
- Whether the 3D models are built from primitives or the crest is extruded from an SVG trace. No crest SVG exists yet; tracing the PNG is acceptable.
- The custom cricket and kabaddi icons.
