import { afterAll, beforeAll, beforeEach, expect, test } from 'vitest';
import bcrypt from 'bcryptjs';
import { Branch, User } from '@/models';
import { changePassword, verifyLogin } from '@/services/users';
import { hit } from '@/lib/ratelimit';
import { clearTestDb, startTestDb, stopTestDb } from '../helpers/db';

beforeAll(startTestDb);
afterAll(stopTestDb);
beforeEach(clearTestDb);

const PW = 'correct horse battery';
const mkUser = async (extra: Record<string, unknown> = {}) =>
  User.create({ name: 'A', email: 'a@niat.in', passwordHash: await bcrypt.hash(PW, 4), role: 'super_admin', ...extra });

test('correct password logs in', async () => {
  const u = await mkUser();
  expect(await verifyLogin('A@niat.in', PW, '1.1.1.1')).toEqual({ id: u.id, sessionVersion: 0 });
});

test('wrong password and unknown email → generic 401', async () => {
  await mkUser();
  await expect(verifyLogin('a@niat.in', 'nope', 'ip')).rejects.toMatchObject({ status: 401, message: 'Invalid email or password' });
  await expect(verifyLogin('b@niat.in', PW, 'ip')).rejects.toMatchObject({ status: 401, message: 'Invalid email or password' });
});

test('inactive user → 401', async () => {
  await mkUser({ active: false });
  await expect(verifyLogin('a@niat.in', PW, 'ip')).rejects.toMatchObject({ status: 401 });
});

test('6th attempt in window → 429 even with the right password', async () => {
  await mkUser();
  for (let i = 0; i < 5; i++) await expect(verifyLogin('a@niat.in', 'bad', 'ip')).rejects.toMatchObject({ status: 401 });
  await expect(verifyLogin('a@niat.in', PW, 'ip')).rejects.toMatchObject({ status: 429 });
});

test('a lockout from one ip does not lock the admin out from another', async () => {
  await mkUser();
  for (let i = 0; i < 5; i++) await expect(verifyLogin('a@niat.in', 'bad', 'attacker')).rejects.toMatchObject({ status: 401 });
  await expect(verifyLogin('a@niat.in', PW, 'attacker')).rejects.toMatchObject({ status: 429 });
  await expect(verifyLogin('a@niat.in', PW, 'admin-ip')).resolves.toMatchObject({ sessionVersion: 0 });
});

test('per-email cap applies across many ips, except from an ip the admin signed in from before', async () => {
  await mkUser();
  await verifyLogin('a@niat.in', PW, 'home-ip'); // 1 hit on the per-email counter
  for (let i = 0; i < 49; i++) await hit('login:a@niat.in', 50, 900);
  await expect(verifyLogin('a@niat.in', PW, 'fresh-ip')).rejects.toMatchObject({ status: 429 });
  await expect(verifyLogin('a@niat.in', PW, 'home-ip')).resolves.toMatchObject({ sessionVersion: 0 });
});

test('branch admin of a deleting branch cannot log in', async () => {
  const b = await Branch.create({ name: 'B', slug: 'b', deletionState: 'deleting' });
  await mkUser({ role: 'branch_admin', branchId: b._id });
  await expect(verifyLogin('a@niat.in', PW, 'ip')).rejects.toMatchObject({ status: 401 });
  await Branch.updateOne({ _id: b._id }, { deletionState: 'active' });
  await expect(verifyLogin('a@niat.in', PW, 'ip')).resolves.toBeTruthy();
});

test('ip limit spans emails', async () => {
  for (let i = 0; i < 20; i++) await hit('login-ip:9.9.9.9', 20, 900);
  await mkUser();
  await expect(verifyLogin('a@niat.in', PW, '9.9.9.9')).rejects.toMatchObject({ status: 429 });
});

test('rate limit window expires', async () => {
  await hit('k', 1, 1);
  await expect(hit('k', 1, 1)).rejects.toMatchObject({ status: 429 });
  await new Promise((r) => setTimeout(r, 1100));
  await expect(hit('k', 1, 1)).resolves.toBeUndefined();
});

test('changePassword: verifies current, min 6, bumps sessionVersion', async () => {
  const u = await mkUser();
  await expect(changePassword(u.id, 'wrong', 'a-long-new-password')).rejects.toMatchObject({ status: 400 });
  await expect(changePassword(u.id, PW, 'abc12')).rejects.toMatchObject({ status: 400 });
  await changePassword(u.id, PW, 'a-long-new-password');
  await changePassword(u.id, 'a-long-new-password', 'six-ch');
  const after = await User.findById(u.id).lean();
  expect(after).toMatchObject({ sessionVersion: 2 });
  expect(after).not.toHaveProperty('mustChangePassword');
  expect((await verifyLogin('a@niat.in', 'six-ch', 'ip')).sessionVersion).toBe(2);
});

test('changePassword is rate limited: 6th attempt in window → 429', async () => {
  const u = await mkUser();
  for (let i = 0; i < 5; i++) await expect(changePassword(u.id, 'wrong-guess', 'a-long-new-password')).rejects.toMatchObject({ status: 400 });
  await expect(changePassword(u.id, PW, 'a-long-new-password')).rejects.toMatchObject({ status: 429 });
});
