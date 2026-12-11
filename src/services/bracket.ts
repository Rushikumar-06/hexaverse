import 'server-only';
import { Types, type ClientSession } from 'mongoose';
import { House, Match } from '@/models';
import type { EventDoc } from '@/models/Event';
import type { SportDoc } from '@/models/Sport';
import { AppError } from '@/lib/errors';
import { kolkataStart } from '@/lib/time';
import { CATEGORIES, currentRound, FINAL_POINTS, ROUNDS, slotName } from '@/lib/utils';
import { applyPoints } from './points';
import type { Actor } from './guard';

type Cat = keyof typeof CATEGORIES | null;
type Src = { matchId: Types.ObjectId; take: 'winner' | 'loser' } | null;
type Plan = { slot: string; round: keyof typeof ROUNDS | null; src1: Src; src2: Src };

/** 'both' → both categories; null → one bracket with no category. */
export const expandCategories = (c: string | null | undefined): Cat[] => (c === 'both' ? ['mens', 'womens'] : [(c ?? null) as Cat]);

const MAX_HOUSES = 8;

/**
 * Bracket for n houses. 4 houses: R1a, R1b → Winners' (WM) / Losers' (LM) match → Qualifier (L WM v W LM) → Final (W WM v W Q).
 * 5–8: n−4 opening matches feed core slots (s2, s4, s3, s1 in that order); the rest are byes the admin assigns.
 */
export function plan(n: number): (Plan & { _id: Types.ObjectId })[] {
  if (n < 2) throw new AppError(400, 'Add at least 2 houses before generating fixtures');
  if (n > MAX_HOUSES) throw new AppError(400, `Auto fixtures support up to ${MAX_HOUSES} houses`);
  const ids = new Map<string, Types.ObjectId>();
  const ref = (slot: string, take: 'winner' | 'loser'): Src => {
    if (!ids.has(slot)) ids.set(slot, new Types.ObjectId());
    return { matchId: ids.get(slot)!, take };
  };
  const W = (slot: string) => ref(slot, 'winner');
  const L = (slot: string) => ref(slot, 'loser');
  const withIds = (ps: Plan[]) => ps.map((p) => ({ ...p, _id: ids.get(p.slot) ?? new Types.ObjectId() }));
  if (n === 2) return withIds([{ slot: 'F', round: 'final', src1: null, src2: null }]);
  if (n === 3) return withIds([
    { slot: 'R1', round: 'round-1', src1: null, src2: null },
    { slot: 'Q', round: 'qualifier', src1: L('R1'), src2: null },
    { slot: 'F', round: 'final', src1: W('R1'), src2: W('Q') },
  ]);
  const core: Src[] = [null, null, null, null];
  const elims: Plan[] = [];
  [1, 3, 2, 0].slice(0, n - 4).forEach((pos, i) => {
    elims.push({ slot: `E${i + 1}`, round: null, src1: null, src2: null });
    core[pos] = W(`E${i + 1}`);
  });
  return withIds([
    ...elims,
    { slot: 'R1a', round: 'round-1', src1: core[0], src2: core[1] },
    { slot: 'R1b', round: 'round-1', src1: core[2], src2: core[3] },
    { slot: 'WM', round: 'winners-match', src1: W('R1a'), src2: W('R1b') },
    { slot: 'LM', round: 'losers-match', src1: L('R1a'), src2: L('R1b') },
    { slot: 'Q', round: 'qualifier', src1: L('WM'), src2: W('LM') },
    { slot: 'F', round: 'final', src1: W('WM'), src2: W('Q') },
  ]);
}

const bracketOf = (eventId: Types.ObjectId, sportId: Types.ObjectId, category: Cat) => ({ eventId, sportId, category, slot: { $ne: null } });
const catLabel = (c: Cat) => (c ? ` (${CATEGORIES[c]})` : '');

/** Makes the sport's brackets match its settings. `rebuild` regenerates untouched brackets (e.g. after adding houses). */
export async function syncBrackets(s: ClientSession, ev: EventDoc, sport: SportDoc, rebuild = false) {
  const want = sport.autoFixtures ? expandCategories(sport.categories) : [];
  const have = (await Match.distinct('category', { eventId: ev._id, sportId: sport._id, slot: { $ne: null } }).session(s)) as Cat[];
  for (const c of have) {
    if (want.includes(c) && !rebuild) continue;
    const q = bracketOf(ev._id, sport._id, c);
    if (await Match.exists({ ...q, status: { $in: ['ongoing', 'completed'] } }).session(s))
      throw new AppError(409, `The ${sport.name}${catLabel(c)} fixtures have already started, so they can't be removed or rebuilt.`);
    await Match.deleteMany(q, { session: s });
  }
  const left = rebuild ? [] : have;
  const n = want.some((c) => !left.includes(c)) ? await House.countDocuments({ eventId: ev._id }).session(s) : 0;
  for (const c of want) {
    if (left.includes(c)) continue;
    // Falls back to the event start if the event's dates moved past the saved fixtures date.
    const d = sport.fixturesDate && sport.fixturesDate >= ev.startDate && sport.fixturesDate <= ev.endDate ? sport.fixturesDate : ev.startDate;
    const scheduledAt = kolkataStart(d);
    const docs = plan(n).map((p) => ({ ...p, branchId: ev.branchId, eventId: ev._id, sportId: sport._id, category: c, scheduledAt }));
    await Match.insertMany(docs, { session: s });
  }
}

type M = {
  _id: Types.ObjectId; eventId: Types.ObjectId; sportId: Types.ObjectId; category: Cat; round: unknown; slot: string | null; branchId: Types.ObjectId;
  house1Id: unknown; house2Id: unknown; winnerHouseId: unknown; status: string; revision: number;
  src1?: Src; src2?: Src; awarded?: { houseId: Types.ObjectId; amount: number }[] | null;
};
type Next = { house1Id: string | null; house2Id: string | null; winnerHouseId: string | null; status: string; sportId: string; category: Cat; round: unknown };
const str = (v: unknown) => (v == null ? null : String(v));
const result = (m: { status: string; winnerHouseId: unknown; house1Id: unknown; house2Id: unknown }) => {
  if (m.status !== 'completed' || !m.winnerHouseId) return { winner: null, loser: null };
  const w = str(m.winnerHouseId);
  return { winner: w, loser: w === str(m.house1Id) ? str(m.house2Id) : str(m.house1Id) };
};

/** Bracket rules on an edit, checked before the match is saved. */
export async function checkBracketEdit(s: ClientSession, cur: M, next: Next) {
  if (!cur.slot) return;
  if (next.sportId !== String(cur.sportId) || next.category !== (cur.category ?? null) || next.round !== currentRound(cur.round))
    throw new AppError(400, 'Fixture matches keep their sport, category and round');
  if (next.status === 'cancelled') throw new AppError(400, 'A fixture match can’t be cancelled. Mark it done with the walkover winner instead.');
  for (const side of [1, 2] as const) {
    const k = `house${side}Id` as const;
    if (next[k] === str(cur[k])) continue;
    if (cur[`src${side}`]) throw new AppError(400, `House ${side} comes from an earlier match and fills in automatically`);
    if (next[k] && (await Match.exists({
      ...bracketOf(cur.eventId, cur.sportId, cur.category ?? null), _id: { $ne: cur._id },
      $or: [{ house1Id: next[k], src1: null }, { house2Id: next[k], src2: null }],
    }).session(s))) throw new AppError(400, 'That house already has a starting place in these fixtures');
  }
}

/** After a fixture match is saved: move winner/loser forward, and settle final points. */
export async function advance(s: ClientSession, actor: Actor, cur: M, saved: M, sport: SportDoc) {
  if (!cur.slot) return;
  const before = result(cur);
  const after = result(saved);
  if (before.winner !== after.winner || before.loser !== after.loser) {
    const targets = await Match.find({ eventId: cur.eventId, $or: [{ 'src1.matchId': cur._id }, { 'src2.matchId': cur._id }] }).session(s).lean();
    for (const t of targets) {
      const set: Record<string, string | null> = {};
      for (const side of [1, 2] as const) {
        const src = t[`src${side}`];
        if (src && String(src.matchId) === String(cur._id)) set[`house${side}Id`] = after[src.take as 'winner' | 'loser'];
      }
      const moved = await Match.findOneAndUpdate(
        { _id: t._id, status: { $in: ['upcoming', 'postponed'] } }, { $set: set, $inc: { revision: 1 } }, { session: s },
      );
      if (!moved) throw new AppError(409, `The ${slotName(t.slot!)} has already started. Reopen it first.`);
    }
  }
  if (cur.slot !== 'F') return;
  const [wPts, rPts] = FINAL_POINTS[(sport.sportType ?? 'outdoor') as 'outdoor' | 'indoor'][(sport.participation ?? 'team') as 'team' | 'solo'];
  const want = after.winner ? [{ houseId: after.winner, amount: wPts }, { houseId: after.loser!, amount: rPts }] : [];
  const had = (cur.awarded ?? []).map((a) => ({ houseId: String(a.houseId), amount: a.amount }));
  if (JSON.stringify(had) === JSON.stringify(want)) return;
  const what = `${sport.name}${catLabel(cur.category ?? null)}`;
  let i = 0;
  const post = (houseId: string, amount: number, reason: string) =>
    applyPoints(s, String(cur.eventId), actor, { branchId: String(cur.branchId), houseId, amount, reason, requestId: `final:${cur._id}:${cur.revision}:${i++}` });
  for (const a of had) await post(a.houseId, -a.amount, `Correction: ${what} final result changed`);
  for (const [j, a] of want.entries()) await post(a.houseId, a.amount, `${what} final: ${j === 0 ? 'winner' : 'runner-up'}`);
  await Match.updateOne({ _id: cur._id }, { $set: { awarded: want } }, { session: s });
}
