import { afterAll, beforeAll, beforeEach, expect, test } from 'vitest';
import { Event, House, Match, Media, PointTransaction } from '@/models';
import { createHouse, listHouses, removeHouse, updateHouse } from '@/services/houses';
import { clearTestDb, startTestDb, stopTestDb } from '../helpers/db';
import { admin, mkEvent, oid, sa } from '../helpers/world';

beforeAll(startTestDb);
afterAll(stopTestDb);
beforeEach(clearTestDb);

const red = { name: 'Red', slug: 'red', colour: '#aa2233' };

test('new house starts at 0 and gets a later sequence than the previous house', async () => {
  const { b, e } = await mkEvent();
  const h1 = await createHouse(sa, b, e, red);
  const h2 = await createHouse(admin(b), b, e, { ...red, name: 'Blue', slug: 'blue' });
  expect(h1).toMatchObject({ totalPoints: 0, pointsReachedOrder: 1 });
  expect(h2.pointsReachedOrder).toBeGreaterThan(h1.pointsReachedOrder);
  expect((await Event.findById(e))!.pointsSequence).toBe(2);
  expect((await listHouses(sa, b, e)).map((h) => h.slug)).toEqual(['blue', 'red']);
});

test('points fields cannot be set through create or update', async () => {
  const { b, e } = await mkEvent();
  const h = await createHouse(sa, b, e, { ...red, totalPoints: 500 });
  expect(h.totalPoints).toBe(0);
  expect((await updateHouse(sa, b, e, String(h._id), { totalPoints: 900, name: 'R' })).totalPoints).toBe(0);
});

test('bad colour → ZodError; duplicate slug in event → 409', async () => {
  const { b, e } = await mkEvent();
  await expect(createHouse(sa, b, e, { ...red, colour: 'red' })).rejects.toMatchObject({ name: 'ZodError' });
  await createHouse(sa, b, e, red);
  await expect(createHouse(sa, b, e, red)).rejects.toMatchObject({ status: 409 });
});

test('other branch admin → 403; event of other branch → 404; house of other event → 404', async () => {
  const A = await mkEvent('a');
  const B = await mkEvent('b');
  await expect(createHouse(admin(B.b), A.b, A.e, red)).rejects.toMatchObject({ status: 403 });
  await expect(createHouse(sa, B.b, A.e, red)).rejects.toMatchObject({ status: 404 });
  await expect(listHouses(admin(B.b), A.b, A.e)).rejects.toMatchObject({ status: 403 });
  const h = await createHouse(sa, A.b, A.e, red);
  const A2 = await mkEvent('a');
  await expect(updateHouse(sa, A2.b, A2.e, String(h._id), { name: 'x' })).rejects.toMatchObject({ status: 404 });
  await expect(removeHouse(sa, A2.b, A2.e, String(h._id))).rejects.toMatchObject({ status: 404 });
  await expect(updateHouse(sa, A.b, A.e, 'not-an-id', { name: 'x' })).rejects.toMatchObject({ status: 404 });
});

test('slug editable only before the event is first published', async () => {
  const { b, e } = await mkEvent();
  const h = await createHouse(sa, b, e, red);
  expect(await updateHouse(sa, b, e, String(h._id), { slug: 'crimson' })).toMatchObject({ slug: 'crimson' });
  await Event.updateOne({ _id: e }, { firstPublishedAt: new Date() });
  await expect(updateHouse(sa, b, e, String(h._id), { slug: 'scarlet' })).rejects.toMatchObject({ status: 400 });
  expect(await updateHouse(sa, b, e, String(h._id), { name: 'Crimson House' })).toMatchObject({ name: 'Crimson House', slug: 'crimson' });
});

test('logo must be media of this event', async () => {
  const { b, e } = await mkEvent();
  const h = await createHouse(sa, b, e, red);
  const media = (eventId: string | null) => Media.create({ branchId: b, eventId, cloudinaryPublicId: 'p', resourceType: 'image', deliveryType: 'authenticated', contentType: 'image/png', byteSize: 1 });
  await expect(updateHouse(sa, b, e, String(h._id), { logoMediaId: String((await media(null))._id) })).rejects.toMatchObject({ status: 404 });
  await expect(updateHouse(sa, b, e, String(h._id), { logoMediaId: '' })).rejects.toMatchObject({ name: 'ZodError' });
  const own = await media(e);
  expect(String((await updateHouse(sa, b, e, String(h._id), { logoMediaId: String(own._id) })).logoMediaId)).toBe(String(own._id));
  // Also accepted when creating.
  await expect(createHouse(sa, b, e, { ...red, slug: 'blue', logoMediaId: String((await media(null))._id) })).rejects.toMatchObject({ status: 404 });
  expect(String((await createHouse(sa, b, e, { ...red, slug: 'blue', logoMediaId: String(own._id) })).logoMediaId)).toBe(String(own._id));
});

test('delete: unreferenced house goes; house in a match or with ledger history → 409', async () => {
  const { b, e } = await mkEvent();
  const [h1, h2, h3] = await Promise.all(['a', 'b', 'c'].map((s) => createHouse(sa, b, e, { ...red, name: s, slug: s })));
  await Match.create({ branchId: b, eventId: e, sportId: oid(), house1Id: h1._id, house2Id: h2._id, scheduledAt: new Date() });
  await expect(removeHouse(sa, b, e, String(h2._id))).rejects.toMatchObject({ status: 409, message: expect.stringMatching(/match/) });
  await PointTransaction.create({ branchId: b, eventId: e, houseId: h3._id, amount: 0, reason: 'r', adminId: oid(), adminName: 'x', requestId: 'r1', balanceAfter: 0, pointsReachedOrder: 1 });
  await expect(removeHouse(sa, b, e, String(h3._id))).rejects.toMatchObject({ status: 409, message: expect.stringMatching(/points/) });
  await Match.deleteMany({});
  await removeHouse(sa, b, e, String(h1._id));
  expect(await House.countDocuments({ eventId: e })).toBe(2);
});
