import { afterAll, beforeAll, beforeEach, expect, test } from 'vitest';
import { House, Match } from '@/models';
import { createHouse } from '@/services/houses';
import { createSport } from '@/services/sports';
import { createMatch, listMatchesAdmin, removeMatch, updateMatch } from '@/services/matches';
import { clearTestDb, startTestDb, stopTestDb } from '../helpers/db';
import { admin, mkEvent, sa } from '../helpers/world';

beforeAll(startTestDb);
afterAll(stopTestDb);
beforeEach(clearTestDb);

const id = (d: { _id: unknown }) => String(d._id);

/** Event 2026-12-10..12 with houses red/blue/green, sports F and G. */
async function setup(slug = 'a') {
  const { b, e } = await mkEvent(slug);
  const [red, blue, green] = await Promise.all(['red', 'blue', 'green'].map((s) => createHouse(sa, b, e, { name: s, slug: s, colour: '#123456' })));
  const f = await createSport(sa, b, e, { name: 'F', slug: 'f' });
  const g = await createSport(sa, b, e, { name: 'G', slug: 'g' });
  const base = { sportId: id(f), house1Id: id(red), house2Id: id(blue), scheduledAt: '2026-12-11T10:00:00+05:30' };
  return { b, e, red: id(red), blue: id(blue), green: id(green), f: id(f), g: id(g), base };
}

test('match with no category or round is valid', async () => {
  const w = await setup();
  const m = await createMatch(admin(w.b), w.b, w.e, w.base);
  expect(m).toMatchObject({ status: 'upcoming', revision: 0, winnerHouseId: null, category: null, round: null });
});

test('same house twice → 400', async () => {
  const w = await setup();
  await expect(createMatch(sa, w.b, w.e, { ...w.base, house2Id: w.red })).rejects.toMatchObject({ status: 400 });
});

test('house or sport from another event → 404', async () => {
  const w = await setup('a');
  const o = await setup('b');
  await expect(createMatch(sa, w.b, w.e, { ...w.base, house2Id: o.blue })).rejects.toMatchObject({ status: 404 });
  await expect(createMatch(sa, w.b, w.e, { ...w.base, sportId: o.f })).rejects.toMatchObject({ status: 404 });
});

test('category and round are fixed choices', async () => {
  const w = await setup();
  expect(await createMatch(sa, w.b, w.e, { ...w.base, category: 'womens', round: 'qualifier' })).toMatchObject({ category: 'womens', round: 'qualifier' });
  await expect(createMatch(sa, w.b, w.e, { ...w.base, category: 'mixed' })).rejects.toMatchObject({ name: 'ZodError' });
  for (const round of ['quarter', 'eliminator', 'semi-final']) {
    await expect(createMatch(sa, w.b, w.e, { ...w.base, round })).rejects.toMatchObject({ name: 'ZodError' });
  }
});

test('scheduled outside event dates (Kolkata) → 400 "extend event dates first"', async () => {
  const w = await setup();
  // 2026-12-12 23:59 IST is inside; 2026-12-13 00:00 IST is outside.
  await expect(createMatch(sa, w.b, w.e, { ...w.base, scheduledAt: '2026-12-12T23:59:00+05:30' })).resolves.toBeTruthy();
  await expect(createMatch(sa, w.b, w.e, { ...w.base, scheduledAt: '2026-12-13T00:00:00+05:30' })).rejects.toMatchObject({ status: 400, message: expect.stringMatching(/extend the event dates/i) });
});

test('completing needs a winner of the two houses', async () => {
  const w = await setup();
  const m = await createMatch(sa, w.b, w.e, w.base);
  const r1 = await updateMatch(sa, w.b, w.e, id(m), { revision: 0, status: 'ongoing' });
  expect(r1).toMatchObject({ status: 'ongoing', revision: 1 });
  await expect(updateMatch(sa, w.b, w.e, id(m), { revision: 1, status: 'completed' })).rejects.toMatchObject({ status: 400, message: expect.stringMatching(/winning/i) });
  await expect(updateMatch(sa, w.b, w.e, id(m), { revision: 1, status: 'completed', winnerHouseId: w.green })).rejects.toMatchObject({ status: 400 });
  const done = await updateMatch(sa, w.b, w.e, id(m), { revision: 1, status: 'completed', winnerHouseId: w.red });
  expect(done).toMatchObject({ status: 'completed', revision: 2 });
  expect(String(done.winnerHouseId)).toBe(w.red);
});

test('stale revision → 409 and nothing changes', async () => {
  const w = await setup();
  const m = await createMatch(sa, w.b, w.e, w.base);
  await updateMatch(sa, w.b, w.e, id(m), { revision: 0, round: 'qualifier' });
  await expect(updateMatch(sa, w.b, w.e, id(m), { revision: 0, round: 'final' })).rejects.toMatchObject({ status: 409, message: expect.stringMatching(/reload/i) });
  await expect(updateMatch(sa, w.b, w.e, id(m), { round: 'final' })).rejects.toMatchObject({ name: 'ZodError' });
  expect(await Match.findById(m._id).lean()).toMatchObject({ round: 'qualifier', revision: 1 });
});

test('reopening a completed match clears the winner; completed results stay editable', async () => {
  const w = await setup();
  const m = await createMatch(sa, w.b, w.e, { ...w.base, status: 'completed', winnerHouseId: w.red });
  const fixed = await updateMatch(sa, w.b, w.e, id(m), { revision: 0, winnerHouseId: w.blue });
  expect(String(fixed.winnerHouseId)).toBe(w.blue);
  const reopened = await updateMatch(sa, w.b, w.e, id(m), { revision: 1, status: 'ongoing' });
  expect(reopened).toMatchObject({ status: 'ongoing', winnerHouseId: null });
  // A winner sent with a non-completed status is dropped, not stored.
  expect(await updateMatch(sa, w.b, w.e, id(m), { revision: 2, winnerHouseId: w.red })).toMatchObject({ winnerHouseId: null });
});

test('completing a match never changes points', async () => {
  const w = await setup();
  const m = await createMatch(sa, w.b, w.e, w.base);
  await updateMatch(sa, w.b, w.e, id(m), { revision: 0, status: 'completed', winnerHouseId: w.red });
  expect((await House.find({ eventId: w.e }).lean()).map((h) => h.totalPoints)).toEqual([0, 0, 0]);
});

test('rescheduling is an edit; moving outside the dates → 400', async () => {
  const w = await setup();
  const m = await createMatch(sa, w.b, w.e, w.base);
  const r = await updateMatch(sa, w.b, w.e, id(m), { revision: 0, scheduledAt: '2026-12-10T08:30:00+05:30' });
  expect(r.scheduledAt.toISOString()).toBe('2026-12-10T03:00:00.000Z');
  await expect(updateMatch(sa, w.b, w.e, id(m), { revision: 1, scheduledAt: '2026-12-20T08:30:00+05:30' })).rejects.toMatchObject({ status: 400 });
});

test('other branch admin → 403; match of another event → 404; delete works', async () => {
  const w = await setup('a');
  const o = await setup('b');
  const m = await createMatch(sa, w.b, w.e, w.base);
  await expect(createMatch(admin(o.b), w.b, w.e, w.base)).rejects.toMatchObject({ status: 403 });
  await expect(updateMatch(admin(o.b), w.b, w.e, id(m), { revision: 0 })).rejects.toMatchObject({ status: 403 });
  await expect(updateMatch(sa, o.b, o.e, id(m), { revision: 0 })).rejects.toMatchObject({ status: 404 });
  await expect(removeMatch(sa, o.b, o.e, id(m))).rejects.toMatchObject({ status: 404 });
  await removeMatch(admin(w.b), w.b, w.e, id(m));
  expect(await Match.countDocuments()).toBe(0);
});

test('admin list filters: sport, category, round, house, status, Kolkata date; sorted by time', async () => {
  const w = await setup();
  const a = await createMatch(sa, w.b, w.e, { ...w.base, scheduledAt: '2026-12-11T09:00:00+05:30', category: 'mens', round: 'final' });
  const b2 = await createMatch(sa, w.b, w.e, { ...w.base, sportId: w.g, house2Id: w.green, scheduledAt: '2026-12-10T23:30:00+05:30', status: 'postponed' });
  const names = async (f: object) => (await listMatchesAdmin(sa, w.b, w.e, f)).map((m) => String(m._id));
  expect(await names({})).toEqual([id(b2), id(a)]);
  expect(await names({ sportId: w.f })).toEqual([id(a)]);
  expect(await names({ category: 'mens', round: 'final' })).toEqual([id(a)]);
  expect(await names({ houseId: w.green })).toEqual([id(b2)]);
  expect(await names({ houseId: w.red })).toEqual([id(b2), id(a)]);
  expect(await names({ status: 'postponed' })).toEqual([id(b2)]);
  expect(await names({ date: '2026-12-10' })).toEqual([id(b2)]);
  await expect(listMatchesAdmin(sa, w.b, w.e, { sportId: 'junk' })).rejects.toMatchObject({ name: 'ZodError' });
});

test('same house via differently-cased id → 400 (ids are normalised)', async () => {
  const w = await setup();
  await expect(createMatch(sa, w.b, w.e, { ...w.base, house2Id: w.red.toUpperCase() })).rejects.toMatchObject({ status: 400 });
});

test('houses can be TBD until the match starts', async () => {
  const w = await setup();
  const m = await createMatch(sa, w.b, w.e, { ...w.base, house1Id: null, house2Id: null, round: 'winners-match' });
  expect(m).toMatchObject({ house1Id: null, house2Id: null, round: 'winners-match' });
  expect(await createMatch(sa, w.b, w.e, { sportId: w.f, house1Id: w.red, scheduledAt: w.base.scheduledAt })).toMatchObject({ house2Id: null });
  await expect(updateMatch(sa, w.b, w.e, id(m), { revision: 0, status: 'ongoing' })).rejects.toMatchObject({ status: 400 });
  await updateMatch(sa, w.b, w.e, id(m), { revision: 0, house1Id: w.red, house2Id: w.blue });
  expect(await updateMatch(sa, w.b, w.e, id(m), { revision: 1, status: 'completed', winnerHouseId: w.red })).toMatchObject({ winnerHouseId: expect.anything() });
});
