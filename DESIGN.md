---
name: Hexaverse
description: Floodlit night stadium for NIAT's house-vs-house sports fest
colors:
  midnight-navy: "#011931"
  navy-900: "#05223F"
  navy-800: "#0C3158"
  navy-600: "#2A4D7E"
  navy-hairline: "#D3DCE9"
  navy-fill: "#E7ECF4"
  porcelain: "#F4F6FA"
  card-white: "#FFFFFF"
  cobalt: "#1652F0"
  cobalt-pressed: "#0E40C6"
  cobalt-on-navy: "#6AA8FF"
  cobalt-wash: "#E2EBFF"
  signal-ice-text: "#0369A1"
  signal-ice: "#38C6FF"
  signal-ice-on-navy: "#8BDDFF"
  signal-ice-wash: "#DDF4FF"
  magenta: "#B5179E"
  magenta-on-navy: "#F38BE0"
  magenta-wash: "#FBE4F6"
  ink-muted: "#44587A"
  muted-on-navy: "#A6B6CF"
  input-border: "#8193B0"
typography:
  display:
    fontFamily: "Big Shoulders, system-ui, sans-serif"
    fontWeight: 800
    lineHeight: 0.92
    letterSpacing: "0.01em"
  kicker:
    fontFamily: "Hanken Grotesk, system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 700
    letterSpacing: "0.16em"
  body:
    fontFamily: "Hanken Grotesk, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    fontFeature: "tnum"
  label:
    fontFamily: "Hanken Grotesk, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 600
rounded:
  sm: "6px"
  md: "8px"
  lg: "10px"
  xl: "14px"
  2xl: "18px"
  3xl: "22px"
  full: "9999px"
spacing:
  page-x-phone: "16px"
  page-x-desktop: "24px"
  container: "72rem"
components:
  button-primary:
    backgroundColor: "{colors.cobalt}"
    textColor: "{colors.card-white}"
    rounded: "{rounded.lg}"
    height: "44px"
    padding: "0 20px"
  button-primary-hover:
    backgroundColor: "{colors.cobalt-pressed}"
  button-public-cta:
    backgroundColor: "{colors.cobalt}"
    textColor: "{colors.card-white}"
    rounded: "{rounded.full}"
    height: "48px"
    padding: "0 24px"
  button-destructive:
    backgroundColor: "{colors.magenta}"
    textColor: "{colors.card-white}"
    rounded: "{rounded.lg}"
    height: "44px"
  surface-card:
    backgroundColor: "{colors.card-white}"
    rounded: "{rounded.xl}"
  input:
    backgroundColor: "{colors.card-white}"
    rounded: "{rounded.lg}"
    height: "44px"
  status-ongoing:
    backgroundColor: "{colors.signal-ice}"
    textColor: "{colors.midnight-navy}"
    rounded: "{rounded.full}"
  status-completed:
    backgroundColor: "{colors.midnight-navy}"
    textColor: "{colors.card-white}"
    rounded: "{rounded.full}"
  status-upcoming:
    backgroundColor: "{colors.navy-fill}"
    textColor: "{colors.navy-800}"
    rounded: "{rounded.full}"
---

# Hexaverse design system

Source of truth: `brand/tokens.css` (colour, shadow, easing tokens) and `src/app/globals.css` (Tailwind `@theme` mapping and the utilities named below). This file describes the system as shipped; change the tokens first, then this file.

## Overview

**Creative north star: the floodlit night stadium.** Hero grounds are the logo's own midnight navy (`#011931`) with two slow floodlight glows and a faint hexagon grid; content sits on a light porcelain ground so phones stay readable in direct sunlight at the grounds. Titles read like stadium signage: tall, condensed, uppercase. One cobalt does every action. A single ice-blue "signal" colour is reserved for anything live, so "what's happening now" is findable at a glance.

Two modes share the system:
- **Public site** (spectators, phones outdoors): bold navy hero, scoreboard-style match cards, standings with point bars, bottom tab bar on phones.
- **Admin** (Branch Admins, Super Admin): the same tokens, quieter. A control-room dashboard, event tabs grouped "During the fest" / "Setup", a scope bar that always says which branch and event is being edited.

## Colors

- **Midnight navy** (`midnight-navy`, `navy-900/800/600`): brand fields (hero, header, footer, completed-match pill) and ink on light grounds.
- **Porcelain** (`porcelain`) is the page ground; **card white** is every surface. `navy-hairline` for dividers, `navy-fill` for subtle fills.
- **Cobalt** (`cobalt`, hover `cobalt-pressed`): buttons, links, focus rings, active tab ink. On navy use `cobalt-on-navy`.
- **Signal ice** (`signal-ice` family) owns every live state (live pill, live ring, live dot) and nothing else. Live text on white is `signal-ice-text`.
- **Magenta** replaces red for errors and destructive actions.
- **Banned in UI:** yellow, red and green. The logo artwork is the only exception, used as-is in full colour. **House colours** are admin data and can be anything; they are always shown next to the house name (swatch + text), never alone.
- Every text pair is WCAG AA: muted text `ink-muted` is 6.6:1 on porcelain, `muted-on-navy` 8.6:1 on navy, input borders `input-border` 3.1:1.
- A `.dark` theme maps the same roles onto navy (for projector or night use); the public site ships light.

## Typography

- **Display: Big Shoulders 800**, uppercase, line-height 0.92 (`display` utility). Page titles, hero lines, ranks, the brand wordmark. Never for body copy.
- **Kicker:** Hanken Grotesk 700, 13px, 0.16em tracking, uppercase (`kicker` utility). Section labels above titles, day headers in match lists.
- **Body: Hanken Grotesk**, tabular numerals site-wide (points and ranks line up). Body copy and list items use `text-wrap: pretty`.
- Rules and guidelines are admin plain text shown with `whitespace-pre-wrap`; never render admin text as HTML.

## Layout

- Mobile-first. Content column `max-w-6xl` (72rem) with 16px side padding on phones, 24px from `md`.
- Public event pages: tabs (Today, Matches, Standings, Houses, Sports, more) as a top tab row on desktop and a fixed bottom tab bar on phones (safe-area padded). The footer reserves space for the bar.
- Match lists are grouped by Kolkata calendar day under a kicker header with a hairline rule.
- Filters are a native GET form in a `<details>` disclosure; state lives in the URL.
- Admin: top bar (brand, role and branch, password, sign out), primary nav, scope bar breadcrumb, then the page. Settings forms end in a sticky save bar.
- Touch targets are at least 44px for primary controls and at least 24px for anything else.

## Elevation & Depth

Layered, navy-tinted shadows (`--shadow-sm/md/lg` in `brand/tokens.css`, all `rgb(1 25 49 / …)`): `sm` at rest on surfaces, `md` on forms and raised panels, `lg` on hover lift. The navy field has its own depth from the floodlight gradients; nothing else uses glow except live states (`live-ring`: ice border plus a soft ice glow).

## Shapes

Base radius 10px (`--radius`), scaled: cards `xl` (14px), hero panels `2xl`–`3xl`, buttons and inputs `lg`. Public calls to action and status pills are full pills. Hexagons appear only as the faint field grid and in the logo; do not add hexagon ornaments elsewhere.

## Components

- **Surface** (`surface` utility): white, 1px hairline border, `xl` radius, `shadow-sm`. One card style for the whole site. Linked surfaces add `lift` (rise 2px, deeper shadow, cobalt-tinted border on hover).
- **Buttons:** shadcn button, 44px default height, cobalt primary; `press` utility for the step-up/press feel. Destructive actions are magenta and always confirm in a dialog that names what is lost.
- **Match card:** scoreboard layout: day and sport/category/round line, status pill, the two houses with colour swatches, winner marked with text, not colour alone. Live matches get `live-ring`.
- **Status pill:** upcoming (navy fill), Live (signal ice with live dot), Final (navy), Postponed (dashed outline), Cancelled (outline, struck through). Always a text label.
- **Standings:** rank in display type, house swatch + name, points with a bar that fills on load.
- **Announcement ticker:** CSS marquee with a pause button (`aria-pressed`); static list under reduced motion.
- **Empty states:** a dashed surface with a one-line title and what will appear there; admin empty states include the action to fix them.
- **Focus:** 3px cobalt outline with 2px offset on every focusable element.

## Motion

CSS only, eased with `--ease-out` (`cubic-bezier(0.22, 1, 0.36, 1)`): hero entrance (`enter`), list deal-in (`deal`), floodlight drift, live ping, tab ink, standings bars, crest float. Everything decorative stops under `prefers-reduced-motion`; state changes still show.

## Do's and Don'ts

- Do keep signal ice for live things only; do pair every house colour and status with text.
- Do use the porcelain ground for content and navy for brand fields; keep body text on light grounds.
- Do reuse `surface`, `display`, `kicker`, `field` instead of new one-off styles.
- Don't use yellow, red or green anywhere except inside the logo image.
- Don't write "Hexaverse 3.0" in the UI; the name is "Hexaverse" (with "NIAT Sports Fest").
- Don't add JavaScript animation libraries or scroll-driven effects; motion is CSS and optional.
