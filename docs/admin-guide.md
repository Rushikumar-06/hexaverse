# Admin guide

Sign in at `/admin/login`. Sessions last at most 12 hours; after that, sign in again.

## Super Admin

- **Branches** (`/super-admin/branches`): create a branch (name, URL slug, logo). Deleting a branch removes all its events, houses, matches, points history, announcements and images, signs out its admins and disables their accounts. It cannot be undone.
- **Admins** (`/super-admin/admins`): create a Branch Admin with a password you choose (6+ characters) and tell them the password yourself. *Set password* replaces it and signs them out everywhere. *Deactivate* signs them out and blocks sign-in. Moving an admin to another branch also signs them out.
- **Dashboard**: branches without an active admin are listed so you can fix them. If it says deleted branches or events still have images waiting, ask the operator to run `scripts/resume-deletions.mts` (the content is already hidden from the site).
- A Super Admin can open any branch's events and do everything a Branch Admin can.

## Branch Admin

You only see your own branch.

### Set up an event

1. **Events → New event**: name, URL slug, dates (inclusive), description, rules, guidelines, banner. New events are **drafts**: invisible to the public.
2. **Setup → Houses**: add each house with a colour (and optional logo). **Setup → Sports**: add the sports.
3. **Setup → Settings → Publishing**: set *Published* when ready. Once an event has been published, its URL slug is fixed so shared links keep working; the display name can still change.
4. The event *Status* (upcoming / ongoing / completed) is set by hand and is independent of visibility.

### During the fest

- **Matches**: schedule house vs house on a day of the event, with optional category (men's / women's) and round (qualifier / semi-final / final). To finish a match, set *Completed* and choose the winner. If someone else changed the match since you opened it, you get "changed by someone else": reload and redo your change.
- **Leaderboard → points**: choose the house, *Add* or *Deduct*, the amount and a reason. Entries are never edited or deleted; correct a mistake with a new entry the other way. A house total can never go below 0. If your connection drops, press the button again: the same entry is never recorded twice. If you are told an earlier attempt was already recorded, check the history before posting again.
- **Announcements**: post news; set a display order to pin one to the top of the ticker.

Ties on the leaderboard go to the house that reached that total first.

### What visitors see

Public pages show published events only, and update when the visitor refreshes. Your changes appear on the next refresh.

### Your password

Use *Change password* in the top bar. Changing it signs out your other sessions.
