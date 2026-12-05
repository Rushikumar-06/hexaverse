---
version: 1
slug: "src-app-super-admin"
primary_target: "src/app/super-admin"
related_targets: ["src/components/admin"]
---

# Super Admin area

Scope: /super-admin/* (dashboard, branches, branch detail, admins) and the shared admin shell. Mode: Operate.
Audience/job: one Super Admin on a laptop creates branches, adds Branch Admins (password set by the Super Admin, no temporary passwords), moves/deactivates admins, sets passwords. Constraints: brand/tokens.css palette only (navy, azure, violet, magenta; never yellow/red/green); colour never the only signal; WCAG AA; touch targets ≥36–44px.

## Direction contract
THESIS: The admin is a quiet, dependable control room under the fest's navy banner. It refuses dashboard theatre (hero metrics, card grids): facts come as sentences and tables, and what needs action is named.
OWN-WORLD: A navy-950 header carries the logo. The ground is navy-50, with a navy-100 side rail and white panels on navy-200 hairlines. Azure-600 is reserved for actions and links. A violet-100 field marks "needs attention". Magenta marks destructive actions and errors. Typography is a system sans with tabular numerals.
STORY: The Super Admin sees how many branches, admins and events exist, which branches lack an admin (with a one-click fix), and can create, edit, move, deactivate or set passwords with explicit confirmations.
FIRST VIEWPORT: Navy header (logo, role line, name, Password, Log out). Left rail nav. A scope bar reading "All branches › …". The H1 "Overview" sits left with a primary "New branch" button right. Below: a one-sentence summary, the attention panel, then the branches table.
FORM: left-sidebar admin shell (user-chosen); position 1 of 1; seed: none (pinned) — world: "Use brand/tokens.css (navy/azure/violet/magenta; never yellow/red/green)"; layout: "Left sidebar (Recommended)" chosen by the user.
FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Event workspace (Phases 3–4)
Same world extended to /admin/events/* and /super-admin/branches/[id]/events/*. Deduct points uses a solid magenta button on purpose: a deduction is reversible but posting the wrong sign at a fest is the costly slip, so the sign must be unmistakable; the form returns to Add after each post. Phones get stacked match and ledger items, not scrolling tables.
