import { afterAll, beforeAll, beforeEach, expect, test } from 'vitest';
import { Branch, Event } from '@/models';
import { createHouse } from '@/services/houses';
import { createSport } from '@/services/sports';
import { createMatch, updateMatch } from '@/services/matches';
import { createAnnouncement } from '@/services/announcements';
import { postPoints } from '@/services/points';
import {
  getPublicBranch, getPublicEvent, getPublicHouse, getPublicLeaderboard, getPublicLookups, getPublicMatch,
  getPublicSport, getPublicToday, listPublicAnnouncements, listPublicBranches, listPublicMatches,
} from '@/services/public';
import { clearTestDb, startTestDb, stopTestDb } from '../helpers/db';
import { mkEvent, sa } from '../helpers/world';

beforeAll(startTestDb);
afterAll(stopTestDb);
beforeEach(clearTestDb);

const id = (d: { _id: unknown }) => String(d._id);

/** Published event in branch `slug` with houses red/blue/gold, sports f and g. */
async function world(slug = 'a', eventExtra: Record<string, unknown> = {}) {
  const { b, e } = await mkEvent(slug, { publicationState: 'published', ...eventExtra });
  const house = (s: string) => createHouse(sa, b, e, { name: s, slug: s, colour: '#123456' });
  const red = await house('red'); // sequential: creation order is the zero-point tie-break
  const blue = await house('blue');
  const gold = await house('gold');
  const f = await createSport(sa, b, e, { name: 'F', slug: 'f' });
  const g = await createSport(sa, b, e, { name: 'G', slug: 'g' });
  const m = (over: Record<string, unknown> = {}) =>
    createMatch(sa, b, e, { sportId: id(f), house1Id: id(red), house2Id: id(blue), scheduledAt: '2026-12-11T10:00:00+05:30', ...over });
  const evSlug = (await Event.findById(e).lean())!.slug;
  return { b, e, slug, evSlug, red: id(red), blue: id(blue), gold: id(gold), f: id(f), g: id(g), m };
}

const pub = async (w: { slug: string; evSlug: string }) => (await getPublicEvent(w.slug, w.evSlug))!;

test('branches: only active, public fields only', async () => {
  await Branch.create({ name: 'A', slug: 'a', description: 'd' });
  await Branch.create({ name: 'Gone', slug: 'gone', deletionState: 'deleting' });
  const list = await listPublicBranches();
  expect(list.map((b) => b.slug)).toEqual(['a']);
  expect(list[0]).not.toHaveProperty('guardVersion');
  expect(list[0]).not.toHaveProperty('deletionState');
  expect(await getPublicBranch('gone')).toBeNull();
  expect(await getPublicBranch('nope')).toBeNull();
});

test('branch page lists published active events only (completed included)', async () => {
  const pubd = await world('a');
  await mkEvent('a'); // draft
  await mkEvent('a', { publicationState: 'published', deletionState: 'deleting' });
  const done = await mkEvent('a', { publicationState: 'published', lifecycleStatus: 'completed' });
  const r = await getPublicBranch('a');
  expect(r!.events.map((e) => String(e._id)).sort()).toEqual([pubd.e, done.e].sort());
  expect(r!.events[0]).not.toHaveProperty('pointsSequence');
});

test('draft, deleting or wrong-branch event → null', async () => {
  const w = await world('a');
  const draft = await mkEvent('a');
  const draftSlug = (await Event.findById(draft.e).lean())!.slug;
  expect(await getPublicEvent('a', draftSlug)).toBeNull();
  await world('b');
  expect(await getPublicEvent('b', w.evSlug)).toBeNull(); // event of A under branch B
  await Branch.updateOne({ slug: 'a' }, { deletionState: 'deleting' });
  expect(await getPublicEvent('a', w.evSlug)).toBeNull();
});

test('completed published event is public; projection hides internals', async () => {
  const w = await world('a', { lifecycleStatus: 'completed' });
  const ev = await pub(w);
  expect(ev).toMatchObject({ name: 'E', lifecycleStatus: 'completed', branch: { slug: 'a' } });
  for (const k of ['guardVersion', 'pointsSequence', 'deletionState', 'publicationState', 'firstPublishedAt']) expect(ev).not.toHaveProperty(k);
});

test('match id from another event under this event → null; invalid id → null', async () => {
  const A = await world('a');
  const B = await world('b');
  const mb = await B.m();
  const ma = await A.m();
  expect(await getPublicMatch(await pub(A), id(mb))).toBeNull();
  expect(await getPublicMatch(await pub(A), 'not-an-id')).toBeNull();
  const got = await getPublicMatch(await pub(A), id(ma));
  expect(got).toMatchObject({ category: null, status: 'upcoming' });
  expect(got).not.toHaveProperty('revision');
  expect(got).not.toHaveProperty('branchId');
});

test('filters combine; invalid values are ignored; scoped to the event', async () => {
  const w = await world('a');
  const other = await world('b');
  await other.m();
  const a = await w.m({ category: 'mens' });
  const b = await w.m({ house2Id: w.gold, scheduledAt: '2026-12-12T09:00:00+05:30' });
  const c = await w.m({ sportId: w.g, house1Id: w.gold });
  await updateMatch(sa, w.b, w.e, id(c), { revision: 0, status: 'ongoing' });
  const ev = await pub(w);
  const ids = async (f: Record<string, string | string[] | undefined>) => (await listPublicMatches(ev, f)).items.map(id);
  expect(await ids({})).toEqual([id(a), id(c), id(b)]); // by time, then id
  expect(await ids({ house: w.gold })).toEqual([id(c), id(b)]);
  expect(await ids({ house: w.gold, sport: w.f })).toEqual([id(b)]);
  expect(await ids({ sport: w.f, category: 'mens' })).toEqual([id(a)]);
  expect(await ids({ status: 'ongoing' })).toEqual([id(c)]);
  expect(await ids({ date: '2026-12-12' })).toEqual([id(b)]);
  expect(await ids({ status: 'bogus', house: 'x', date: '2026-02-31', sport: ['zzz', w.g] })).toHaveLength(3);
  // Well-formed ids from another event are dropped, not silently filtered to nothing.
  const foreign = await listPublicMatches(ev, { house: other.red, sport: other.f });
  expect(foreign.items).toHaveLength(3);
  expect(foreign.filters).toMatchObject({ house: undefined, sport: undefined });
  const r = await listPublicMatches(ev, { house: w.gold, page: '1' });
  expect(r).toMatchObject({ total: 2, page: 1, pageSize: 50, filters: { house: w.gold } });
});

test('pagination: 50 per page; page past the end shows the last page', async () => {
  const w = await world('a');
  await Promise.all(Array.from({ length: 51 }, () => w.m()));
  const ev = await pub(w);
  expect((await listPublicMatches(ev, {})).items).toHaveLength(50);
  expect(await listPublicMatches(ev, { page: '2' })).toMatchObject({ total: 51, page: 2 });
  expect((await listPublicMatches(ev, { page: '2' })).items).toHaveLength(1);
  expect((await listPublicMatches(ev, { page: '-3' })).page).toBe(1);
  const past = await listPublicMatches(ev, { page: '99' });
  expect(past).toMatchObject({ total: 51, page: 2 });
  expect(past.items).toHaveLength(1);
});

test('lookups, house, sport, leaderboard and announcements are event-scoped', async () => {
  const w = await world('a');
  const other = await world('b');
  await createAnnouncement(sa, other.b, other.e, { title: 'elsewhere', message: 'm' });
  await createAnnouncement(sa, w.b, w.e, { title: 'here', message: 'm' });
  await postPoints(sa, w.b, w.e, { houseId: w.blue, amount: 5, reason: 'r', requestId: crypto.randomUUID() });
  const ev = await pub(w);
  const l = await getPublicLookups(ev);
  expect(l.houses.map((h) => h.slug)).toEqual(['blue', 'gold', 'red']);
  expect(l.sports.map((s) => s.slug)).toEqual(['f', 'g']);
  expect(await getPublicHouse(ev, 'red')).toMatchObject({ name: 'red' });
  expect(await getPublicHouse(ev, 'nope')).toBeNull();
  expect(await getPublicSport(ev, 'f')).toMatchObject({ name: 'F' });
  expect((await getPublicLeaderboard(ev)).map((r) => r.house.slug)).toEqual(['blue', 'red', 'gold']);
  const ann = await listPublicAnnouncements(ev);
  expect(ann.map((a) => a.title)).toEqual(['here']);
  expect(ann[0]).not.toHaveProperty('branchId');
});

test('today view: now = ongoing, next = upcoming soonest first, results = completed latest first', async () => {
  const w = await world('a');
  const live = await w.m({ scheduledAt: '2026-12-11T09:00:00+05:30' });
  await updateMatch(sa, w.b, w.e, id(live), { revision: 0, status: 'ongoing' });
  const later = await w.m({ scheduledAt: '2026-12-12T09:00:00+05:30' });
  const sooner = await w.m({ scheduledAt: '2026-12-11T15:00:00+05:30' });
  const r1 = await w.m({ scheduledAt: '2026-12-10T09:00:00+05:30' });
  const r2 = await w.m({ scheduledAt: '2026-12-10T12:00:00+05:30' });
  for (const r of [r1, r2]) await updateMatch(sa, w.b, w.e, id(r), { revision: 0, status: 'completed', winnerHouseId: w.red });
  await w.m({ status: 'postponed' });
  const t = await getPublicToday(await pub(w));
  expect(t.now.map(id)).toEqual([id(live)]);
  expect(t.next.map(id)).toEqual([id(sooner), id(later)]);
  expect(t.results.map(id)).toEqual([id(r2), id(r1)]);
  expect(t.counts).toEqual({ now: 1, next: 2, results: 2 });
});

test('branch list counts ongoing published events only', async () => {
  await world('a', { lifecycleStatus: 'ongoing' });
  await mkEvent('a', { lifecycleStatus: 'ongoing' }); // draft
  await world('b');
  const list = await listPublicBranches();
  expect(list.map((b) => [b.slug, b.liveEvents])).toEqual([['a', 1], ['b', 0]]);
});
