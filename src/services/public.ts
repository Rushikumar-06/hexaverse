import 'server-only';
import { cache } from 'react';
import { isValidObjectId } from 'mongoose';
import { Announcement, Branch, Event, House, Match, Sport } from '@/models';
import { connectDb } from '@/lib/db';
import { kolkataStart, nextDay } from '@/lib/time';
import { CATEGORIES, ROUNDS } from '@/lib/utils';
import { dateSchema } from './events';
import { getLeaderboard } from './points';
import { cached, eventTag, PUBLIC_TAG } from '@/lib/invalidate';

/*
 * Anonymous reads. Everything event-scoped takes the event returned by getPublicEvent,
 * which is the only gate: published, active event of an active branch. Every query
 * projects public fields only.
 *
 * Reads are cached (lib/invalidate.ts) and purged by every admin write, so a refresh
 * after a committed write shows it. Cached values are JSON: ids and dates are strings.
 */

const BRANCH = 'name slug description logoMediaId';
const EVENT = 'branchId name slug description bannerMediaId rules guidelines startDate endDate lifecycleStatus';
const HOUSE = 'name slug colour logoMediaId description totalPoints';
const SPORT = 'name slug imageMediaId description rules';
const MATCH = 'sportId category round house1Id house2Id scheduledAt winnerHouseId status updatedAt';
const PAGE_SIZE = 50;
const byEvent = (eventId: string) => eventTag(eventId);
const all = () => PUBLIC_TAG;

export type PublicEvent = NonNullable<Awaited<ReturnType<typeof getPublicEvent>>>;

/** Active branches, each with how many of its published events are ongoing. */
export const listPublicBranches = cached('branches', all, async () => {
  await connectDb();
  const [branches, live] = await Promise.all([
    Branch.find({ deletionState: 'active' }).sort({ name: 1, _id: 1 }).select(BRANCH).lean(),
    Event.aggregate<{ _id: unknown; n: number }>([
      { $match: { publicationState: 'published', deletionState: 'active', lifecycleStatus: 'ongoing' } },
      { $group: { _id: '$branchId', n: { $sum: 1 } } },
    ]),
  ]);
  const n = new Map(live.map((l) => [String(l._id), l.n]));
  return branches.map((b) => ({ ...b, liveEvents: n.get(String(b._id)) ?? 0 }));
});

/** Published, active events of one (valid) branch id, newest first. */
const branchEvents = cached('branchEvents', all, async (branchId: string) => {
  await connectDb();
  return Event.find({ branchId, publicationState: 'published', deletionState: 'active' }).sort({ startDate: -1, _id: 1 }).select(EVENT).lean();
});

// Slugs are resolved against cached lists, so URLs for things that don't exist never create cache entries.
// A miss falls back to one uncached indexed query (also picks up rows written outside the app).
const findBranch = async (slug: string) => {
  const hit = (await listPublicBranches()).find((b) => b.slug === slug);
  if (hit) return hit;
  await connectDb();
  return Branch.findOne({ slug, deletionState: 'active' }).select(BRANCH).lean();
};

/** Branch with its published events, newest first. */
export const getPublicBranch = cache(async (slug: string) => {
  const branch = await findBranch(slug);
  if (!branch) return null;
  return { branch, events: await branchEvents(String(branch._id)) };
});

/** React.cache dedupes the layout's and page's lookup within one request. */
export const getPublicEvent = cache(async (branchSlug: string, eventSlug: string) => {
  const branch = await findBranch(branchSlug);
  if (!branch) return null;
  const ev =
    (await branchEvents(String(branch._id))).find((e) => e.slug === eventSlug) ??
    (await Event.findOne({ branchId: branch._id, slug: eventSlug, publicationState: 'published', deletionState: 'active' }).select(EVENT).lean());
  return ev ? { ...ev, branch } : null;
});

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const oid = (v: string | undefined) => (v && isValidObjectId(v) ? v : undefined);
const STATUSES = ['upcoming', 'ongoing', 'completed', 'postponed', 'cancelled'];
const pick = (v: string | undefined, keys: object) => (v && Object.hasOwn(keys, v) ? v : undefined);

/** Filters straight from URL search params; invalid values mean "All". */
export function parseMatchFilters(sp: Record<string, string | string[] | undefined>) {
  const status = one(sp.status);
  const date = one(sp.date);
  const page = Math.trunc(Number(one(sp.page)));
  return {
    sport: oid(one(sp.sport)),
    category: pick(one(sp.category), CATEGORIES),
    round: pick(one(sp.round), ROUNDS),
    house: oid(one(sp.house)),
    status: status && STATUSES.includes(status) ? status : undefined,
    date: date && dateSchema.safeParse(date).success ? date : undefined,
    page: Number.isSafeInteger(page) && page > 1 ? page : 1,
  };
}

type MatchFilter = Omit<ReturnType<typeof parseMatchFilters>, 'page'>;

function matchQuery(eventId: string, filters: MatchFilter) {
  const q: Record<string, unknown> = { eventId };
  if (filters.sport) q.sportId = filters.sport;
  if (filters.category) q.category = filters.category;
  if (filters.round) q.round = filters.round;
  if (filters.status) q.status = filters.status;
  if (filters.house) q.$or = [{ house1Id: filters.house }, { house2Id: filters.house }];
  if (filters.date) q.scheduledAt = { $gte: kolkataStart(filters.date), $lt: kolkataStart(nextDay(filters.date)) };
  return q;
}

const matchCount = cached('matchCount', byEvent, async (eventId: string, filters: MatchFilter) => {
  await connectDb();
  return Match.countDocuments(matchQuery(eventId, filters));
});

const matchesPage = cached('matches', byEvent, async (eventId: string, filters: MatchFilter, page: number) => {
  await connectDb();
  return Match.find(matchQuery(eventId, filters)).sort({ scheduledAt: 1, _id: 1 }).skip((page - 1) * PAGE_SIZE).limit(PAGE_SIZE).select(MATCH).lean();
});

export async function listPublicMatches(ev: PublicEvent, sp: Record<string, string | string[] | undefined>) {
  const { page, ...filters } = parseMatchFilters(sp);
  // A well-formed id from another event would filter to nothing while every select shows "All": drop it.
  const { houses, sports } = await getPublicLookups(ev);
  if (filters.sport && !sports.some((x) => String(x._id) === filters.sport)) filters.sport = undefined;
  if (filters.house && !houses.some((x) => String(x._id) === filters.house)) filters.house = undefined;
  if (filters.date && (filters.date < ev.startDate || filters.date > ev.endDate)) filters.date = undefined;
  // Clamp before the page becomes part of a cache key: ?page past the end shows the last page.
  const total = await matchCount(String(ev._id), filters);
  const p = Math.min(page, Math.max(1, Math.ceil(total / PAGE_SIZE)));
  const items = total ? await matchesPage(String(ev._id), filters, p) : [];
  return { items, total, page: p, pageSize: PAGE_SIZE, filters };
}

const TODAY_LIMIT = 20;

/** The event's opening view: live now, the next upcoming, the latest results. */
const today = cached('today', byEvent, async (eventId: string) => {
  await connectDb();
  type S = 'ongoing' | 'upcoming' | 'completed';
  const by = (status: S, dir: 1 | -1) =>
    Match.find({ eventId, status }).sort({ scheduledAt: dir, _id: dir }).limit(TODAY_LIMIT).select(MATCH).lean();
  const count = (status: S) => Match.countDocuments({ eventId, status });
  const [now, next, results, nNow, nNext, nResults] = await Promise.all([
    by('ongoing', 1), by('upcoming', 1), by('completed', -1), count('ongoing'), count('upcoming'), count('completed'),
  ]);
  return { now, next, results, counts: { now: nNow, next: nNext, results: nResults } };
});
export const getPublicToday = (ev: PublicEvent) => today(String(ev._id));

/** Uncached single indexed read: caching by any well-formed id would let random ids fill the cache. */
export async function getPublicMatch(ev: PublicEvent, matchId: string) {
  if (!isValidObjectId(matchId)) return null;
  await connectDb();
  return Match.findOne({ _id: matchId, eventId: ev._id }).select(MATCH).lean();
}

/** Every name a match list needs, loaded once per page instead of per match. */
const lookups = cached('lookups', byEvent, async (eventId: string) => {
  await connectDb();
  const [houses, sports] = await Promise.all([
    House.find({ eventId }).sort({ name: 1, _id: 1 }).select(HOUSE).lean(),
    Sport.find({ eventId }).sort({ name: 1, _id: 1 }).select(SPORT).lean(),
  ]);
  return { houses, sports };
});
export const getPublicLookups = cache((ev: PublicEvent) => lookups(String(ev._id)));

export const getPublicHouse = async (ev: PublicEvent, slug: string) => (await getPublicLookups(ev)).houses.find((h) => h.slug === slug) ?? null;
export const getPublicSport = async (ev: PublicEvent, slug: string) => (await getPublicLookups(ev)).sports.find((x) => x.slug === slug) ?? null;

const leaderboard = cached('leaderboard', byEvent, getLeaderboard);
export const getPublicLeaderboard = (ev: PublicEvent) => leaderboard(String(ev._id));

/** Pinned (displayOrder) first, then newest. */
const announcements = cached('announcements', byEvent, async (eventId: string) => {
  await connectDb();
  const list = await Announcement.find({ eventId }).sort({ createdAt: -1, _id: -1 }).select('title message displayOrder createdAt updatedAt').lean();
  return list.sort((a, b) => (a.displayOrder ?? Infinity) - (b.displayOrder ?? Infinity));
});
export const listPublicAnnouncements = cache((ev: PublicEvent) => announcements(String(ev._id)));
