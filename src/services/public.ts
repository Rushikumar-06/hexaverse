import 'server-only';
import { cache } from 'react';
import { isValidObjectId } from 'mongoose';
import { Announcement, Branch, Category, Event, House, Match, Round, Sport } from '@/models';
import { connectDb } from '@/lib/db';
import { kolkataStart, nextDay } from '@/lib/time';
import { dateSchema } from './events';
import { getLeaderboard } from './points';

/*
 * Anonymous reads. Everything event-scoped takes the event returned by getPublicEvent,
 * which is the only gate: published, active event of an active branch. Every query
 * projects public fields only.
 */

const BRANCH = 'name slug description logoMediaId';
const EVENT = 'branchId name slug description bannerMediaId rules guidelines startDate endDate lifecycleStatus';
const HOUSE = 'name slug colour logoMediaId description totalPoints';
const SPORT = 'name slug imageMediaId description rules';
const MATCH = 'sportId categoryId roundId house1Id house2Id scheduledAt playingArea house1Score house2Score winnerHouseId status updatedAt';
const PAGE_SIZE = 50;

export type PublicEvent = NonNullable<Awaited<ReturnType<typeof getPublicEvent>>>;

/** Active branches, each with how many of its published events are ongoing. */
export async function listPublicBranches() {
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
}

async function activeBranch(slug: string) {
  await connectDb();
  return Branch.findOne({ slug, deletionState: 'active' }).select(BRANCH).lean();
}

/** Branch with its published events, newest first. */
export const getPublicBranch = cache(async (slug: string) => {
  const branch = await activeBranch(slug);
  if (!branch) return null;
  const events = await Event.find({ branchId: branch._id, publicationState: 'published', deletionState: 'active' })
    .sort({ startDate: -1, _id: 1 })
    .select(EVENT)
    .lean();
  return { branch, events };
});

/** React.cache dedupes the layout's and page's lookup within one request. */
export const getPublicEvent = cache(async (branchSlug: string, eventSlug: string) => {
  const branch = await activeBranch(branchSlug);
  if (!branch) return null;
  const ev = await Event.findOne({ branchId: branch._id, slug: eventSlug, publicationState: 'published', deletionState: 'active' }).select(EVENT).lean();
  return ev ? { ...ev, branch } : null;
});

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const oid = (v: string | undefined) => (v && isValidObjectId(v) ? v : undefined);
const STATUSES = ['upcoming', 'ongoing', 'completed', 'postponed', 'cancelled'];

/** Filters straight from URL search params; invalid values mean "All". */
export function parseMatchFilters(sp: Record<string, string | string[] | undefined>) {
  const status = one(sp.status);
  const date = one(sp.date);
  const page = Math.trunc(Number(one(sp.page)));
  return {
    sport: oid(one(sp.sport)),
    category: oid(one(sp.category)),
    round: oid(one(sp.round)),
    house: oid(one(sp.house)),
    status: status && STATUSES.includes(status) ? status : undefined,
    date: date && dateSchema.safeParse(date).success ? date : undefined,
    page: Number.isSafeInteger(page) && page > 1 ? page : 1,
  };
}

export async function listPublicMatches(ev: PublicEvent, sp: Record<string, string | string[] | undefined>) {
  const { page, ...filters } = parseMatchFilters(sp);
  const q: Record<string, unknown> = { eventId: ev._id };
  if (filters.sport) q.sportId = filters.sport;
  if (filters.category) q.categoryId = filters.category;
  if (filters.round) q.roundId = filters.round;
  if (filters.status) q.status = filters.status;
  if (filters.house) q.$or = [{ house1Id: filters.house }, { house2Id: filters.house }];
  if (filters.date) q.scheduledAt = { $gte: kolkataStart(filters.date), $lt: kolkataStart(nextDay(filters.date)) };
  await connectDb();
  const [items, total] = await Promise.all([
    Match.find(q).sort({ scheduledAt: 1, _id: 1 }).skip((page - 1) * PAGE_SIZE).limit(PAGE_SIZE).select(MATCH).lean(),
    Match.countDocuments(q),
  ]);
  return { items, total, page, pageSize: PAGE_SIZE, filters };
}

const TODAY_LIMIT = 20;

/** The event's opening view: live now, the next upcoming, the latest results. */
export async function getPublicToday(ev: PublicEvent) {
  await connectDb();
  type S = 'ongoing' | 'upcoming' | 'completed';
  const by = (status: S, dir: 1 | -1) =>
    Match.find({ eventId: ev._id, status }).sort({ scheduledAt: dir, _id: dir }).limit(TODAY_LIMIT).select(MATCH).lean();
  const count = (status: S) => Match.countDocuments({ eventId: ev._id, status });
  const [now, next, results, nNow, nNext, nResults] = await Promise.all([
    by('ongoing', 1), by('upcoming', 1), by('completed', -1), count('ongoing'), count('upcoming'), count('completed'),
  ]);
  return { now, next, results, counts: { now: nNow, next: nNext, results: nResults } };
}

export async function getPublicMatch(ev: PublicEvent, matchId: string) {
  if (!isValidObjectId(matchId)) return null;
  await connectDb();
  return Match.findOne({ _id: matchId, eventId: ev._id }).select(MATCH).lean();
}

/** Every name a match list needs, loaded once per page instead of per match. */
export const getPublicLookups = cache(async (ev: PublicEvent) => {
  await connectDb();
  const [houses, sports, categories, rounds] = await Promise.all([
    House.find({ eventId: ev._id }).sort({ name: 1, _id: 1 }).select(HOUSE).lean(),
    Sport.find({ eventId: ev._id }).sort({ name: 1, _id: 1 }).select(SPORT).lean(),
    Category.find({ eventId: ev._id }).sort({ name: 1, _id: 1 }).select('sportId name').lean(),
    Round.find({ eventId: ev._id }).sort({ displayOrder: 1, name: 1, _id: 1 }).select('sportId categoryId name displayOrder').lean(),
  ]);
  return { houses, sports, categories, rounds };
});

export async function getPublicHouse(ev: PublicEvent, slug: string) {
  await connectDb();
  return House.findOne({ eventId: ev._id, slug }).select(HOUSE).lean();
}

export async function getPublicSport(ev: PublicEvent, slug: string) {
  await connectDb();
  const sport = await Sport.findOne({ eventId: ev._id, slug }).select(SPORT).lean();
  if (!sport) return null;
  const categories = await Category.find({ eventId: ev._id, sportId: sport._id }).sort({ name: 1, _id: 1 }).select('name').lean();
  return { ...sport, categories };
}

export const getPublicLeaderboard = (ev: PublicEvent) => getLeaderboard(String(ev._id));

/** Pinned (displayOrder) first, then newest. */
export const listPublicAnnouncements = cache(async (ev: PublicEvent) => {
  await connectDb();
  const list = await Announcement.find({ eventId: ev._id }).sort({ createdAt: -1, _id: -1 }).select('title message displayOrder createdAt updatedAt').lean();
  return list.sort((a, b) => (a.displayOrder ?? Infinity) - (b.displayOrder ?? Infinity));
});

