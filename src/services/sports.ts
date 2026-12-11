import 'server-only';
import { z } from 'zod';
import { Match, Sport } from '@/models';
import type { SportDoc } from '@/models/Sport';
import type { ClientSession } from 'mongoose';
import { AppError, onDuplicate } from '@/lib/errors';
import { CATEGORIES } from '@/lib/utils';
import { kolkataStart } from '@/lib/time';
import { expandCategories, syncBrackets } from './bracket';
import { slugSchema } from './branches';
import { dateSchema, getEventForAdmin } from './events';
import { assertBranch, denyVolunteer, assertMedia, guardEvent, inEvent, withTx, type Actor } from './guard';

const sportInput = z.object({
  name: z.string().trim().min(1).max(100),
  slug: slugSchema,
  description: z.string().max(5000).optional(),
  imageMediaId: z.string().min(1).nullable().optional(),
  sportType: z.enum(['outdoor', 'indoor']).optional(),
  participation: z.enum(['solo', 'team']).optional(),
  categories: z.enum(['mens', 'womens', 'both']).nullable().optional(),
  autoFixtures: z.boolean().optional(),
  fixturesDate: dateSchema.nullable().optional(),
});
const updateInput = sportInput.partial().extend({ rebuild: z.boolean().optional() });
const SPORT_FIELDS = 'branchId eventId name slug imageMediaId description sportType participation categories autoFixtures fixturesDate createdAt updatedAt __v';
const dup = onDuplicate('That slug is already used by another sport in this event');
const norm = (n: string) => n.trim().replace(/\s+/g, ' ').toLowerCase();
const PART = { solo: 'Solo', team: 'Team' } as const;

function assertFixturesDate(ev: { startDate: string; endDate: string }, d: string | null | undefined) {
  if (d && (d < ev.startDate || d > ev.endDate)) throw new AppError(400, `Fixtures date must be within the event: ${ev.startDate} to ${ev.endDate}.`);
}

/** Same name (case/spacing ignored) + same solo/team + overlapping category = the same competition twice. */
async function assertNotDuplicate(s: ClientSession, eventId: string, sp: { name: string; participation?: string | null; categories?: string | null }, selfId?: string) {
  const part = sp.participation ?? 'team';
  const mine = expandCategories(sp.categories);
  const others = await Sport.find({ eventId, _id: { $ne: selfId } }).select('name participation categories').session(s).lean();
  const clash = others.find((o) => norm(o.name) === norm(sp.name) && (o.participation ?? 'team') === part && expandCategories(o.categories).some((c) => mine.includes(c)));
  if (clash) {
    const cats = expandCategories(clash.categories).map((c) => (c ? CATEGORIES[c] : 'no category')).join(' and ');
    throw new AppError(409, `${clash.name} (${PART[part as keyof typeof PART]}, ${cats}) already exists in this event. Edit that sport, or pick a different category or solo/team setting.`);
  }
}

export async function createSport(actor: Actor, branchId: string, eventId: string, input: unknown) {
  assertBranch(actor, branchId, eventId);
  denyVolunteer(actor);
  const data = sportInput.omit({ imageMediaId: true }).parse(input);
  return withTx(async (s) => {
    const ev = await guardEvent(branchId, eventId, s);
    assertFixturesDate(ev, data.fixturesDate);
    await assertNotDuplicate(s, eventId, data);
    const [doc] = await Sport.create([{ ...data, branchId, eventId }], { session: s }).catch(dup);
    await syncBrackets(s, ev, doc);
    return doc.toObject();
  });
}

export async function updateSport(actor: Actor, branchId: string, eventId: string, sportId: string, patch: unknown) {
  assertBranch(actor, branchId, eventId);
  denyVolunteer(actor);
  const { rebuild, ...data } = updateInput.parse(patch);
  return withTx(async (s) => {
    const ev = await guardEvent(branchId, eventId, s);
    const sp = await inEvent<SportDoc>(Sport, sportId, eventId, s, 'Sport');
    if (data.slug !== undefined && data.slug !== sp.slug && ev.firstPublishedAt) throw new AppError(400, 'slug cannot change after the event was published');
    // Final points were settled with the current type/participation; changing them would leave stale awards.
    const pointsChange = (data.sportType !== undefined && data.sportType !== (sp.sportType ?? 'outdoor'))
      || (data.participation !== undefined && data.participation !== (sp.participation ?? 'team'));
    if (pointsChange && await Match.exists({ eventId, sportId, 'awarded.0': { $exists: true } }).session(s))
      throw new AppError(409, 'Final points were already awarded for this sport. Reopen the final before changing indoor/outdoor or solo/team.');
    if (data.imageMediaId) await assertMedia(data.imageMediaId, branchId, eventId, s);
    assertFixturesDate(ev, data.fixturesDate);
    await assertNotDuplicate(s, eventId, { name: data.name ?? sp.name, participation: data.participation ?? sp.participation, categories: data.categories === undefined ? sp.categories : data.categories }, sportId);
    const doc = (await Sport.findByIdAndUpdate(sportId, { $set: data }, { returnDocument: 'after', session: s }).select(SPORT_FIELDS).lean().catch(dup))!;
    await syncBrackets(s, ev, doc as SportDoc, rebuild);
    // A new fixtures date moves the fixture matches that haven't started yet.
    if (data.fixturesDate !== undefined && data.fixturesDate !== (sp.fixturesDate ?? null))
      await Match.updateMany({ eventId, sportId, slot: { $ne: null }, status: 'upcoming' },
        { $set: { scheduledAt: kolkataStart(data.fixturesDate ?? ev.startDate) }, $inc: { revision: 1 } }, { session: s });
    return doc;
  });
}

export async function removeSport(actor: Actor, branchId: string, eventId: string, sportId: string) {
  assertBranch(actor, branchId, eventId);
  denyVolunteer(actor);
  await withTx(async (s) => {
    await guardEvent(branchId, eventId, s);
    await inEvent(Sport, sportId, eventId, s, 'Sport');
    // Untouched auto fixtures go with the sport; anything played or hand-made must be resolved first.
    if (await Match.exists({ eventId, sportId, $or: [{ slot: null }, { status: { $in: ['ongoing', 'completed'] } }] }).session(s))
      throw new AppError(409, 'This sport has matches. Delete them first.');
    await Match.deleteMany({ eventId, sportId }, { session: s });
    await Sport.deleteOne({ _id: sportId, eventId }, { session: s });
  });
}

export async function listSports(actor: Actor, branchId: string, eventId: string) {
  await getEventForAdmin(actor, branchId, eventId);
  return Sport.find({ eventId }).sort({ name: 1 }).select(SPORT_FIELDS).lean();
}
