import { afterAll, beforeAll, beforeEach, expect, test } from 'vitest';
import { Match, Round } from '@/models';
import { createSport } from '@/services/sports';
import { createCategory } from '@/services/categories';
import { createRound, listRounds, removeRound, updateRound } from '@/services/rounds';
import { clearTestDb, startTestDb, stopTestDb } from '../helpers/db';
import { admin, mkEvent, oid, sa } from '../helpers/world';

beforeAll(startTestDb);
afterAll(stopTestDb);
beforeEach(clearTestDb);

async function setup() {
  const w = await mkEvent();
  const s1 = await createSport(sa, w.b, w.e, { name: 'F', slug: 'f' });
  const s2 = await createSport(sa, w.b, w.e, { name: 'G', slug: 'g' });
  const c2 = await createCategory(sa, w.b, w.e, { sportId: String(s2._id), name: 'Men' });
  return { ...w, s1: String(s1._id), s2: String(s2._id), c2: String(c2._id) };
}

test('round with a category of another sport → 400', async () => {
  const w = await setup();
  await expect(createRound(sa, w.b, w.e, { sportId: w.s1, categoryId: w.c2, name: 'Final' })).rejects.toMatchObject({ status: 400 });
});

test('round with optional category; list ordered by displayOrder (unset last) then name', async () => {
  const w = await setup();
  await createRound(admin(w.b), w.b, w.e, { sportId: w.s1, name: 'Zeta' });
  await createRound(sa, w.b, w.e, { sportId: w.s2, categoryId: w.c2, name: 'Final', displayOrder: 2 });
  await createRound(sa, w.b, w.e, { sportId: w.s2, name: 'Qualifier', displayOrder: 1 });
  expect((await listRounds(sa, w.b, w.e)).map((r) => r.name)).toEqual(['Qualifier', 'Final', 'Zeta']);
});

test('unknown sport → 404; other branch admin → 403', async () => {
  const w = await setup();
  await expect(createRound(sa, w.b, w.e, { sportId: oid(), name: 'X' })).rejects.toMatchObject({ status: 404 });
  const B = await mkEvent('b');
  await expect(createRound(admin(B.b), w.b, w.e, { sportId: w.s1, name: 'X' })).rejects.toMatchObject({ status: 403 });
});

test('edit name and order; delete blocked by a match → 409', async () => {
  const w = await setup();
  const r = await createRound(sa, w.b, w.e, { sportId: w.s1, name: 'Semi' });
  expect(await updateRound(sa, w.b, w.e, String(r._id), { name: 'Semi-final', displayOrder: 3 })).toMatchObject({ name: 'Semi-final', displayOrder: 3 });
  await Match.create({ branchId: w.b, eventId: w.e, sportId: w.s1, roundId: r._id, house1Id: oid(), house2Id: oid(), scheduledAt: new Date() });
  await expect(removeRound(sa, w.b, w.e, String(r._id))).rejects.toMatchObject({ status: 409 });
  await Match.deleteMany({});
  await removeRound(sa, w.b, w.e, String(r._id));
  expect(await Round.countDocuments()).toBe(0);
});
