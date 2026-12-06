import { afterAll, beforeAll, beforeEach, expect, test } from 'vitest';
import { Types } from 'mongoose';
import { Branch, User } from '@/models';
import { createBranchAdmin, listAdmins, setPassword, updateAdmin, verifyLogin } from '@/services/users';
import { requireActor, type Actor } from '@/services/guard';
import { clearTestDb, startTestDb, stopTestDb } from '../helpers/db';

beforeAll(startTestDb);
afterAll(stopTestDb);
beforeEach(clearTestDb);

const sa: Actor = { id: new Types.ObjectId().toString(), name: 'S', role: 'super_admin', branchId: null };
const PW = 'branch-admin-pass-1';
const mkBranch = async (slug: string, extra = {}) => String((await Branch.create({ name: slug, slug, ...extra }))._id);

test('two admins in the same branch; the password set by super admin logs in', async () => {
  const b = await mkBranch('a');
  const one = await createBranchAdmin(sa, { name: 'One', email: 'one@x.in', branchId: b, password: PW });
  await createBranchAdmin(sa, { name: 'Two', email: 'two@x.in', branchId: b, password: PW });
  expect(one.user).toMatchObject({ email: 'one@x.in', role: 'branch_admin' });
  expect(await verifyLogin('one@x.in', PW, 'ip')).toEqual({ id: String(one.user._id), sessionVersion: 0 });
  expect(await verifyLogin('one@x.in', PW, 'ip')).toBeTruthy(); // reusable, never expires
  expect((await listAdmins(sa)).map((u) => u.email).sort()).toEqual(['one@x.in', 'two@x.in']);
});

test('admin requires an existing active branch', async () => {
  await expect(createBranchAdmin(sa, { name: 'X', email: 'x@x.in', branchId: new Types.ObjectId().toString(), password: PW })).rejects.toMatchObject({ status: 404 });
  const d = await mkBranch('d', { deletionState: 'deleting' });
  await expect(createBranchAdmin(sa, { name: 'X', email: 'x@x.in', branchId: d, password: PW })).rejects.toMatchObject({ status: 404 });
});

test('password under 6 → ZodError; 6 is fine', async () => {
  const b = await mkBranch('a');
  await expect(createBranchAdmin(sa, { name: 'X', email: 'x@x.in', branchId: b, password: 'abc12' })).rejects.toMatchObject({ name: 'ZodError' });
  await expect(createBranchAdmin(sa, { name: 'Y', email: 'y@x.in', branchId: b, password: 'six-ch' })).resolves.toBeTruthy();
});

test('duplicate email → 409', async () => {
  const b = await mkBranch('a');
  await createBranchAdmin(sa, { name: 'One', email: 'one@x.in', branchId: b, password: PW });
  await expect(createBranchAdmin(sa, { name: 'Again', email: 'ONE@x.in', branchId: b, password: PW })).rejects.toMatchObject({ status: 409 });
});

test('only super admin manages admins → 403', async () => {
  const b = await mkBranch('a');
  const ba: Actor = { id: new Types.ObjectId().toString(), name: 'B', role: 'branch_admin', branchId: b };
  await expect(createBranchAdmin(ba, { name: 'X', email: 'x@x.in', branchId: b, password: PW })).rejects.toMatchObject({ status: 403 });
  await expect(listAdmins(ba)).rejects.toMatchObject({ status: 403 });
  await expect(setPassword(ba, new Types.ObjectId().toString(), { password: PW })).rejects.toMatchObject({ status: 403 });
  await expect(updateAdmin(ba, new Types.ObjectId().toString(), { active: false })).rejects.toMatchObject({ status: 403 });
});

test('setPassword replaces the password and bumps sessionVersion', async () => {
  const b = await mkBranch('a');
  const { user } = await createBranchAdmin(sa, { name: 'One', email: 'one@x.in', branchId: b, password: PW });
  await setPassword(sa, String(user._id), { password: 'another-password-2' });
  await expect(verifyLogin('one@x.in', PW, 'ip')).rejects.toMatchObject({ status: 401 });
  expect((await verifyLogin('one@x.in', 'another-password-2', 'ip')).sessionVersion).toBe(1);
  await expect(setPassword(sa, String(user._id), { password: 'abc12' })).rejects.toMatchObject({ name: 'ZodError' });
  await expect(createBranchAdmin(sa, { name: 'Y', email: 'y@x.in', branchId: b, password: 'six-ch' })).resolves.toBeTruthy();
});

test('deactivate and reassign bump sessionVersion; old session rejected', async () => {
  const [a, c] = [await mkBranch('a'), await mkBranch('c')];
  const { user } = await createBranchAdmin(sa, { name: 'One', email: 'one@x.in', branchId: a, password: PW });
  const id = String(user._id);
  const u1 = await updateAdmin(sa, id, { branchId: c });
  expect(u1).toMatchObject({ sessionVersion: 1 });
  expect(String(u1.branchId)).toBe(c);
  await expect(requireActor(async () => ({ uid: id, sv: 0, at: Date.now() }))).rejects.toMatchObject({ status: 401 });
  expect((await updateAdmin(sa, id, { name: 'Renamed' })).sessionVersion).toBe(1); // name-only: no bump
  expect((await updateAdmin(sa, id, { active: false })).sessionVersion).toBe(2);
  await expect(updateAdmin(sa, id, { branchId: new Types.ObjectId().toString() })).rejects.toMatchObject({ status: 404 });
});

test('super admin accounts are not managed here → 404', async () => {
  const s = await User.create({ name: 'S2', email: 's2@x.in', passwordHash: 'h', role: 'super_admin' });
  await expect(updateAdmin(sa, String(s._id), { active: false })).rejects.toMatchObject({ status: 404 });
  await expect(setPassword(sa, String(s._id), { password: PW })).rejects.toMatchObject({ status: 404 });
});

test('responses never include passwordHash', async () => {
  const b = await mkBranch('a');
  const created = await createBranchAdmin(sa, { name: 'One', email: 'one@x.in', branchId: b, password: PW });
  const all = JSON.stringify([created, await listAdmins(sa), await updateAdmin(sa, String(created.user._id), { name: 'N' })]);
  expect(all).not.toContain('passwordHash');
  expect(all).not.toContain('$2'); // no bcrypt hash anywhere
});

test('setPassword is rate limited per actor (10/hour)', async () => {
  const b = await mkBranch('a');
  const { user } = await createBranchAdmin(sa, { name: 'One', email: 'one@x.in', branchId: b, password: PW });
  for (let i = 0; i < 10; i++) await setPassword(sa, String(user._id), { password: PW });
  await expect(setPassword(sa, String(user._id), { password: PW })).rejects.toMatchObject({ status: 429 });
}, 60000);
