import { afterAll, beforeAll, beforeEach, expect, test } from 'vitest';
import { Event, Match, Sport } from '@/models';
import { createSport, listSports, removeSport, updateSport } from '@/services/sports';
import { clearTestDb, startTestDb, stopTestDb } from '../helpers/db';
import { admin, mkEvent, oid, sa } from '../helpers/world';

beforeAll(startTestDb);
afterAll(stopTestDb);
beforeEach(clearTestDb);

const football = { name: 'Football', slug: 'football' };

test('create, list, edit; slug frozen after first publish', async () => {
  const { b, e } = await mkEvent();
  const s = await createSport(admin(b), b, e, { ...football, rules: 'old client' });
  expect(s).not.toHaveProperty('rules');
  await Sport.collection.updateOne({ _id: s._id }, { $set: { rules: 'legacy rules' } });
  const listed = await listSports(sa, b, e);
  expect(listed.map((x) => x.slug)).toEqual(['football']);
  expect(listed[0]).not.toHaveProperty('rules');
  await Event.updateOne({ _id: e }, { firstPublishedAt: new Date() });
  await expect(updateSport(sa, b, e, String(s._id), { slug: 'soccer' })).rejects.toMatchObject({ status: 400 });
  const updated = await updateSport(sa, b, e, String(s._id), { name: 'Soccer', rules: 'old client' });
  expect(updated).toMatchObject({ name: 'Soccer', slug: 'football' });
  expect(updated).not.toHaveProperty('rules');
  expect(await Sport.collection.findOne({ _id: s._id })).toMatchObject({ rules: 'legacy rules' });
});

test('other branch admin → 403; duplicate slug → 409', async () => {
  const A = await mkEvent('a');
  const B = await mkEvent('b');
  await expect(createSport(admin(B.b), A.b, A.e, football)).rejects.toMatchObject({ status: 403 });
  await createSport(sa, A.b, A.e, football);
  await expect(createSport(sa, A.b, A.e, football)).rejects.toMatchObject({ status: 409 });
});

test('delete sport with a match → 409; else deleted', async () => {
  const { b, e } = await mkEvent();
  const s3 = await createSport(sa, b, e, { name: 'Kho', slug: 'kho' });
  await Match.create({ branchId: b, eventId: e, sportId: s3._id, house1Id: oid(), house2Id: oid(), scheduledAt: new Date() });
  await expect(removeSport(sa, b, e, String(s3._id))).rejects.toMatchObject({ status: 409, message: expect.stringMatching(/match/) });
  const s4 = await createSport(sa, b, e, { name: 'Polo', slug: 'polo' });
  await removeSport(sa, b, e, String(s4._id));
  expect(await Sport.exists({ _id: s4._id })).toBeNull();
});
