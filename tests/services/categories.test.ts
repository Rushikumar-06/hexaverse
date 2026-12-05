import { afterAll, beforeAll, beforeEach, expect, test } from 'vitest';
import { Category, Match } from '@/models';
import { createSport } from '@/services/sports';
import { createCategory, listCategories, removeCategory, updateCategory } from '@/services/categories';
import { createRound } from '@/services/rounds';
import { clearTestDb, startTestDb, stopTestDb } from '../helpers/db';
import { admin, mkEvent, oid, sa } from '../helpers/world';

beforeAll(startTestDb);
afterAll(stopTestDb);
beforeEach(clearTestDb);

test('category requires a sport of the same event (sport from event B → 404)', async () => {
  const A = await mkEvent('a');
  const B = await mkEvent('a');
  const sB = await createSport(sa, B.b, B.e, { name: 'F', slug: 'f' });
  await expect(createCategory(sa, A.b, A.e, { sportId: String(sB._id), name: 'Men' })).rejects.toMatchObject({ status: 404 });
  await expect(createCategory(sa, A.b, A.e, { sportId: 'nope', name: 'Men' })).rejects.toMatchObject({ status: 404 });
  const sA = await createSport(sa, A.b, A.e, { name: 'F', slug: 'f' });
  const c = await createCategory(admin(A.b), A.b, A.e, { sportId: String(sA._id), name: 'Men' });
  expect((await listCategories(sa, A.b, A.e)).map((x) => x.name)).toEqual(['Men']);
  expect(await updateCategory(sa, A.b, A.e, String(c._id), { name: 'Women' })).toMatchObject({ name: 'Women' });
  // Sport is fixed once created (rounds and matches depend on the pair).
  expect(String((await updateCategory(sa, A.b, A.e, String(c._id), { sportId: String(sB._id) })).sportId)).toBe(String(sA._id));
});

test('same name twice under one sport → 409', async () => {
  const { b, e } = await mkEvent();
  const s = await createSport(sa, b, e, { name: 'F', slug: 'f' });
  await createCategory(sa, b, e, { sportId: String(s._id), name: 'Men' });
  await expect(createCategory(sa, b, e, { sportId: String(s._id), name: 'Men' })).rejects.toMatchObject({ status: 409 });
});

test('delete category with a round or match → 409; else deleted', async () => {
  const { b, e } = await mkEvent();
  const s = await createSport(sa, b, e, { name: 'F', slug: 'f' });
  const c1 = await createCategory(sa, b, e, { sportId: String(s._id), name: 'A' });
  await createRound(sa, b, e, { sportId: String(s._id), categoryId: String(c1._id), name: 'Final' });
  await expect(removeCategory(sa, b, e, String(c1._id))).rejects.toMatchObject({ status: 409, message: expect.stringMatching(/round/) });
  const c2 = await createCategory(sa, b, e, { sportId: String(s._id), name: 'B' });
  await Match.create({ branchId: b, eventId: e, sportId: s._id, categoryId: c2._id, house1Id: oid(), house2Id: oid(), scheduledAt: new Date() });
  await expect(removeCategory(sa, b, e, String(c2._id))).rejects.toMatchObject({ status: 409, message: expect.stringMatching(/match/) });
  const c3 = await createCategory(sa, b, e, { sportId: String(s._id), name: 'C' });
  await removeCategory(sa, b, e, String(c3._id));
  expect(await Category.exists({ _id: c3._id })).toBeNull();
});
