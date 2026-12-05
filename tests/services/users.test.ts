import { afterAll, beforeAll, beforeEach, expect, test } from 'vitest';
import { Types } from 'mongoose';
import { Branch, User } from '@/models';
import { createBranchAdmin, listAdmins, resetPassword, updateAdmin, verifyLogin } from '@/services/users';
import { requireActor, type Actor } from '@/services/guard';
import { clearTestDb, startTestDb, stopTestDb } from '../helpers/db';

beforeAll(startTestDb);
afterAll(stopTestDb);
beforeEach(clearTestDb);

const sa: Actor = { id: new Types.ObjectId().toString(), name: 'S', role: 'super_admin', branchId: null };
const mkBranch = async (slug: string, extra = {}) => String((await Branch.create({ name: slug, slug, ...extra }))._id);

test('two admins in the same branch; temp password logs in with mustChangePassword', async () => {
  const b = await mkBranch('a');
  const one = await createBranchAdmin(sa, { name: 'One', email: 'one@x.in', branchId: b });
  await createBranchAdmin(sa, { name: 'Two', email: 'two@x.in', branchId: b });
  expect(one.temporaryPassword.length).toBeGreaterThanOrEqual(16);
  expect(one.user).toMatchObject({ email: 'one@x.in', role: 'branch_admin', mustChangePassword: true });
  expect((await verifyLogin('one@x.in', one.temporaryPassword, 'ip')).mustChangePassword).toBe(true);
  expect((await listAdmins(sa)).map((u) => u.email).sort()).toEqual(['one@x.in', 'two@x.in']);
});

test('admin requires an existing active branch', async () => {
  await expect(createBranchAdmin(sa, { name: 'X', email: 'x@x.in', branchId: new Types.ObjectId().toString() })).rejects.toMatchObject({ status: 404 });
  const d = await mkBranch('d', { deletionState: 'deleting' });
  await expect(createBranchAdmin(sa, { name: 'X', email: 'x@x.in', branchId: d })).rejects.toMatchObject({ status: 404 });
});

test('duplicate email → 409', async () => {
  const b = await mkBranch('a');
  await createBranchAdmin(sa, { name: 'One', email: 'one@x.in', branchId: b });
  await expect(createBranchAdmin(sa, { name: 'Again', email: 'ONE@x.in', branchId: b })).rejects.toMatchObject({ status: 409 });
});

test('only super admin manages admins → 403', async () => {
  const b = await mkBranch('a');
  const ba: Actor = { id: new Types.ObjectId().toString(), name: 'B', role: 'branch_admin', branchId: b };
  await expect(createBranchAdmin(ba, { name: 'X', email: 'x@x.in', branchId: b })).rejects.toMatchObject({ status: 403 });
  await expect(listAdmins(ba)).rejects.toMatchObject({ status: 403 });
  await expect(resetPassword(ba, new Types.ObjectId().toString())).rejects.toMatchObject({ status: 403 });
  await expect(updateAdmin(ba, new Types.ObjectId().toString(), { active: false })).rejects.toMatchObject({ status: 403 });
});

test('reset bumps sessionVersion and replaces temp state', async () => {
  const b = await mkBranch('a');
  const { user, temporaryPassword: first } = await createBranchAdmin(sa, { name: 'One', email: 'one@x.in', branchId: b });
  await verifyLogin('one@x.in', first, 'ip'); // consumes the first temp password
  const { temporaryPassword: second } = await resetPassword(sa, String(user._id));
  expect(second).not.toBe(first);
  const after = await User.findById(user._id).lean();
  expect(after).toMatchObject({ sessionVersion: 1, mustChangePassword: true, temporaryPasswordConsumedAt: null });
  expect(after!.temporaryPasswordExpiresAt!.getTime()).toBeGreaterThan(Date.now() + 23.9 * 3600e3);
  await expect(verifyLogin('one@x.in', first, 'ip')).rejects.toMatchObject({ status: 401 });
  expect((await verifyLogin('one@x.in', second, 'ip')).sessionVersion).toBe(1);
});

test('deactivate and reassign bump sessionVersion; old session rejected', async () => {
  const [a, c] = [await mkBranch('a'), await mkBranch('c')];
  const { user } = await createBranchAdmin(sa, { name: 'One', email: 'one@x.in', branchId: a });
  const id = String(user._id);
  const u1 = await updateAdmin(sa, id, { branchId: c });
  expect(u1).toMatchObject({ sessionVersion: 1 });
  expect(String(u1.branchId)).toBe(c);
  await expect(requireActor({ allowMustChange: true }, async () => ({ uid: id, sv: 0 }))).rejects.toMatchObject({ status: 401 });
  expect((await updateAdmin(sa, id, { name: 'Renamed' })).sessionVersion).toBe(1); // name-only: no bump
  expect((await updateAdmin(sa, id, { active: false })).sessionVersion).toBe(2);
  await expect(updateAdmin(sa, id, { branchId: new Types.ObjectId().toString() })).rejects.toMatchObject({ status: 404 });
});

test('super admin accounts are not managed here → 404', async () => {
  const s = await User.create({ name: 'S2', email: 's2@x.in', passwordHash: 'h', role: 'super_admin' });
  await expect(updateAdmin(sa, String(s._id), { active: false })).rejects.toMatchObject({ status: 404 });
  await expect(resetPassword(sa, String(s._id))).rejects.toMatchObject({ status: 404 });
});

test('responses never include passwordHash', async () => {
  const b = await mkBranch('a');
  const created = await createBranchAdmin(sa, { name: 'One', email: 'one@x.in', branchId: b });
  const all = JSON.stringify([created, await listAdmins(sa), await updateAdmin(sa, String(created.user._id), { name: 'N' }), await resetPassword(sa, String(created.user._id))]);
  expect(all).not.toContain('passwordHash');
  expect(all).not.toContain('$2'); // no bcrypt hash anywhere
});

test('reset is rate limited per actor (10/hour)', async () => {
  const b = await mkBranch('a');
  const { user } = await createBranchAdmin(sa, { name: 'One', email: 'one@x.in', branchId: b });
  for (let i = 0; i < 10; i++) await resetPassword(sa, String(user._id));
  await expect(resetPassword(sa, String(user._id))).rejects.toMatchObject({ status: 429 });
}, 60000);
