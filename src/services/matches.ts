import 'server-only';
import { isValidObjectId, type ClientSession } from 'mongoose';
import { z } from 'zod';
import { House, Match, Sport } from '@/models';
import type { EventDoc } from '@/models/Event';
import { AppError } from '@/lib/errors';
import { currentRound, ROUND_KEYS } from '@/lib/utils';
import { kolkataStart, nextDay, toKolkataDate } from '@/lib/time';
import { dateSchema, getEventForAdmin } from './events';
import { assertBranch, denyVolunteer, guardEvent, logVolunteer, inEvent, withTx, type Actor } from './guard';
import { advance, checkBracketEdit } from './bracket';

// Lower-cased so differently-cased spellings of one ObjectId compare equal.
const id = z.string().min(1).transform((s) => s.toLowerCase());
const fields = {
  sportId: id,
  category: z.enum(['mens', 'womens']).nullable(),
  round: z.enum(ROUND_KEYS).nullable(),
  house1Id: id.nullable(), // null = to be decided
  house2Id: id.nullable(),
  scheduledAt: z.iso.datetime({ offset: true }).transform((s) => new Date(s)),
  winnerHouseId: id.nullable(),
  status: z.enum(['upcoming', 'ongoing', 'completed', 'postponed', 'cancelled']),
};
const createInput = z.object(fields).partial({ category: true, round: true, house1Id: true, house2Id: true, winnerHouseId: true, status: true });
// Every edit carries the revision the admin opened (§5.7).
const patchInput = z.object(fields).partial().extend({ revision: z.number().int().min(0) });

type Next = {
  sportId: string; category: z.infer<typeof fields.category>; round: z.infer<typeof fields.round>;
  house1Id: string | null; house2Id: string | null; scheduledAt: Date;
  winnerHouseId: string | null; status: z.infer<typeof fields.status>;
};
const bad = (m: string) => new AppError(400, m);
const str = (v: unknown) => (v == null ? null : String(v));

/** Validates the complete resulting record, not just the patch. */
async function validateMatch(m: Next, ev: EventDoc, s: ClientSession) {
  if (m.house1Id && m.house1Id === m.house2Id) throw bad('Choose two different houses');
  for (const h of [m.house1Id, m.house2Id]) if (h) await inEvent(House, h, String(ev._id), s, 'House');
  if ((!m.house1Id || !m.house2Id) && (m.status === 'ongoing' || m.status === 'completed')) throw bad('Choose both houses before starting or completing the match');
  await inEvent(Sport, m.sportId, String(ev._id), s, 'Sport');
  const day = toKolkataDate(m.scheduledAt);
  if (day < ev.startDate || day > ev.endDate) throw bad(`The match date is outside the event (${ev.startDate} to ${ev.endDate}). Extend the event dates first.`);
  if (m.status === 'completed') {
    if (!m.winnerHouseId) throw bad('Choose the winning house');
    if (m.winnerHouseId !== m.house1Id && m.winnerHouseId !== m.house2Id) throw bad('The winner must be one of the two houses');
  }
}

/** Only completed matches have a winner; reopening clears it. */
const settle = (m: Next): Next => (m.status === 'completed' ? m : { ...m, winnerHouseId: null });

export async function createMatch(actor: Actor, branchId: string, eventId: string, input: unknown) {
  assertBranch(actor, branchId, eventId);
  denyVolunteer(actor);
  const d = createInput.parse(input);
  return withTx(async (s) => {
    const ev = await guardEvent(branchId, eventId, s);
    const next = settle({ category: null, round: null, house1Id: null, house2Id: null, winnerHouseId: null, status: 'upcoming', ...d });
    await validateMatch(next, ev, s);
    const [m] = await Match.create([{ ...next, branchId, eventId }], { session: s });
    return m.toObject();
  });
}

export async function updateMatch(actor: Actor, branchId: string, eventId: string, matchId: string, patch: unknown) {
  assertBranch(actor, branchId, eventId);
  const { revision, ...d } = patchInput.parse(patch);
  return withTx(async (s) => {
    const ev = await guardEvent(branchId, eventId, s);
    const cur = await inEvent<Record<string, unknown> & { revision: number; slot?: string | null }>(Match, matchId, eventId, s, 'Match');
    const stale = () => new AppError(409, 'This match was changed by someone else. Reload to see the latest version.');
    if (cur.revision !== revision) throw stale();
    const next = settle({
      sportId: String(cur.sportId), category: (cur.category ?? null) as Next['category'], round: currentRound(cur.round),
      house1Id: str(cur.house1Id), house2Id: str(cur.house2Id), scheduledAt: cur.scheduledAt as Date,
      winnerHouseId: str(cur.winnerHouseId), status: cur.status as Next['status'],
      ...d,
    });
    await validateMatch(next, ev, s);
    await checkBracketEdit(s, cur as never, next);
    const m = await Match.findOneAndUpdate({ _id: matchId, eventId, revision }, { $set: next, $inc: { revision: 1 } }, { returnDocument: 'after', session: s }).lean();
    if (!m) throw stale();
    const before = { sportId: str(cur.sportId), category: cur.category ?? null, round: currentRound(cur.round), house1Id: str(cur.house1Id), house2Id: str(cur.house2Id),
      scheduledAt: cur.scheduledAt, winnerHouseId: str(cur.winnerHouseId), status: cur.status, revision: cur.revision };
    await logVolunteer(s, actor, { branchId, eventId, action: 'match.update', targetId: m._id, before, after: { ...next, revision: m.revision } });
    if (!cur.slot) return m;
    const sport = (await Sport.findById(m.sportId).session(s).lean())!;
    await advance(s, actor, cur as never, m as never, sport);
    return (await Match.findById(matchId).session(s).lean())!;
  });
}

export async function removeMatch(actor: Actor, branchId: string, eventId: string, matchId: string) {
  assertBranch(actor, branchId, eventId);
  denyVolunteer(actor);
  await withTx(async (s) => {
    await guardEvent(branchId, eventId, s);
    const m = await inEvent<{ slot?: string | null }>(Match, matchId, eventId, s, 'Match');
    if (m.slot) throw new AppError(400, 'This match is part of auto fixtures. Turn off auto fixtures or delete the sport instead.');
    await Match.deleteOne({ _id: matchId, eventId }, { session: s });
  });
}

const oidFilter = z.string().refine(isValidObjectId, 'Invalid id').optional();
export const matchFilters = z.object({
  sportId: oidFilter, category: fields.category.unwrap().optional(), round: fields.round.unwrap().optional(), houseId: oidFilter,
  status: fields.status.optional(), date: dateSchema.optional(),
});

export async function listMatchesAdmin(actor: Actor, branchId: string, eventId: string, filters: unknown = {}) {
  await getEventForAdmin(actor, branchId, eventId); // authorize before validating: out of scope is 403/404, never 400
  const f = matchFilters.parse(filters);
  const q: Record<string, unknown> = { eventId };
  for (const k of ['sportId', 'category', 'round', 'status'] as const) if (f[k]) q[k] = f[k];
  if (f.houseId) q.$or = [{ house1Id: f.houseId }, { house2Id: f.houseId }];
  if (f.date) q.scheduledAt = { $gte: kolkataStart(f.date), $lt: kolkataStart(nextDay(f.date)) };
  const matches = await Match.find(q).sort({ scheduledAt: 1, _id: 1 }).lean();
  return matches.map(m => ({ ...m, round: currentRound(m.round) }));
}
