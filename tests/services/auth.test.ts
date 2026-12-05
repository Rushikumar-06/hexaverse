import { afterAll, beforeAll, beforeEach, expect, test } from 'vitest';
import bcrypt from 'bcryptjs';
import { User } from '@/models';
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
  expect(await verifyLogin('A@niat.in', PW, '1.1.1.1')).toEqual({ id: u.id, sessionVersion: 0, mustChangePassword: false });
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

test('temporary password works once, then 401', async () => {
  await mkUser({ mustChangePassword: true, temporaryPasswordExpiresAt: new Date(Date.now() + 3600e3) });
  expect((await verifyLogin('a@niat.in', PW, 'ip')).mustChangePassword).toBe(true);
  await expect(verifyLogin('a@niat.in', PW, 'ip')).rejects.toMatchObject({ status: 401 });
});

test('temporary password after 24h → 401', async () => {
  await mkUser({ mustChangePassword: true, temporaryPasswordExpiresAt: new Date(Date.now() - 1000) });
  await expect(verifyLogin('a@niat.in', PW, 'ip')).rejects.toMatchObject({ status: 401 });
});

test('changePassword: verifies current, min 12, bumps sessionVersion, clears temp state', async () => {
  const u = await mkUser({ mustChangePassword: true, temporaryPasswordExpiresAt: new Date(Date.now() + 3600e3), temporaryPasswordConsumedAt: new Date() });
  await expect(changePassword(u.id, 'wrong', 'a-long-new-password')).rejects.toMatchObject({ status: 400 });
  await expect(changePassword(u.id, PW, 'short')).rejects.toMatchObject({ status: 400 });
  await changePassword(u.id, PW, 'a-long-new-password');
  const after = await User.findById(u.id).lean();
  expect(after).toMatchObject({ sessionVersion: 1, mustChangePassword: false, temporaryPasswordExpiresAt: null, temporaryPasswordConsumedAt: null });
  expect((await verifyLogin('a@niat.in', 'a-long-new-password', 'ip')).sessionVersion).toBe(1);
});
