// Route-level isolation: real route handlers + real DB, only Auth.js's session read is mocked.
import { afterAll, beforeAll, beforeEach, expect, test, vi } from 'vitest';
import { Branch, User } from '@/models';
import { clearTestDb, startTestDb, stopTestDb } from '../helpers/db';

const session = vi.hoisted(() => ({ current: null as null | { uid: string; sv: number; at: number } }));
vi.mock('@/auth', () => ({ auth: async () => session.current }));

import * as branches from '@/app/api/admin/branches/route';
import * as branch from '@/app/api/admin/branches/[branchId]/route';
import * as users from '@/app/api/admin/users/route';
import * as user from '@/app/api/admin/users/[id]/route';
import * as setPw from '@/app/api/admin/users/[id]/password/route';

beforeAll(startTestDb);
afterAll(stopTestDb);
beforeEach(clearTestDb);

const ORIGIN = process.env.APP_ORIGIN!;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const call = (h: (r: Request, c: any) => Promise<Response>, method: string, params: Record<string, string> = {}, body?: unknown, origin = ORIGIN) =>
  h(new Request(`${ORIGIN}/api/x`, { method, headers: { origin, 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined }), { params: Promise.resolve(params) });

async function world() {
  const [a, b] = await Branch.create([{ name: 'A', slug: 'a' }, { name: 'B', slug: 'b' }]);
  const [sa, adminA, adminB] = await User.create([
    { name: 'S', email: 's@x.in', passwordHash: 'h', role: 'super_admin' },
    { name: 'AA', email: 'aa@x.in', passwordHash: 'h', role: 'branch_admin', branchId: a._id },
    { name: 'BB', email: 'bb@x.in', passwordHash: 'h', role: 'branch_admin', branchId: b._id },
  ]);
  return { a: String(a._id), b: String(b._id), sa: String(sa._id), adminA: String(adminA._id), adminB: String(adminB._id) };
}

const cases = (w: Awaited<ReturnType<typeof world>>) => [
  ['GET branches', () => call(branches.GET, 'GET')],
  ['POST branches', () => call(branches.POST, 'POST', {}, { name: 'X', slug: 'x' })],
  ['GET branch B', () => call(branch.GET, 'GET', { branchId: w.b })],
  ['PATCH branch B', () => call(branch.PATCH, 'PATCH', { branchId: w.b }, { name: 'pwned' })],
  ['DELETE branch B', () => call(branch.DELETE, 'DELETE', { branchId: w.b })],
  ['GET users', () => call(users.GET, 'GET')],
  ['POST users', () => call(users.POST, 'POST', {}, { name: 'n', email: 'n@x.in', branchId: w.b, password: 'long-enough-pass' })],
  ['PATCH user B', () => call(user.PATCH, 'PATCH', { id: w.adminB }, { active: false })],
  ['set password user B', () => call(setPw.POST, 'POST', { id: w.adminB }, { password: 'long-enough-pass' })],
] as const;

test('branch admin gets 403 with no data on every super-admin route, and nothing changes', async () => {
  const w = await world();
  session.current = { uid: w.adminA, sv: 0, at: Date.now() };
  for (const [name, run] of cases(w)) {
    const res = await run();
    expect(res.status, name).toBe(403);
    expect(await res.json(), name).toEqual({ error: 'Forbidden' });
  }
  expect(await Branch.findById(w.b).lean()).toMatchObject({ name: 'B' });
  expect(await User.findById(w.adminB).lean()).toMatchObject({ active: true, sessionVersion: 0 });
});

test('no session → 401 on every route', async () => {
  const w = await world();
  session.current = null;
  for (const [name, run] of cases(w)) expect((await run()).status, name).toBe(401);
});

test('stale session (sessionVersion bumped) → 401', async () => {
  const w = await world();
  await User.updateOne({ _id: w.sa }, { $inc: { sessionVersion: 1 } });
  session.current = { uid: w.sa, sv: 0, at: Date.now() };
  expect((await call(branches.GET, 'GET')).status).toBe(401);
});

test('cross-origin writes → 403 even for super admin', async () => {
  const w = await world();
  session.current = { uid: w.sa, sv: 0, at: Date.now() };
  expect((await call(branches.POST, 'POST', {}, { name: 'X', slug: 'x' }, 'https://evil.test')).status).toBe(403);
  expect(await Branch.countDocuments()).toBe(2);
  expect((await call(branches.GET, 'GET')).status).toBe(200);
});
