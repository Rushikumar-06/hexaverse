# Fest Poster Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild every public, branch-admin and super-admin page of Hexaverse in the "Fest Poster" look: navy and gold, poster type, Framer Motion, and Three.js 3D. Presentation only.

**Architecture:**
1. A new token set in `brand/tokens.css` (exposed as Tailwind colours), plus a small shared kit in `src/components/fest/` (motion, sport icons, poster pieces) and `src/components/three/` (lazy 3D scenes behind one capability gate).
2. Pages are restyled in place: the same server components, data calls and routes. Only markup and classes change.
3. Route transitions use React 19.3's built-in `<ViewTransition>`. 3D loads client-only via `next/dynamic` with `ssr: false` after the content.

**Tech Stack:** Next.js 16.5 App Router, React 19.3, Tailwind 4, `motion` (Framer Motion), `three` 0.187, `@react-three/fiber` 9.x, `@react-three/drei` 10.x, `lucide-react` 1.x, Vitest (node), Playwright e2e.

**Spec:** `docs/superpowers/specs/2026-12-10-fest-poster-redesign-design.md`

## Global Constraints

- Read the relevant guide in `node_modules/next/dist/docs/` before writing Next code (AGENTS.md). Route transitions: `app/guides/view-transitions.md`.
- **No changes** to `src/services/**`, `src/models/**`, `src/lib/**` (except the new files named below), API routes, server actions, auth, or `export const dynamic`.
- **Palette:** ground `#0A1630`, surface `#0F1F42`, raised `#17295A`, gold `#FFC531`, text `#FFFFFF`, muted `#8FA0C8` (lighten if it fails AA on raised), text on gold `#0A1630`. House colour only ever appears beside the house name.
- **Fonts:** display Anton (uppercase, hero around 100px desktop, `clamp` down on phones); UI and body Archivo 500–900; tabular numbers.
- **Brand name:** keep exactly what the UI says today (`Hexavers`). Executors must not rename it. The user is asked separately; the answer goes in one constant (Task 4).
- **Motion:** easing `cubic-bezier(.2,.8,.2,1)`, headline line stagger about 80ms, about 0.9s. In-view entrances run once. Every animation is off under `prefers-reduced-motion` (`<MotionConfig reducedMotion="user">` plus the CSS media query).
- **3D:** client-only, lazy, after content. `dpr` capped at `[1, 1.5]`, paused off-screen or when the tab is hidden. A still-image fallback whenever `can3D()` is false. No 3D behind forms, inputs or tables.
- **Performance bar:** Lighthouse mobile on every public page: LCP < 2.5s, CLS < 0.1. three/fiber/drei must not appear in any route's first-load JS.
- **Anti-goals:** no racing motifs (diagonal stripes, timing towers, slanted italic type, red/carbon). No stock gradient blobs or glassmorphism. No unmodified shadcn or 21st.dev look.
- **Commits:** no co-author trailers (user rule). One commit per task, on branch `redesign/fest-poster`.
- **Tests:** existing `npm test` and `npx playwright test` must stay green. An e2e assertion may be updated only if its behaviour is unchanged (same role and name, different markup).

## Deliberately left out

- Animating leaderboard rows changing places: pages are server-rendered and update on refresh, so rows never move while a page is open. Points count up and bars fill instead.

## Review Focus

1. **A house whose colour equals or resembles gold, or is near-navy:** its bar and dot must stay visible on navy. Swatches get a `1px` white/20 ring (Task 5); checked visually at the gate (Task 8) with a seeded house coloured `#FFC531` and one coloured `#0A1630`, added to `e2e/seed.ts` in Task 8 Step 1.
2. **A long sport or house name** (for example "Table Tennis — Mixed Doubles", a 30-character house name) on a 390px screen: no overflow, wraps with `break-words`. Covered by the screenshot pass in Tasks 8 and 15 with the e2e seed names.
3. **A sport name that matches no keyword, or matches two** ("Cricket Quiz"): `sportIconKey` returns the first match in table order, else `trophy`. Tests in Task 2.
4. **Device without WebGL, or with reduced motion:** the page shows the still fallback with no console error and no layout shift. Tests on `can3D` in Task 3, plus an e2e with `reducedMotion: 'reduce'` in Task 6.
5. **A leaderboard where everyone has 0 points, or there are only 1–2 houses:** bars render empty without NaN, and the podium shows only the steps that exist. Test `podiumSlots` in Task 7.

---

### Task 1: Dependencies, tokens and fonts

**Files:**
- Modify: `package.json` (add `motion`, `three`, `@react-three/fiber`, `@react-three/drei`, `@types/three`)
- Modify: `brand/tokens.css` (prepend the new tokens; keep legacy names as aliases mapped onto the new palette until Task 17)
- Modify: `src/app/globals.css` (`@theme inline`: `--color-ground`, `--color-surface`, `--color-raised`, `--color-gold`, `--color-on-gold`, `--color-muted`, `--color-danger`; `--font-display`, `--font-sans`; radii `--radius-*` back to real values: sm 8px, md 12px, lg 18px, xl 24px, full)
- Modify: `src/app/layout.tsx` (`Anton` → `--font-display`, `Archivo` → `--font-body`; `themeColor: '#0A1630'`; body `bg-ground text-white`)
- Create: `src/lib/contrast.ts`
- Test: `tests/lib/contrast.test.ts`

**Interfaces:**
- Produces: `contrast(a: string, b: string): number` (WCAG ratio for hex colours). Tailwind classes `bg-ground bg-surface bg-raised bg-gold text-gold text-on-gold text-muted text-danger font-display`.

- [ ] **Step 1: Write the failing test** (`tests/lib/contrast.test.ts`). It reads `brand/tokens.css`, extracts `--ground --surface --raised --gold --muted --danger --text` with a regex, and asserts:
```ts
expect(contrast('#000000', '#FFFFFF')).toBeCloseTo(21, 0);
expect(contrast(t.gold, t.ground)).toBeGreaterThanOrEqual(7);
expect(contrast(t.ground, t.gold)).toBeGreaterThanOrEqual(7);   // text on gold
for (const s of [t.ground, t.surface, t.raised]) {
  expect(contrast(t.text, s)).toBeGreaterThanOrEqual(7);
  expect(contrast(t.muted, s)).toBeGreaterThanOrEqual(4.5);
  expect(contrast(t.danger, s)).toBeGreaterThanOrEqual(4.5);
}
```
- [ ] **Step 2:** Run `npx vitest run tests/lib/contrast.test.ts`. Expected: FAIL (module not found).
- [ ] **Step 3:** Implement `contrast` (sRGB relative luminance, `(L1+.05)/(L2+.05)`), add the tokens (`--danger`: pick a pink/coral that passes, for example `#FF8FA3`, and confirm with the test), and adjust `--muted` if the raised check fails. Install the deps with `npm i motion three @react-three/fiber @react-three/drei && npm i -D @types/three`.
- [ ] **Step 4:** Run `npx vitest run tests/lib/contrast.test.ts && npx tsc --noEmit`. Expected: PASS, no type errors.
- [ ] **Step 5:** Commit: `git commit -am "Add Fest Poster tokens, fonts and 3D/motion dependencies"` (stage the new files too).

### Task 2: Sport icons

**Files:**
- Create: `src/lib/sport-icon.ts`, `src/components/fest/SportIcon.tsx`
- Test: `tests/lib/sport-icon.test.ts`

**Interfaces:**
- Produces: `type SportIconKey = 'basketball'|'shuttlecock'|'football'|'volleyball'|'chess-knight'|'table-tennis'|'tennis-ball'|'gamepad-2'|'baseball'|'cricket'|'kabaddi'|'trophy'`; `sportIconKey(name: string): SportIconKey`; `<SportIcon name={string} className?={string} />` (renders a lucide icon or a custom SVG for `cricket`/`kabaddi`, `aria-hidden`, `strokeWidth 2`, `currentColor`).

- [ ] **Step 1: Failing test.** The keyword table is checked in this order, case-insensitive: table tennis/tt/ping pong → `table-tennis` (before tennis); basketball; badminton/shuttle; football/soccer; volleyball; chess; tennis; esports/e-sports/gaming/bgmi/valorant/fifa/free fire → `gamepad-2`; baseball; cricket; kabaddi.
```ts
expect(sportIconKey('Table Tennis')).toBe('table-tennis');
expect(sportIconKey('TT Singles')).toBe('table-tennis');
expect(sportIconKey('Lawn Tennis')).toBe('tennis-ball');
expect(sportIconKey("BASKETBALL (Men's)")).toBe('basketball');
expect(sportIconKey('Badminton Doubles')).toBe('shuttlecock');
expect(sportIconKey('Soccer')).toBe('football');
expect(sportIconKey('BGMI')).toBe('gamepad-2');
expect(sportIconKey('Cricket Quiz')).toBe('cricket');
expect(sportIconKey('Kabaddi')).toBe('kabaddi');
expect(sportIconKey('Tug of War')).toBe('trophy');
expect(sportIconKey('')).toBe('trophy');
```
`tt` must match only as a whole word: `sportIconKey('Battle')` is `'trophy'`.
- [ ] **Step 2:** `npx vitest run tests/lib/sport-icon.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement. Draw cricket (bat and ball) and kabaddi (a raider figure) as 24×24 SVGs in lucide style (2px round strokes, no fills).
- [ ] **Step 4:** Re-run. Expected: PASS.
- [ ] **Step 5:** Commit: "Add sport icon mapping with cricket and kabaddi icons".

### Task 3: 3D capability gate and lazy scene wrapper

**Files:**
- Create: `src/lib/can3d.ts`, `src/components/three/Scene.tsx` (client), `src/components/three/LazyScene.tsx` (client, `next/dynamic` with `ssr:false`)
- Test: `tests/lib/can3d.test.ts`

**Interfaces:**
- Produces: `can3D(env: { reducedMotion: boolean; webgl: boolean; saveData?: boolean; cores?: number; memoryGB?: number }): boolean`, which is true only if webgl, no reduced motion, no saveData, `cores ?? 8 >= 4` and `memoryGB ?? 8 >= 4`. `readEnv(): Parameters<typeof can3D>[0]` (browser-only). `<LazyScene scene={'crest'|'podium'|'badge'|'backdrop'} fallback={ReactNode} label={string} props?={object} className={string} />`: it renders `fallback` on the server and when `can3D` is false; otherwise it mounts the scene once the element is within 200px of the viewport. The R3F `<Canvas dpr={[1,1.5]} frameloop>` switches to `'never'` when off-screen (IntersectionObserver) or `document.hidden`. `label` goes on a wrapping `role="img" aria-label`.

- [ ] **Step 1: Failing test:**
```ts
const ok = { reducedMotion: false, webgl: true, cores: 8, memoryGB: 8 };
expect(can3D(ok)).toBe(true);
expect(can3D({ ...ok, webgl: false })).toBe(false);
expect(can3D({ ...ok, reducedMotion: true })).toBe(false);
expect(can3D({ ...ok, saveData: true })).toBe(false);
expect(can3D({ ...ok, cores: 2 })).toBe(false);
expect(can3D({ ...ok, memoryGB: 2 })).toBe(false);
expect(can3D({ reducedMotion: false, webgl: true })).toBe(true); // Safari: no cores/memory info
```
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement `can3d.ts`, `Scene.tsx` (the Canvas plus the pause logic, with a switch over the scene names importing from `./scenes/*`, which Tasks 6, 7, 12 and 14 add) and `LazyScene.tsx`. Until the scenes exist, the switch renders `null`.
- [ ] **Step 4:** Run the test and `npx tsc --noEmit`. Expected: PASS.
- [ ] **Step 5:** Commit: "Add 3D capability gate and lazy scene wrapper".

### Task 4: Motion kit, poster pieces and route transitions

**Files:**
- Create: `src/components/fest/motion.tsx` (client), `src/components/fest/Poster.tsx`, `src/components/fest/brand.ts`
- Modify: `src/app/layout.tsx` (wrap children in `<MotionProvider>`), `src/app/globals.css` (delete the old `.enter .deal .reveal .bar-fill .stamp .field .surface .lift .live-ring` rules only once no page uses them; Task 17 does the final sweep), the `(public)` layout and the event layout (wrap `{children}` in React's `<ViewTransition>` with a 220ms cross-fade defined in CSS `::view-transition-*`)

**Interfaces:**
- Produces:
  - `BRAND = { name: 'Hexavers', tagline: 'NIAT Sports Fest' }` in `brand.ts`.
  - From `motion.tsx`:
    - `MotionProvider({children})`
    - `<Rise delay?={number} as?={'div'|'li'|'section'}>`: fade and 40px rise in view, once.
    - `<Stagger>`: children rise 80ms apart.
    - `<HeadlineRise lines={ReactNode[]} className />`: each line clipped and rising; renders a single `<h1>`/`<h2>` (prop `as`, default `'h1'`) whose accessible name is all the lines joined.
    - `<CountUp value={number} />`: tabular, `toLocaleString('en-IN')`, counts from 0 in view; SSR text is the final value.
    - `<FillBar pct={number} colour={string} />`: `scaleX` 0→pct in view; `pct` is clamped 0–100; NaN → 0.
    - `<LiveDot />`: a pulsing gold dot, `aria-hidden`.
  - From `Poster.tsx` (server-safe):
    - `<PosterHero eyebrow={ReactNode} lines={ReactNode[]} sub?={ReactNode} actions?={ReactNode} art?={'athletes'|ReactNode} />`: the mockup A hero. The athletes art comes in from the right with a mask on md+ and sits above the copy on phones, with a slow zoom on load and a scroll parallax of at most 40px.
    - `<Panel title?={ReactNode} icon?={ReactNode}>`: radius lg on `bg-ground` inside surface bands.
    - `<Chip href? active? icon?>`
    - `<GoldButton href|onClick>`: a pill. Chips, buttons and linked cards scale to 0.97 on press and lift 2px on hover (CSS, off under reduced motion).
    - `<SectionBand>`: `bg-surface` full-bleed.

- [ ] **Step 1:** Write `tests/lib/fill.test.ts` for the exported pure helper `clampPct(n: number): number` (from `motion.tsx`, re-exported by `src/lib/clamp-pct.ts` so it can be tested in node): `clampPct(NaN)===0`, `clampPct(-5)===0`, `clampPct(140)===100`, `clampPct(42.4)===42.4`.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement the kit. `HeadlineRise` must keep the e2e heading names intact: the accessible name is the plain text of the lines.
- [ ] **Step 4:** `npx vitest run && npx tsc --noEmit`. Expected: PASS.
- [ ] **Step 5:** Commit: "Add motion kit, poster components and route transitions".

### Task 5: Shared public components restyled

**Files:**
- Modify: `src/components/public/bits.tsx` (`MatchStatus`: LIVE = gold pill with `LiveDot`, Done = raised, upcoming/postponed/cancelled = outlined muted; `Lifecycle` the same; `Swatch` gains `ring-1 ring-white/20`; `Empty` and `PageTitle` in the poster style with `font-display` uppercase), `MatchCard.tsx` (mockup A card: a `SportIcon` and sport label line in gold for live or muted otherwise, "House vs House" in bold, winner marked with a gold trophy chip "Won"; keep the link target and the text "Match details"), `LeaderboardTable.tsx` (rank, swatch, name link, `FillBar` in house colour, `CountUp` points; keep `<table>`, caption and the `scope="row"` semantics), `EventNav.tsx`, `MatchFilters.tsx` (the sport `<select>` becomes a row of `Chip` links setting the same `sport` URL param; other filters keep their inputs, restyled), `Pager.tsx`, `RefreshButton.tsx`, `ShareButton.tsx`, `src/components/ui/{button,input,dialog,badge,table,label}.tsx` (navy/gold variants, used by admin later)
- Test: the existing `e2e/public.spec.ts`

**Interfaces:**
- Consumes: Task 2 `SportIcon`, Task 4 `FillBar CountUp LiveDot Chip`.
- Produces: unchanged exports and props for all modified components (pages keep compiling).

- [ ] **Step 1:** Run `npx playwright test e2e/public.spec.ts` on the untouched tree to record the baseline. Expected: PASS.
- [ ] **Step 2:** Restyle the components listed above.
- [ ] **Step 3:** Re-run `npx playwright test e2e/public.spec.ts`. Expected: PASS. If a filter test drove the sport `<select>`, update it to click the chip link with the same sport name; behaviour (resulting URL and list) is unchanged.
- [ ] **Step 4:** Commit: "Restyle shared public components in the Fest Poster look".

### Task 6: Public shell and homepage with the 3D crest

**Files:**
- Modify: `src/app/(public)/layout.tsx` (navy top bar: crest, `BRAND.name`, "All branches"; footer restyled; drop the outlined giant wordmark), `src/app/(public)/page.tsx` (a `PosterHero` with headline lines `['Every sport.', 'One crown.']` and the second line in gold, the athletes art plus a `LazyScene scene="crest"` overlay on md+ with `hexaverse-mark.png` as fallback, then the existing branch list), `src/components/public/BranchList.tsx` (branch cards as panels with logo, name and the live-event count with `LiveDot`)
- Create: `src/components/three/scenes/Crest.tsx` (the crest texture on a beveled hexagonal prism built from `ExtrudeGeometry`; four orbiting spheres with procedural sport-ball materials (basketball seams, football pentagons, a cricket-ball seam, a shuttlecock cone); slow auto-rotation, pointer tilt of ±8°, scroll parallax)
- Test: `e2e/public.spec.ts` (add one test)

- [ ] **Step 1: Add the e2e test** "home renders a still crest under reduced motion": `test.use({ reducedMotion: 'reduce' })`, go to `/`, expect `page.locator('canvas')` count 0, expect `page.getByRole('img', { name: /Hexavers crest/ })` visible, and no `console.error` events.
- [ ] **Step 2:** Run it. Expected: FAIL (no such img name yet).
- [ ] **Step 3:** Implement. The fallback `<Image>` alt is `` `${BRAND.name} crest` ``, and the same string is the `LazyScene` label.
- [ ] **Step 4:** Run `npx playwright test e2e/public.spec.ts`. Expected: PASS (new and existing tests).
- [ ] **Step 5:** Commit: "Rebuild public shell and homepage with 3D crest".

### Task 7: Event layout, event overview (mockup A) and leaderboard with 3D podium

**Files:**
- Modify: `src/app/(public)/branches/[branchSlug]/[eventSlug]/layout.tsx` (a `PosterHero` with eyebrow `branch name · dates · Lifecycle`, the event name as the headline (one line, `as="h1"`), and the event banner as `art` when `bannerMediaId` exists, else `'athletes'`; then `EventNav`), `.../[eventSlug]/page.tsx` (mockup A body: the Now/Next/Results switch as chips with counts, a "Live now" panel when `counts.now`, the match list, and a side panel with leaderboard top 3 and a "Full standings" gold button; same data calls), `.../[eventSlug]/leaderboard/page.tsx` (a `LazyScene scene="podium"` above `LeaderboardTable`; the fallback is a flat CSS podium of the same top 3)
- Create: `src/lib/podium.ts`, `src/components/three/scenes/Podium.tsx`
- Test: `tests/lib/podium.test.ts`

**Interfaces:**
- Produces: `podiumSlots(rows: { rank: number; name: string; colour: string; points: number }[]): { place: 1|2|3; name: string; colour: string; points: number; height: number }[]`. It returns at most 3 entries in visual order 2, 1, 3 (only those that exist). Heights are 1 / 0.72 / 0.55 for places 1/2/3. Rows sharing a rank keep their input order.
- Podium scene props: `{ slots: ReturnType<typeof podiumSlots> }`. The steps rise in with a spring, one coloured block per house, and the name appears as HTML overlay text (drei `<Html>`) next to each step, so names stay crisp and readable.

- [ ] **Step 1: Failing test:**
```ts
const r = (rank: number, name: string, points: number) => ({ rank, name, colour: '#e0344b', points });
expect(podiumSlots([]).length).toBe(0);
expect(podiumSlots([r(1,'A',10)]).map(s => s.place)).toEqual([1]);
expect(podiumSlots([r(1,'A',10), r(2,'B',5)]).map(s => s.place)).toEqual([2,1]);
expect(podiumSlots([r(1,'A',9),r(2,'B',8),r(3,'C',7),r(4,'D',1)]).map(s => s.name)).toEqual(['B','A','C']);
expect(podiumSlots([r(1,'A',0),r(2,'B',0),r(3,'C',0)]).every(s => Number.isFinite(s.height))).toBe(true);
```
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement `podium.ts`, the podium scene, and the three page changes.
- [ ] **Step 4:** `npx vitest run tests/lib/podium.test.ts && npx playwright test e2e/public.spec.ts`. Expected: PASS.
- [ ] **Step 5:** Commit: "Rebuild event overview and leaderboard with 3D podium".

### Task 8: Approval gate (stop here)

- [ ] **Step 1:** Add two houses to the Alpha seed in `e2e/seed.ts`, coloured `#FFC531` and `#0A1630`, with a 30-character name on one of them, if the seed lacks them. Then run `SHOTS=/tmp/claude-1000/s/252290409348/scratchpad/gate npx playwright test e2e/public.spec.ts`, extending `public.spec.ts`'s existing `shots` block to capture `/`, the Alpha event overview and its leaderboard at viewports 1280×900 and 390×844 (6 PNGs, full page, taken after `waitForTimeout(1500)` so the entrances settle).
- [ ] **Step 2:** Review the PNGs yourself against the spec's anti-goals and Review Focus items 1, 2 and 5. Fix anything off before showing.
- [ ] **Step 3:** Show the user the six screenshots and **wait for approval**. Feedback changes Tasks 1–7 before anything else proceeds.
- [ ] **Step 4:** Commit any screenshot-hook change: "Capture gate screenshots in public e2e".

### Task 9: Branch list and branch page

**Files:** Modify `src/app/(public)/branches/page.tsx`, `src/app/(public)/branches/[branchSlug]/page.tsx`.
- [ ] **Step 1:** Restyle: a poster heading ("All branches" / branch name as `h1`, which e2e asserts: `heading level 1 'Alpha Campus'`), event cards as panels with banner or athletes art, `Lifecycle`, dates, and the "Past events" heading kept.
- [ ] **Step 2:** `npx playwright test e2e/public.spec.ts`. Expected: PASS.
- [ ] **Step 3:** Commit: "Restyle branch pages".

### Task 10: Matches list and match detail

**Files:** Modify `.../[eventSlug]/matches/page.tsx`, `.../matches/[matchId]/page.tsx`.
- [ ] **Step 1:** Matches: sport chips row (Task 5 `MatchFilters`), then the list grouped by day with sticky day headers. Match detail: a big "House vs House" poster card with each house's colour block, `SportIcon` and title (e2e asserts heading `"Football · Men's · Final"`), status, time, venue if present, and the winner with a gold trophy. When `ongoing`, a `LiveDot` banner.
- [ ] **Step 2:** `npx playwright test e2e/public.spec.ts`. Expected: PASS.
- [ ] **Step 3:** Commit: "Restyle matches and match detail".

### Task 11: Sports list and sport detail

**Files:** Modify `.../[eventSlug]/sports/page.tsx`, `.../sports/[sportSlug]/page.tsx`.
- [ ] **Step 1:** Sports grid: one tile per sport with a large `SportIcon` that floats in view, the sport image as background when it exists, solo/team and categories as chips, and live/today counts only if the page already has them. Sport detail: a `PosterHero` with the sport name and icon, then the match list.
- [ ] **Step 2:** `npx playwright test e2e/public.spec.ts`. Expected: PASS.
- [ ] **Step 3:** Commit: "Restyle sports pages".

### Task 12: Houses list and house detail with 3D badge

**Files:** Modify `.../[eventSlug]/houses/page.tsx`, `.../houses/[houseSlug]/page.tsx`. Create `src/components/three/scenes/Badge.tsx`.

**Interfaces:** Badge props `{ colour: string; logoUrl: string | null; name: string }`. The logo URL is `/api/public/media/${id}?w=640` when it exists (same route as `MediaImg`); a shield-shaped extrusion in the house colour with the logo texture or the initial on the face; slow rotation.
- [ ] **Step 1:** Houses list: a panel per house with a colour band, logo, rank and points (`CountUp`). House detail: a `PosterHero` with the house name, and `LazyScene scene="badge"` (fallback: logo or swatch tile) with the label `` `${house.name} badge` ``, then points history and matches as today.
- [ ] **Step 2:** `npx playwright test e2e/public.spec.ts`. Expected: PASS.
- [ ] **Step 3:** Commit: "Restyle houses pages with 3D house badge".

### Task 13: Not-found and error pages

**Files:** Modify `src/app/not-found.tsx`, `src/app/(public)/not-found.tsx`, `src/app/(public)/error.tsx`.
- [ ] **Step 1:** Poster style: a big Anton "404" or "Something broke", the heading text unchanged (`'Page not found'` is asserted), and a gold button home.
- [ ] **Step 2:** `npx playwright test e2e/public.spec.ts`. Expected: PASS.
- [ ] **Step 3:** Commit: "Restyle not-found and error pages".

### Task 14: Admin shell, login and change password with 3D backdrop

**Files:** Modify `src/components/admin/Shell.tsx`, `NavLinks.tsx`, `ScopeBar.tsx`, `src/app/admin/login/page.tsx`, `src/app/admin/change-password/page.tsx`. Create `src/components/three/scenes/Backdrop.tsx`.

**Interfaces:** Backdrop props `{}`: a dim, slowly turning crest plus drifting low-opacity hexagon particles, `pointer-events:none`, behind content at 35% opacity. It only goes on login, change-password and the two dashboards.
- [ ] **Step 1:** Shell: a navy sidebar on lg and a top bar on phones, crest and `BRAND.name`, gold active nav item, surface content area. Login: a split screen with the backdrop and crest on the left and the form panel on the right (stacked on phones, backdrop behind the heading only). Inputs and buttons come from Task 5's `ui/*` variants.
- [ ] **Step 2:** `npx playwright test e2e/event-workspace.spec.ts e2e/super-admin.spec.ts`. Expected: PASS.
- [ ] **Step 3:** Commit: "Restyle admin shell and login with 3D backdrop".

### Task 15: Branch admin dashboard and event workspace

**Files:** Modify `src/app/admin/(branch)/dashboard/page.tsx`, `src/app/admin/(branch)/events/[[...rest]]/page.tsx`, `src/components/admin/{FormField,ConfirmDialog}.tsx`, `src/components/admin/event/*.tsx`.
- [ ] **Step 1:** Dashboard: an Anton page title, stat panels with `CountUp`, the backdrop behind the header band only. Workspace: section tabs as chips, tables on `bg-raised` with readable row height, `SportIcon` beside sport names, `Swatch` beside houses, and record-winner buttons as large gold pills. No entrance animation on form fields or dialogs.
- [ ] **Step 2:** `SHOTS=/tmp/claude-1000/s/252290409348/scratchpad/admin npx playwright test e2e/event-workspace.spec.ts`. Expected: PASS. Review the mobile shots for overflow.
- [ ] **Step 3:** Commit: "Restyle branch admin dashboard and event workspace".

### Task 16: Super admin pages

**Files:** Modify `src/app/super-admin/{dashboard,admins,branches}/page.tsx`, `branches/new/page.tsx`, `branches/[branchId]/page.tsx`, `branches/[branchId]/events/[[...rest]]/page.tsx`, `src/components/admin/super/*.tsx`.
- [ ] **Step 1:** The same language as Task 15. The dashboard gets the backdrop header band and `CountUp` stats.
- [ ] **Step 2:** `npx playwright test e2e/super-admin.spec.ts e2e/event-workspace.spec.ts`. Expected: PASS.
- [ ] **Step 3:** Commit: "Restyle super admin pages".

### Task 17: Cleanup, docs and performance check

**Files:** Modify `brand/tokens.css` and `src/app/globals.css` (remove legacy aliases and dead utility classes; `grep -rn "paper\|ink-\|navy-\|azure-\|live-[0-9]" src` must return nothing), `PRODUCT.md` (Brand Commitments: the Fest Poster palette, gold accent, the no-yellow/red/green rule dropped 2026-12-07, typography Anton + Archivo), `brand/preview.html` (delete if stale).
- [ ] **Step 1:** Remove legacy tokens and classes. `npx tsc --noEmit && npm run lint`. Expected: clean.
- [ ] **Step 2:** `npm test && npx playwright test`. Expected: all PASS.
- [ ] **Step 3:** Run `npx next build`. Confirm that no public route's first-load JS includes three: `grep -l "WebGLRenderer" .next/static/chunks/*.js` must list only chunks that load lazily (none referenced by the route's initial `<script>` tags; check by `curl`-ing the page HTML and grepping its script srcs). Then `npx next start -p 3200` with the e2e DB seed and run `npx lighthouse http://localhost:3200/<route> --preset=perf --form-factor=mobile --only-categories=performance --output=json` on `/`, the event overview and the leaderboard. Expected: LCP < 2500ms, CLS < 0.1. If the podium or badge breaks the bar, render their fallback below `md` and re-measure.
- [ ] **Step 4:** Commit: "Remove legacy styles, update brand docs, verify mobile performance".
