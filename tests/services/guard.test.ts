import { afterAll, beforeAll, beforeEach, expect, test } from 'vitest';
import { Types } from 'mongoose';
import { Branch, Event, User } from '@/models';
import { assertBranch, guardBranch, guardEvent, requireActor, requireSuperAdmin, withTx, type Actor } from '@/services/guard';
import { clearTestDb, startTestDb, stopTestDb } from '../helpers/db';

beforeAll(startTestDb);
afterAll(stopTestDb);
beforeEach(clearTestDb);

const session = (uid: string, sv = 0) => async () => ({ uid, sv, at: Date.now(), expires: '' });
const mkBranch = (slug: string) => Branch.create({ name: slug, slug });
const mkAdmin = (branchId: Types.ObjectId, extra = {}) =>
  User.create({ name: 'Ann', email: `${Math.random()}@x.in`, passwordHash: 'h', role: 'branch_admin', branchId, ...extra });
const mkEvent = (branchId: Types.ObjectId, extra = {}) =>
  Event.create({ branchId, name: 'E', slug: `e${Math.random()}`.replace('.', ''), startDate: '2026-03-01', endDate: '2026-03-03', ...extra });

test('valid branch admin session → actor', async () => {
  const b = await mkBranch('a');
  const u = await mkAdmin(b._id);
  expect(await requireActor(session(u.id))).toEqual({ id: u.id, name: 'Ann', role: 'branch_admin', branchId: b.id, eventId: null });
});

test('no session / unknown user → 401', async () => {
  await expect(requireActor(async () => null)).rejects.toMatchObject({ status: 401 });
  await expect(requireActor(session('64b000000000000000000000'))).rejects.toMatchObject({ status: 401 });
  await expect(requireActor(session('not-an-id'))).rejects.toMatchObject({ status: 401 });
});

test('session past the absolute 12h lifetime → 401', async () => {
  const b = await mkBranch('a');
  const u = await mkAdmin(b._id);
  await expect(requireActor(async () => ({ uid: u.id, sv: 0, at: Date.now() - 13 * 3600_000 }))).rejects.toMatchObject({ status: 401 });
  await expect(requireActor(async () => ({ uid: u.id, sv: 0 }))).rejects.toMatchObject({ status: 401 });
});

test('deactivated user → 401', async () => {
  const u = await mkAdmin((await mkBranch('a'))._id, { active: false });
  await expect(requireActor(session(u.id))).rejects.toMatchObject({ status: 401 });
});

test('bumped sessionVersion → 401', async () => {
  const u = await mkAdmin((await mkBranch('a'))._id, { sessionVersion: 1 });
  await expect(requireActor(session(u.id, 0))).rejects.toMatchObject({ status: 401 });
});

test('reassigned admin (branch changed + sv bump) → old session 401', async () => {
  const [a, b] = [await mkBranch('a'), await mkBranch('b')];
  const u = await mkAdmin(a._id);
  await User.updateOne({ _id: u._id }, { branchId: b._id, $inc: { sessionVersion: 1 } });
  await expect(requireActor(session(u.id, 0))).rejects.toMatchObject({ status: 401 });
  expect((await requireActor(session(u.id, 1))).branchId).toBe(b.id);
});

test('branch admin of a deleting branch → 401', async () => {
  const b = await Branch.create({ name: 'a', slug: 'a', deletionState: 'deleting' });
  const u = await mkAdmin(b._id);
  await expect(requireActor(session(u.id))).rejects.toMatchObject({ status: 401 });
});

test('requireSuperAdmin rejects branch admin with 403', async () => {
  const u = await mkAdmin((await mkBranch('a'))._id);
  await expect(requireSuperAdmin(session(u.id))).rejects.toMatchObject({ status: 403 });
  const s = await User.create({ name: 'S', email: 's@x.in', passwordHash: 'h', role: 'super_admin' });
  expect((await requireSuperAdmin(session(s.id))).role).toBe('super_admin');
});

test('assertBranch: other branch → 403; own branch and super admin pass', () => {
  const a: Actor = { id: '1', name: 'a', role: 'branch_admin', branchId: 'A' };
  expect(() => assertBranch(a, 'B')).toThrow(expect.objectContaining({ status: 403 }));
  expect(() => assertBranch(a, 'A')).not.toThrow();
  expect(() => assertBranch({ ...a, role: 'super_admin', branchId: null }, 'B')).not.toThrow();
});

test('guardEvent: event of another branch → 404; bumps guardVersion', async () => {
  const [a, b] = [await mkBranch('a'), await mkBranch('b')];
  const ev = await mkEvent(a._id);
  await expect(withTx((s) => guardEvent(b.id, ev.id, s))).rejects.toMatchObject({ status: 404 });
  const got = await withTx((s) => guardEvent(a.id, ev.id, s));
  expect(got.guardVersion).toBe(1);
  await expect(withTx((s) => guardEvent(a.id, 'junk', s))).rejects.toMatchObject({ status: 404 });
});

test('guardEvent on deleting event → 404; guardBranch on deleting branch → 404', async () => {
  const a = await mkBranch('a');
  const ev = await mkEvent(a._id, { deletionState: 'deleting' });
  await expect(withTx((s) => guardEvent(a.id, ev.id, s))).rejects.toMatchObject({ status: 404 });
  await Branch.updateOne({ _id: a._id }, { deletionState: 'deleting' });
  await expect(withTx((s) => guardBranch(a.id, s))).rejects.toMatchObject({ status: 404 });
});
