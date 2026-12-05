---
version: 1
slug: "src-app-public"
primary_target: "src/app/(public)"
related_targets: ["src/components/public"]
---

# Public site

Scope: every public route (/, /branches, branch page, event pages: today, matches, match, leaderboard, houses, house, sports, sport, announcements, guidelines) plus their loading/error/not-found states. Mode: Operate.
Audience/job: students and spectators on phones outdoors in sunlight, no login: "when, where, who's winning" in seconds; share a match or event link. Refresh shows the latest data (no live push). Constraints: brand/tokens.css only (navy, azure, violet, magenta; never yellow/red/green outside the logo); house colours are data and always sit beside the house name; WCAG AA; text ≥14px, body 16px; touch targets ≥44px; works without JS (filters are a GET form).
User answers: event opens on today's matches; homepage is the branch list; avoid heavy decoration, admin-plainness, scrolling before the key facts, and small text.

## Direction contract
THESIS: The event is a sports app in the visitor's pocket: today's matches first, split Now / Next / Results, and everything else one thumb-tap away in a bottom tab bar. It refuses the event "landing page" (hero banner, about text first) and the admin table look.
OWN-WORLD: Navy-950 header fields carry the logo and event name; navy-50 ground; white match cards on navy-200 hairlines with house swatch + name rows and large tabular scores. Azure-600 marks the active tab and links. Violet-600 owns every live state and nothing else. Completed = navy "Final" pill; postponed dashed, cancelled struck, never hidden. System sans, heavy weights for scores.
STORY: A visitor opens an event link, sees what is live with scores and where, what is next and recent results, glances at the top three houses, then taps Matches (filters), Standings, Houses or Sports; a match link opens its own scoreboard page to share.
FIRST VIEWPORT: Navy header (branch line, event name, dates + lifecycle). Announcement ticker strip when present. A three-way Now·n / Next·n / Results·n switch. Match cards (sport·category·round + Live pill, two house rows with big scores, time · playing area). Standings top three below. Fixed bottom tabs: Today, Matches, Standings, Houses, Sports; on desktop the same tabs plus Announcements and Guidelines sit as a top strip under the header.
FORM: bottom-tab sports app; position 3 of 7; seed: e2b873156225264f
FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
