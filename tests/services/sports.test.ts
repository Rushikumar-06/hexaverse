import { afterAll, beforeAll, beforeEach, expect, test } from 'vitest';
import { Event, Match, Sport } from '@/models';
import { createSport, listSports, removeSport, updateSport } from '@/services/sports';
import { createCategory } from '@/services/categories';
import { createRound } from '@/services/rounds';
import { clearTestDb, startTestDb, stopTestDb } from '../helpers/db';
import { admin, mkEvent, oid, sa } from '../helpers/world';

beforeAll(startTestDb);
afterAll(stopTestDb);
beforeEach(clearTestDb);

const football = { name: 'Football', slug: 'football', rules: 'r' };

test('create, list, edit; slug frozen after first publish', async () => {
  const { b, e } = await mkEvent();
  const s = await createSport(admin(b), b, e, football);
  expect((await listSports(sa, b, e)).map((x) => x.slug)).toEqual(['football']);
  await Event.updateOne({ _id: e }, { firstPublishedAt: new Date() });
  await expect(updateSport(sa, b, e, String(s._id), { slug: 'soccer' })).rejects.toMatchObject({ status: 400 });
  expect(await updateSport(sa, b, e, String(s._id), { name: 'Soccer' })).toMatchObject({ name: 'Soccer', slug: 'football' });
});

test('other branch admin → 403; duplicate slug → 409', async () => {
  const A = await mkEvent('a');
  const B = await mkEvent('b');
  await expect(createSport(admin(B.b), A.b, A.e, football)).rejects.toMatchObject({ status: 403 });
  await createSport(sa, A.b, A.e, football);
  await expect(createSport(sa, A.b, A.e, football)).rejects.toMatchObject({ status: 409 });
});

test('delete sport with a category → 409; with a round → 409; with a match → 409; else deleted', async () => {
  const { b, e } = await mkEvent();
  const s1 = await createSport(sa, b, e, football);
  await createCategory(sa, b, e, { sportId: String(s1._id), name: "Men's" });
  await expect(removeSport(sa, b, e, String(s1._id))).rejects.toMatchObject({ status: 409, message: expect.stringMatching(/categor/) });
  const s2 = await createSport(sa, b, e, { name: 'Chess', slug: 'chess' });
  await createRound(sa, b, e, { sportId: String(s2._id), name: 'Final' });
  await expect(removeSport(sa, b, e, String(s2._id))).rejects.toMatchObject({ status: 409, message: expect.stringMatching(/round/) });
  const s3 = await createSport(sa, b, e, { name: 'Kho', slug: 'kho' });
  await Match.create({ branchId: b, eventId: e, sportId: s3._id, house1Id: oid(), house2Id: oid(), scheduledAt: new Date() });
  await expect(removeSport(sa, b, e, String(s3._id))).rejects.toMatchObject({ status: 409, message: expect.stringMatching(/match/) });
  const s4 = await createSport(sa, b, e, { name: 'Polo', slug: 'polo' });
  await removeSport(sa, b, e, String(s4._id));
  expect(await Sport.exists({ _id: s4._id })).toBeNull();
});
