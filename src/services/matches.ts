import 'server-only';
import { isValidObjectId, type ClientSession } from 'mongoose';
import { z } from 'zod';
import { Category, House, Match, Round, Sport } from '@/models';
import type { CategoryDoc } from '@/models/Category';
import type { EventDoc } from '@/models/Event';
import type { RoundDoc } from '@/models/Round';
import { AppError } from '@/lib/errors';
import { kolkataStart, nextDay, toKolkataDate } from '@/lib/time';
import { dateSchema, getEventForAdmin } from './events';
import { assertBranch, guardEvent, inEvent, withTx, type Actor } from './guard';

// Lower-cased so differently-cased spellings of one ObjectId compare equal.
const id = z.string().min(1).transform((s) => s.toLowerCase());
const score = z.number().min(0).nullable(); // zod numbers are finite
const fields = {
  sportId: id,
  categoryId: id.nullable(),
  roundId: id.nullable(),
  house1Id: id,
  house2Id: id,
  scheduledAt: z.iso.datetime({ offset: true }).transform((s) => new Date(s)),
  playingArea: z.string().trim().max(100),
  house1Score: score,
  house2Score: score,
  winnerHouseId: id.nullable(),
  status: z.enum(['upcoming', 'ongoing', 'completed', 'postponed', 'cancelled']),
};
const createInput = z.object(fields).partial({ categoryId: true, roundId: true, playingArea: true, house1Score: true, house2Score: true, winnerHouseId: true, status: true });
// Every edit carries the revision the admin opened (§5.7).
const patchInput = z.object(fields).partial().extend({ revision: z.number().int().min(0) });

type Next = {
  sportId: string; categoryId: string | null; roundId: string | null; house1Id: string; house2Id: string;
  scheduledAt: Date; playingArea: string; house1Score: number | null; house2Score: number | null;
  winnerHouseId: string | null; status: z.infer<typeof fields.status>;
};
const bad = (m: string) => new AppError(400, m);
const str = (v: unknown) => (v == null ? null : String(v));

/** Validates the complete resulting record, not just the patch. */
async function validateMatch(m: Next, ev: EventDoc, s: ClientSession) {
  if (m.house1Id === m.house2Id) throw bad('Choose two different houses');
  await inEvent(House, m.house1Id, String(ev._id), s, 'House');
  await inEvent(House, m.house2Id, String(ev._id), s, 'House');
  await inEvent(Sport, m.sportId, String(ev._id), s, 'Sport');
  if (m.categoryId) {
    const c = await inEvent<CategoryDoc>(Category, m.categoryId, String(ev._id), s, 'Category');
    if (String(c.sportId) !== m.sportId) throw bad('That category belongs to a different sport');
  }
  if (m.roundId) {
    const r = await inEvent<RoundDoc>(Round, m.roundId, String(ev._id), s, 'Round');
    if (String(r.sportId) !== m.sportId) throw bad('That round belongs to a different sport');
    if (r.categoryId && String(r.categoryId) !== m.categoryId) throw bad('That round belongs to a different category');
  }
  const day = toKolkataDate(m.scheduledAt);
  if (day < ev.startDate || day > ev.endDate) throw bad(`The match date is outside the event (${ev.startDate} to ${ev.endDate}). Extend the event dates first.`);
  if (m.status === 'completed') {
    if (m.house1Score == null || m.house2Score == null) throw bad('A completed match needs both final scores');
    if (m.house1Score === m.house2Score) throw bad('Final scores cannot be equal: draws are not allowed');
    if (!m.winnerHouseId) throw bad('Choose the winning house');
    if (m.winnerHouseId !== m.house1Id && m.winnerHouseId !== m.house2Id) throw bad('The winner must be one of the two houses');
  }
}

/** Only completed matches have a winner; reopening clears it. */
const settle = (m: Next): Next => (m.status === 'completed' ? m : { ...m, winnerHouseId: null });

export async function createMatch(actor: Actor, branchId: string, eventId: string, input: unknown) {
  assertBranch(actor, branchId);
  const d = createInput.parse(input);
  return withTx(async (s) => {
    const ev = await guardEvent(branchId, eventId, s);
    const next = settle({ categoryId: null, roundId: null, playingArea: '', house1Score: null, house2Score: null, winnerHouseId: null, status: 'upcoming', ...d });
    await validateMatch(next, ev, s);
    const [m] = await Match.create([{ ...next, branchId, eventId }], { session: s });
    return m.toObject();
  });
}

export async function updateMatch(actor: Actor, branchId: string, eventId: string, matchId: string, patch: unknown) {
  assertBranch(actor, branchId);
  const { revision, ...d } = patchInput.parse(patch);
  return withTx(async (s) => {
    const ev = await guardEvent(branchId, eventId, s);
    const cur = await inEvent<Record<string, unknown> & { revision: number }>(Match, matchId, eventId, s, 'Match');
    const stale = () => new AppError(409, 'This match was changed by someone else. Reload to see the latest version.');
    if (cur.revision !== revision) throw stale();
    const next = settle({
      sportId: String(cur.sportId), categoryId: str(cur.categoryId), roundId: str(cur.roundId),
      house1Id: String(cur.house1Id), house2Id: String(cur.house2Id), scheduledAt: cur.scheduledAt as Date,
      playingArea: cur.playingArea as string, house1Score: cur.house1Score as number | null, house2Score: cur.house2Score as number | null,
      winnerHouseId: str(cur.winnerHouseId), status: cur.status as Next['status'],
      ...d,
    });
    await validateMatch(next, ev, s);
    const m = await Match.findOneAndUpdate({ _id: matchId, eventId, revision }, { $set: next, $inc: { revision: 1 } }, { returnDocument: 'after', session: s }).lean();
    if (!m) throw stale();
    return m;
  });
}

export async function removeMatch(actor: Actor, branchId: string, eventId: string, matchId: string) {
  assertBranch(actor, branchId);
  await withTx(async (s) => {
    await guardEvent(branchId, eventId, s);
    await inEvent(Match, matchId, eventId, s, 'Match');
    await Match.deleteOne({ _id: matchId, eventId }, { session: s });
  });
}

const oidFilter = z.string().refine(isValidObjectId, 'Invalid id').optional();
export const matchFilters = z.object({
  sportId: oidFilter, categoryId: oidFilter, roundId: oidFilter, houseId: oidFilter,
  status: fields.status.optional(), date: dateSchema.optional(),
});

export async function listMatchesAdmin(actor: Actor, branchId: string, eventId: string, filters: unknown = {}) {
  const f = matchFilters.parse(filters);
  await getEventForAdmin(actor, branchId, eventId);
  const q: Record<string, unknown> = { eventId };
  for (const k of ['sportId', 'categoryId', 'roundId', 'status'] as const) if (f[k]) q[k] = f[k];
  if (f.houseId) q.$or = [{ house1Id: f.houseId }, { house2Id: f.houseId }];
  if (f.date) q.scheduledAt = { $gte: kolkataStart(f.date), $lt: kolkataStart(nextDay(f.date)) };
  return Match.find(q).sort({ scheduledAt: 1, _id: 1 }).lean();
}
