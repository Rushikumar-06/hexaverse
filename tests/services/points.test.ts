import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, beforeEach, expect, test } from 'vitest';
import { Event, House, PointTransaction } from '@/models';
import { createHouse } from '@/services/houses';
import { getLeaderboard, listPoints, postPoints } from '@/services/points';
import type { Actor } from '@/services/guard';
import { clearTestDb, startTestDb, stopTestDb } from '../helpers/db';
import { admin, mkEvent, sa } from '../helpers/world';

beforeAll(startTestDb);
afterAll(stopTestDb);
beforeEach(clearTestDb);

async function setup(slug = 'a') {
  const { b, e } = await mkEvent(slug);
  const red = String((await createHouse(sa, b, e, { name: 'Red', slug: 'red', colour: '#aa0000' }))._id);
  const blue = String((await createHouse(sa, b, e, { name: 'Blue', slug: 'blue', colour: '#0000aa' }))._id);
  const act = admin(b);
  const post = (houseId: string, amount: number, reason = 'r', by: Actor = act, requestId = randomUUID()) => postPoints(by, b, e, { houseId, amount, reason, requestId });
  const order = async () => (await getLeaderboard(e)).map((r) => [r.rank, r.house.name, r.house.totalPoints]);
  return { b, e, red, blue, act, post, order };
}

test('spec example: +100 → 100, −20 → 80, −90 rejected and balance stays 80', async () => {
  const w = await setup();
  expect(await w.post(w.red, 100, 'Football final victory')).toMatchObject({ amount: 100, balanceAfter: 100, reason: 'Football final victory' });
  expect(await w.post(w.red, -20, 'Rule violation')).toMatchObject({ balanceAfter: 80 });
  await expect(w.post(w.red, -90, 'x')).rejects.toMatchObject({ status: 400, message: expect.stringMatching(/negative/i) });
  expect((await House.findById(w.red))!.totalPoints).toBe(80);
  expect(await PointTransaction.countDocuments()).toBe(2);
});

test('amount 0, non-integer, unsafe → ZodError; empty reason → ZodError', async () => {
  const w = await setup();
  for (const amount of [0, 1.5, Number.MAX_SAFE_INTEGER + 1]) await expect(w.post(w.red, amount)).rejects.toMatchObject({ name: 'ZodError' });
  await expect(w.post(w.red, 5, '   ')).rejects.toMatchObject({ name: 'ZodError' });
});

test('overflow past MAX_SAFE_INTEGER → 400', async () => {
  const w = await setup();
  await w.post(w.red, Number.MAX_SAFE_INTEGER);
  await expect(w.post(w.red, 1)).rejects.toMatchObject({ status: 400 });
});

test('first to reach a total ranks higher; passing it moves up', async () => {
  const w = await setup();
  expect(await w.order()).toEqual([[1, 'Red', 0], [2, 'Blue', 0]]); // creation order
  await w.post(w.red, 100);
  await w.post(w.blue, 100);
  expect(await w.order()).toEqual([[1, 'Red', 100], [2, 'Blue', 100]]);
  await w.post(w.blue, 20);
  expect(await w.order()).toEqual([[1, 'Blue', 120], [2, 'Red', 100]]);
});

test('leaving a total and returning to it resets the tie-break position', async () => {
  const w = await setup();
  await w.post(w.red, 100);
  await w.post(w.blue, 100); // Blue sits at 100 from here
  await w.post(w.red, 10);
  await w.post(w.red, -10); // Red returns to 100 later than Blue
  expect(await w.order()).toEqual([[1, 'Blue', 100], [2, 'Red', 100]]);
});

test('replaying a requestId returns the same receipt and writes one row', async () => {
  const w = await setup();
  const rid = randomUUID();
  const r1 = await w.post(w.red, 30, 'Relay', w.act, rid);
  const r2 = await w.post(w.red, 30, 'Relay', w.act, rid);
  expect(r2).toEqual(r1);
  expect(await PointTransaction.countDocuments()).toBe(1);
  expect((await House.findById(w.red))!.totalPoints).toBe(30);
});

test('replay for an event being deleted → 404, not the old receipt', async () => {
  const w = await setup();
  const rid = randomUUID();
  await w.post(w.red, 30, 'Relay', w.act, rid);
  await Event.updateOne({ _id: w.e }, { deletionState: 'deleting' });
  await expect(w.post(w.red, 30, 'Relay', w.act, rid)).rejects.toMatchObject({ status: 404 });
});

test('same requestId with a different amount → 409, balance unchanged', async () => {
  const w = await setup();
  const rid = randomUUID();
  await w.post(w.red, 30, 'Relay', w.act, rid);
  await expect(w.post(w.red, 40, 'Relay', w.act, rid)).rejects.toMatchObject({ status: 409 });
  await expect(w.post(w.red, 30, 'Relay', admin(w.b), rid)).rejects.toMatchObject({ status: 409 });
  expect((await House.findById(w.red))!.totalPoints).toBe(30);
});

test('concurrent double-submit of one requestId → exactly one ledger row', async () => {
  const w = await setup();
  const rid = randomUUID();
  const rs = await Promise.allSettled(Array.from({ length: 5 }, () => w.post(w.red, 10, 'r', w.act, rid)));
  expect(rs.every((r) => r.status === 'fulfilled')).toBe(true);
  expect(await PointTransaction.countDocuments()).toBe(1);
  expect((await House.findById(w.red))!.totalPoints).toBe(10);
});

test('10 concurrent −30 on 100: never negative, ledger sum equals balance', async () => {
  const w = await setup();
  await w.post(w.red, 100);
  await Promise.allSettled(Array.from({ length: 10 }, () => w.post(w.red, -30)));
  const total = (await House.findById(w.red))!.totalPoints;
  const sum = (await PointTransaction.find({ houseId: w.red }).lean()).reduce((a, t) => a + t.amount, 0);
  expect(total).toBe(10);
  expect(sum).toBe(total);
});

test('house from another event → 404; other branch admin → 403', async () => {
  const w = await setup('a');
  const o = await setup('b');
  await expect(postPoints(sa, w.b, w.e, { houseId: o.red, amount: 5, reason: 'r', requestId: randomUUID() })).rejects.toMatchObject({ status: 404 });
  await expect(postPoints(o.act, w.b, w.e, { houseId: w.red, amount: 5, reason: 'r', requestId: randomUUID() })).rejects.toMatchObject({ status: 403 });
  await expect(listPoints(o.act, w.b, w.e)).rejects.toMatchObject({ status: 403 });
});

test('ledger: newest first, 50 per page, records admin name and direction', async () => {
  const w = await setup();
  for (let i = 1; i <= 52; i++) await w.post(w.red, i);
  const p1 = await listPoints(sa, w.b, w.e, { page: 1 });
  expect(p1).toMatchObject({ total: 52, page: 1, pageSize: 50 });
  expect(p1.items).toHaveLength(50);
  expect(p1.items[0]).toMatchObject({ amount: 52, adminName: 'Admin' });
  expect((await listPoints(sa, w.b, w.e, { page: 2 })).items.map((t) => t.amount)).toEqual([2, 1]);
});
