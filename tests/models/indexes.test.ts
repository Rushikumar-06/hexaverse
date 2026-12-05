import { afterAll, beforeAll, beforeEach, expect, test } from 'vitest';
import { Types } from 'mongoose';
import * as models from '@/models';
import { clearTestDb, startTestDb, stopTestDb } from '../helpers/db';

const { Branch, House, User, PointTransaction } = models;

beforeAll(async () => {
  await startTestDb();
  await Promise.all(Object.values(models).map((m) => m.syncIndexes()));
});
afterAll(stopTestDb);
beforeEach(clearTestDb);

const dupError = { code: 11000 };

test('branch slug is globally unique', async () => {
  await Branch.create({ name: 'A', slug: 'hyd' });
  await expect(Branch.create({ name: 'B', slug: 'hyd' })).rejects.toMatchObject(dupError);
});

test('house slug unique per event, reusable across events', async () => {
  const branchId = new Types.ObjectId();
  const [e1, e2] = [new Types.ObjectId(), new Types.ObjectId()];
  const h = { branchId, name: 'Red', slug: 'red', colour: '#f00' };
  await House.create({ ...h, eventId: e1 });
  await House.create({ ...h, eventId: e2 });
  await expect(House.create({ ...h, eventId: e1 })).rejects.toMatchObject(dupError);
});

test('user email unique; point requestId unique per event', async () => {
  await User.create({ name: 'a', email: 'a@x.in', passwordHash: 'h', role: 'super_admin' });
  await expect(User.create({ name: 'b', email: 'a@x.in', passwordHash: 'h', role: 'super_admin' })).rejects.toMatchObject(dupError);
  const p = { branchId: new Types.ObjectId(), eventId: new Types.ObjectId(), houseId: new Types.ObjectId(), amount: 1, reason: 'r', adminId: new Types.ObjectId(), adminName: 'a', requestId: 'x', balanceAfter: 1, pointsReachedOrder: 1 };
  await PointTransaction.create(p);
  await expect(PointTransaction.create(p)).rejects.toMatchObject(dupError);
});

test('defaults: deletionState active, guardVersion 0, passwordHash hidden', async () => {
  const b = await Branch.create({ name: 'A', slug: 'a' });
  expect(b.deletionState).toBe('active');
  expect(b.guardVersion).toBe(0);
  await User.create({ name: 'a', email: 'z@x.in', passwordHash: 'secret', role: 'super_admin' });
  const u = await User.findOne({ email: 'z@x.in' }).lean();
  expect(u).not.toHaveProperty('passwordHash');
});
