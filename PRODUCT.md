# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
- **Spectators and students (primary):** public visitors with no login. They check which houses play when, what's live, winners and the house leaderboard on their phones, mostly outdoors at the grounds in bright sunlight, during the fest.
- **Branch Admins:** they run one branch's events: scheduling matches, recording winners, posting points and writing announcements.
- **Super Admin:** manages branches and admin accounts across the college.

## Product Purpose
Hexaverse is one central sports event platform for a multi-branch college (NIAT). Each branch runs its own independent events, houses, matches, results, leaderboard and announcements. Success means a visitor can find "who plays when, and who's winning" in seconds and trust it after a refresh.

## Positioning
House-versus-house competition per event (no scores: a match is two houses and, once completed, a winner), with admins recording winners and awarding points by hand. The leaderboard is backed by a ledger and breaks ties by which house reached a total first. Every branch and event is fully isolated, and shareable links stay stable.

## Operating Context
- Used live during the fest; data changes often (results, points). There is no live push: a page refresh shows the latest data.
- 11–25 branches; up to 350–500 simultaneous visitors at peak.
- Full spec: `Hexaverse_Final_Project_Plan_v1.4.md`; plan: `docs/superpowers/plans/2026-12-05-hexaverse-platform.md`.

## Capabilities and Constraints
See the spec. Out of scope: registrations, rosters, brackets, draws, real-time push.

## Brand Commitments
- Name: **Hexaverse — NIAT Sports Fest** (never "Hexaverse 3.0" in the UI). Logo: `brand/hexaverse-logo.png` (transparent background with a soft glow; hexagon crest with four sports icons, orbiting arcs, "HEXAVERSE / NIAT SPORTS FEST" wordmark). `public/brand/hexaverse-mark.png` is the crest alone, for small sizes.
- The logo is used as-is, in full colour. It is the **only** place yellow, red and green appear.
- The site's own palette must not use yellow, red or green (user rule). Status and error colours use other hues, always with text or icon labels.
- House colours are admin-entered data and may be any colour (e.g. a real "Red House"). They are always paired with the house name.

## Evidence on Hand
- Logo PNG (transparent, trimmed to 1029×1024; crest mark 512×483). No vector or SVG yet.
- No photography supplied. Typography chosen for the redesign: Big Shoulders (display) + Hanken Grotesk (body).

## Accessibility & Inclusion
Must be readable on phones in direct sunlight: high contrast (WCAG AA minimum), large touch targets, colour never the only signal.
