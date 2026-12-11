import { afterAll, beforeAll, beforeEach, expect, test } from 'vitest';
import { House, Match, PointTransaction } from '@/models';
import { createHouse } from '@/services/houses';
import { createSport, removeSport, updateSport } from '@/services/sports';
import { removeMatch, updateMatch } from '@/services/matches';
import { plan } from '@/services/bracket';
import { clearTestDb, startTestDb, stopTestDb } from '../helpers/db';
import { mkEvent, sa } from '../helpers/world';

beforeAll(startTestDb);
afterAll(stopTestDb);
beforeEach(clearTestDb);

const id = (d: { _id: unknown }) => String(d._id);
const NAMES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

async function setup(n = 4, sport: Record<string, unknown> = {}) {
  const { b, e } = await mkEvent();
  const h: string[] = [];
  for (const s of NAMES.slice(0, n)) h.push(id(await createHouse(sa, b, e, { name: s.toUpperCase(), slug: s, colour: '#123456' })));
  const sp = await createSport(sa, b, e, { name: 'Badminton', slug: 'bad', autoFixtures: true, ...sport });
  const get = async (slot: string, category: string | null = null) => (await Match.findOne({ eventId: e, sportId: sp._id, slot, category } as never).lean())!;
  /** Fill a match's open sides (if given) and complete it with `winner`. */
  const play = async (slot: string, winner: string, sides: [string?, string?] = [], category: string | null = null) => {
    const m = await get(slot, category);
    return updateMatch(sa, b, e, id(m), {
      revision: m.revision, status: 'completed', winnerHouseId: winner,
      ...(sides[0] ? { house1Id: sides[0] } : {}), ...(sides[1] ? { house2Id: sides[1] } : {}),
    });
  };
  const pts = async () => Object.fromEntries((await House.find({ eventId: e }).lean()).map((x) => [x.name, x.totalPoints]));
  return { b, e, h, sp, get, play, pts };
}

test('bracket size by house count', () => {
  expect([2, 3, 4, 5, 6, 7, 8].map((n) => plan(n).length)).toEqual([1, 3, 6, 7, 8, 9, 10]);
  expect(() => plan(1)).toThrow(/at least 2/);
  expect(() => plan(9)).toThrow(/up to 8/);
  // 6 houses: eliminators feed the second slot of each Round 1 match.
  const p = plan(6);
  const by = Object.fromEntries(p.map((m) => [m.slot, m]));
  expect(by.E1.round).toBeNull();
  expect(String(by.R1a.src2!.matchId)).toBe(String(by.E1._id));
  expect(String(by.R1b.src2!.matchId)).toBe(String(by.E2._id));
  expect(by.R1a.src1).toBeNull();
});

test('4 houses, team: winners and losers advance; final awards 7/5', async () => {
  const w = await setup();
  const [A, B, C, D] = w.h;
  expect(await Match.countDocuments({ eventId: w.e })).toBe(6);
  await w.play('R1a', A, [A, B]);
  await w.play('R1b', C, [C, D]);
  expect(await w.get('WM')).toMatchObject({ house1Id: expect.anything(), house2Id: expect.anything() });
  expect([String((await w.get('WM')).house1Id), String((await w.get('WM')).house2Id)]).toEqual([A, C]);
  expect([String((await w.get('LM')).house1Id), String((await w.get('LM')).house2Id)]).toEqual([B, D]);
  await w.play('WM', A);
  await w.play('LM', B);
  expect([String((await w.get('Q')).house1Id), String((await w.get('Q')).house2Id)]).toEqual([C, B]);
  await w.play('Q', B);
  expect([String((await w.get('F')).house1Id), String((await w.get('F')).house2Id)]).toEqual([A, B]);
  await w.play('F', A);
  expect(await w.pts()).toEqual({ A: 7, B: 5, C: 0, D: 0 });
  expect(await PointTransaction.find({ eventId: w.e }).sort({ _id: 1 }).select('reason -_id').lean()).toEqual([
    { reason: 'Badminton final: winner' }, { reason: 'Badminton final: runner-up' },
  ]);
});

test('solo final awards 5/3; each category is its own bracket', async () => {
  const w = await setup(2, { participation: 'solo', categories: 'both' });
  const [A, B] = w.h;
  expect(await Match.countDocuments({ eventId: w.e })).toBe(2);
  await w.play('F', B, [A, B], 'womens');
  expect(await w.pts()).toEqual({ A: 3, B: 5 });
  expect((await w.get('F', 'mens')).status).toBe('upcoming');
});

test('correcting a result moves the house forward until the next match starts', async () => {
  const w = await setup();
  const [A, B, C, D] = w.h;
  const r1 = await w.play('R1a', A, [A, B]);
  await updateMatch(sa, w.b, w.e, id(r1), { revision: r1.revision, winnerHouseId: B });
  expect(String((await w.get('WM')).house1Id)).toBe(B);
  expect(String((await w.get('LM')).house1Id)).toBe(A);
  await w.play('R1b', C, [C, D]);
  const wm = await w.get('WM');
  await updateMatch(sa, w.b, w.e, id(wm), { revision: wm.revision, status: 'ongoing' });
  const cur = await w.get('R1a');
  await expect(updateMatch(sa, w.b, w.e, id(cur), { revision: cur.revision, winnerHouseId: A })).rejects.toMatchObject({ status: 409, message: expect.stringMatching(/Winners' match.*reopen/i) });
  expect(String((await w.get('R1a')).winnerHouseId)).toBe(B); // nothing saved
});

test('changing or reopening the final reverses its points', async () => {
  const w = await setup(2);
  const [A, B] = w.h;
  const f = await w.play('F', A, [A, B]);
  const f2 = await updateMatch(sa, w.b, w.e, id(f), { revision: f.revision, winnerHouseId: B });
  expect(await w.pts()).toEqual({ A: 5, B: 7 });
  await updateMatch(sa, w.b, w.e, id(f2), { revision: f2.revision, status: 'upcoming' });
  expect(await w.pts()).toEqual({ A: 0, B: 0 });
  expect(await PointTransaction.countDocuments({ eventId: w.e })).toBe(8); // award 2, reverse 2 + award 2, reverse 2
});

test('fixture guards: fed sides, cancel, delete, duplicate starting house', async () => {
  const w = await setup();
  const [A, B] = w.h;
  const wm = await w.get('WM');
  await expect(updateMatch(sa, w.b, w.e, id(wm), { revision: wm.revision, house1Id: A })).rejects.toMatchObject({ status: 400, message: expect.stringMatching(/earlier match/) });
  await expect(updateMatch(sa, w.b, w.e, id(wm), { revision: wm.revision, status: 'cancelled' })).rejects.toMatchObject({ status: 400 });
  await expect(updateMatch(sa, w.b, w.e, id(wm), { revision: wm.revision, round: 'final' })).rejects.toMatchObject({ status: 400 });
  await expect(removeMatch(sa, w.b, w.e, id(wm))).rejects.toMatchObject({ status: 400 });
  const r1a = await w.get('R1a');
  await updateMatch(sa, w.b, w.e, id(r1a), { revision: r1a.revision, house1Id: A, house2Id: B });
  const r1b = await w.get('R1b');
  await expect(updateMatch(sa, w.b, w.e, id(r1b), { revision: r1b.revision, house1Id: A })).rejects.toMatchObject({ status: 400, message: expect.stringMatching(/starting place/) });
});

test('6 houses: eliminator winners take their Round 1 places', async () => {
  const w = await setup(6);
  const [A, B, , , E, F] = w.h;
  expect(await Match.countDocuments({ eventId: w.e })).toBe(8);
  await w.play('E1', E, [E, F]);
  expect(String((await w.get('R1a')).house2Id)).toBe(E);
  await w.play('R1a', A, [A]);
  expect(String((await w.get('LM')).house1Id)).toBe(E);
  expect(B).toBeTruthy();
});

test('rebuild after adding houses; started fixtures can’t be removed; delete sport takes untouched fixtures', async () => {
  const w = await setup(2);
  await createHouse(sa, w.b, w.e, { name: 'C', slug: 'c', colour: '#123456' });
  await createHouse(sa, w.b, w.e, { name: 'D', slug: 'd', colour: '#123456' });
  await updateSport(sa, w.b, w.e, id(w.sp), { rebuild: true });
  expect(await Match.countDocuments({ eventId: w.e })).toBe(6);
  await w.play('R1a', w.h[0], [w.h[0], w.h[1]]);
  await expect(updateSport(sa, w.b, w.e, id(w.sp), { autoFixtures: false })).rejects.toMatchObject({ status: 409 });
  await expect(removeSport(sa, w.b, w.e, id(w.sp))).rejects.toMatchObject({ status: 409 });

  const other = await createSport(sa, w.b, w.e, { name: 'Chess', slug: 'chess', autoFixtures: true });
  await removeSport(sa, w.b, w.e, id(other));
  expect(await Match.countDocuments({ sportId: other._id })).toBe(0);
});

test('duplicate sport: same name + solo/team + overlapping category is blocked', async () => {
  const { b, e } = await mkEvent();
  await createSport(sa, b, e, { name: 'Badminton', slug: 'b1', participation: 'solo', categories: 'mens' });
  await createSport(sa, b, e, { name: 'badminton ', slug: 'b2', participation: 'solo', categories: 'womens' });
  await createSport(sa, b, e, { name: 'Badminton', slug: 'b3', participation: 'team', categories: 'mens' });
  await createSport(sa, b, e, { name: 'Badminton', slug: 'b4', participation: 'team', categories: 'womens' });
  await expect(createSport(sa, b, e, { name: 'BADMINTON', slug: 'b5', participation: 'solo', categories: 'mens' }))
    .rejects.toMatchObject({ status: 409, message: expect.stringMatching(/Badminton \(Solo, Men's\) already exists/) });
  await expect(createSport(sa, b, e, { name: 'Badminton', slug: 'b6', participation: 'team', categories: 'both' })).rejects.toMatchObject({ status: 409 });
  const chess = await createSport(sa, b, e, { name: 'Chess', slug: 'chess', participation: 'solo', categories: 'mens' });
  await expect(updateSport(sa, b, e, id(chess), { name: 'Badminton' })).rejects.toMatchObject({ status: 409 });
});

test('fixtures date: used on creation, checked against the event, moves only upcoming fixtures', async () => {
  const w = await setup(2, { fixturesDate: '2026-12-11' });
  const day = async () => (await w.get('F')).scheduledAt.toISOString();
  expect(await day()).toBe('2026-12-10T18:30:00.000Z'); // 11 Dec, Asia/Kolkata
  await expect(updateSport(sa, w.b, w.e, id(w.sp), { fixturesDate: '2026-12-20' })).rejects.toMatchObject({ status: 400 });
  await updateSport(sa, w.b, w.e, id(w.sp), { fixturesDate: '2026-12-12' });
  expect(await day()).toBe('2026-12-11T18:30:00.000Z');
  await w.play('F', w.h[0], [w.h[0], w.h[1]]);
  await updateSport(sa, w.b, w.e, id(w.sp), { fixturesDate: null });
  expect(await day()).toBe('2026-12-11T18:30:00.000Z'); // completed match stays put
});
