// Task 27: every admin route × every attacker. Real handlers + real DB; only Auth.js's session read is mocked.
import { afterAll, beforeAll, beforeEach, expect, test, vi } from 'vitest';
import { Announcement, Branch, Event, House, Match, PointTransaction, Sport, User } from '@/models';
import { clearTestDb, startTestDb, stopTestDb } from '../helpers/db';

const session = vi.hoisted(() => ({ current: null as null | { uid: string; sv: number; at: number } }));
vi.mock('@/auth', () => ({ auth: async () => session.current }));

import * as branches from '@/app/api/admin/branches/route';
import * as branch from '@/app/api/admin/branches/[branchId]/route';
import * as media from '@/app/api/admin/branches/[branchId]/media/route';
import * as events from '@/app/api/admin/branches/[branchId]/events/route';
import * as event from '@/app/api/admin/branches/[branchId]/events/[eventId]/route';
import * as houses from '@/app/api/admin/branches/[branchId]/events/[eventId]/houses/route';
import * as house from '@/app/api/admin/branches/[branchId]/events/[eventId]/houses/[id]/route';
import * as sports from '@/app/api/admin/branches/[branchId]/events/[eventId]/sports/route';
import * as sport from '@/app/api/admin/branches/[branchId]/events/[eventId]/sports/[id]/route';
import * as matches from '@/app/api/admin/branches/[branchId]/events/[eventId]/matches/route';
import * as match from '@/app/api/admin/branches/[branchId]/events/[eventId]/matches/[id]/route';
import * as points from '@/app/api/admin/branches/[branchId]/events/[eventId]/points/route';
import * as anns from '@/app/api/admin/branches/[branchId]/events/[eventId]/announcements/route';
import * as ann from '@/app/api/admin/branches/[branchId]/events/[eventId]/announcements/[id]/route';
import * as users from '@/app/api/admin/users/route';
import * as user from '@/app/api/admin/users/[id]/route';
import * as password from '@/app/api/admin/users/[id]/password/route';

beforeAll(startTestDb);
afterAll(stopTestDb);
beforeEach(clearTestDb);

const ORIGIN = process.env.APP_ORIGIN!;
type H = (r: Request, c: { params: Promise<Record<string, string>> }) => Promise<Response>;
const call = (h: unknown, method: string, params: Record<string, string>, body: unknown = {}, origin = ORIGIN) =>
  (h as H)(
    new Request(`${ORIGIN}/api/x`, { method, headers: { origin, 'content-type': 'application/json' }, body: method === 'GET' ? undefined : JSON.stringify(body) }),
    { params: Promise.resolve(params) },
  );

/** Branch A (admin A, event A) and branch B (admin B, event B with one of every child). */
async function world() {
  const [a, b] = await Branch.create([{ name: 'A', slug: 'a' }, { name: 'B', slug: 'b' }]);
  const [sa, adminA, adminB] = await User.create([
    { name: 'S', email: 's@x.in', passwordHash: 'h', role: 'super_admin' },
    { name: 'AA', email: 'aa@x.in', passwordHash: 'h', role: 'branch_admin', branchId: a._id },
    { name: 'BB', email: 'bb@x.in', passwordHash: 'h', role: 'branch_admin', branchId: b._id },
  ]);
  const dates = { startDate: '2026-12-10', endDate: '2026-12-12' };
  const evA = await Event.create({ branchId: a._id, name: 'EA', slug: 'ea', ...dates });
  const evB = await Event.create({ branchId: b._id, name: 'SECRET-EVENT', slug: 'eb', ...dates });
  const scope = { branchId: b._id, eventId: evB._id };
  const [h1, h2] = await House.create([{ ...scope, name: 'SECRET-H1', slug: 'h1', colour: '#000000' }, { ...scope, name: 'SECRET-H2', slug: 'h2', colour: '#111111' }]);
  const sp = await Sport.create({ ...scope, name: 'SECRET-S', slug: 's' });
  const m = await Match.create({ ...scope, sportId: sp._id, house1Id: h1._id, house2Id: h2._id, scheduledAt: new Date('2026-12-10T00:00:00+05:30') });
  const an = await Announcement.create({ ...scope, title: 'SECRET-A', message: 'm' });
  const s = (x: { _id: unknown }) => String(x._id);
  return { a: s(a), b: s(b), sa: s(sa), adminA: s(adminA), adminB: s(adminB), evA: s(evA), evB: s(evB), h1: s(h1), h2: s(h2), sp: s(sp), m: s(m), an: s(an) };
}
type W = Awaited<ReturnType<typeof world>>;

/** Every event-scoped route, aimed at `ids` (branch/event/child ids may be mixed to craft cross-scope requests). */
const eventRoutes = (w: W, ids: { branchId: string; eventId: string }) => [
  ['event GET', event.GET, 'GET', ids],
  ['event PATCH', event.PATCH, 'PATCH', ids, { name: 'pwned' }],
  ['event DELETE', event.DELETE, 'DELETE', ids],
  ['houses GET', houses.GET, 'GET', ids],
  ['houses POST', houses.POST, 'POST', ids, { name: 'x', slug: 'x', colour: '#000000' }],
  ['house PATCH', house.PATCH, 'PATCH', { ...ids, id: w.h1 }, { name: 'pwned' }],
  ['house DELETE', house.DELETE, 'DELETE', { ...ids, id: w.h1 }],
  ['sports GET', sports.GET, 'GET', ids],
  ['sports POST', sports.POST, 'POST', ids, { name: 'x', slug: 'x' }],
  ['sport PATCH', sport.PATCH, 'PATCH', { ...ids, id: w.sp }, { name: 'pwned' }],
  ['sport DELETE', sport.DELETE, 'DELETE', { ...ids, id: w.sp }],
  ['matches GET', matches.GET, 'GET', ids],
  ['matches POST', matches.POST, 'POST', ids, { sportId: w.sp, house1Id: w.h1, house2Id: w.h2, scheduledAt: '2026-12-10T00:00:00+05:30' }],
  ['match PATCH', match.PATCH, 'PATCH', { ...ids, id: w.m }, { revision: 0, status: 'completed', winnerHouseId: w.h1 }],
  ['match DELETE', match.DELETE, 'DELETE', { ...ids, id: w.m }],
  ['points GET', points.GET, 'GET', ids],
  ['points POST', points.POST, 'POST', ids, { houseId: w.h1, amount: 5, reason: 'x', requestId: 'abcdefgh-1' }],
  ['announcements GET', anns.GET, 'GET', ids],
  ['announcements POST', anns.POST, 'POST', ids, { title: 't', message: 'm' }],
  ['announcement PATCH', ann.PATCH, 'PATCH', { ...ids, id: w.an }, { title: 'pwned' }],
  ['announcement DELETE', ann.DELETE, 'DELETE', { ...ids, id: w.an }],
] as const;

const branchRoutes = (w: W) => [
  ['branch GET', branch.GET, 'GET', { branchId: w.b }],
  ['branch PATCH', branch.PATCH, 'PATCH', { branchId: w.b }, { name: 'pwned' }],
  ['branch DELETE', branch.DELETE, 'DELETE', { branchId: w.b }],
  ['events GET', events.GET, 'GET', { branchId: w.b }],
  ['events POST', events.POST, 'POST', { branchId: w.b }, { name: 'x', slug: 'x', startDate: '2026-12-10', endDate: '2026-12-10' }],
] as const;

const superRoutes = (w: W) => [
  ['branches GET', branches.GET, 'GET', {}],
  ['branches POST', branches.POST, 'POST', {}, { name: 'X', slug: 'x' }],
  ['users GET', users.GET, 'GET', {}],
  ['users POST', users.POST, 'POST', {}, { name: 'n', email: 'n@x.in', branchId: w.b, password: 'secret6' }],
  ['user PATCH', user.PATCH, 'PATCH', { id: w.adminB }, { active: false }],
  ['password POST', password.POST, 'POST', { id: w.adminB }, { password: 'secret6' }],
] as const;

/** Branch B's data is exactly as seeded. */
async function untouched(w: W) {
  expect(await Branch.findById(w.b).lean()).toMatchObject({ name: 'B', deletionState: 'active' });
  expect(await Event.findById(w.evB).lean()).toMatchObject({ name: 'SECRET-EVENT', deletionState: 'active' });
  expect(await House.find({ eventId: w.evB }).lean()).toHaveLength(2);
  expect(await House.findById(w.h1).lean()).toMatchObject({ name: 'SECRET-H1', totalPoints: 0 });
  expect(await Sport.findById(w.sp).lean()).toMatchObject({ name: 'SECRET-S' });
  expect(await Match.findById(w.m).lean()).toMatchObject({ status: 'upcoming', revision: 0 });
  expect(await Announcement.findById(w.an).lean()).toMatchObject({ title: 'SECRET-A' });
  expect(await PointTransaction.countDocuments()).toBe(0);
  expect(await User.findById(w.adminB).lean()).toMatchObject({ active: true, sessionVersion: 0 });
  expect(await Branch.countDocuments()).toBe(2);
}

const noLeak = async (res: Response, name: string) => expect(await res.text(), name).not.toMatch(/SECRET/);
const as = (uid: string) => (session.current = { uid, sv: 0, at: Date.now() });

test('branch admin A against branch B ids → 403 everywhere, no data, nothing changes', async () => {
  const w = await world();
  as(w.adminA);
  const all = [...eventRoutes(w, { branchId: w.b, eventId: w.evB }), ...branchRoutes(w), ...superRoutes(w),
    ['media POST', media.POST, 'POST', { branchId: w.b }]] as const;
  for (const [name, h, method, params, body] of all) {
    const res = await call(h, method, params, body);
    expect(res.status, name).toBe(403);
    await noLeak(res, name);
  }
  await untouched(w);
});

test('branch admin A with own branch id but branch B event/child ids → 404, no data', async () => {
  const w = await world();
  as(w.adminA);
  for (const [name, h, method, params, body] of eventRoutes(w, { branchId: w.a, eventId: w.evB })) {
    const res = await call(h, method, params, body);
    expect(res.status, name).toBe(404);
    await noLeak(res, name);
  }
  // Own event, B's child ids (house, sport, match, announcement).
  for (const [name, h, method, params, body] of eventRoutes(w, { branchId: w.a, eventId: w.evA }).filter(([, , , p]) => 'id' in p)) {
    const res = await call(h, method, params, body);
    expect(res.status, name).toBe(404);
    await noLeak(res, name);
  }
  for (const [name, h, body] of [
    ['matches POST', matches.POST, { sportId: w.sp, house1Id: w.h1, house2Id: w.h2, scheduledAt: '2026-12-10T00:00:00+05:30' }],
    ['points POST', points.POST, { houseId: w.h1, amount: 5, reason: 'x', requestId: 'abcdefgh-2' }],
  ] as const) {
    const res = await call(h, 'POST', { branchId: w.a, eventId: w.evA }, body);
    expect(res.status, name).toBe(404);
    await noLeak(res, name);
  }
  await untouched(w);
});

test('super admin with mismatched branch/event ids → 404', async () => {
  const w = await world();
  as(w.sa);
  for (const [name, h, method, params, body] of eventRoutes(w, { branchId: w.a, eventId: w.evB })) {
    const res = await call(h, method, params, body);
    expect(res.status, name).toBe(404);
    await noLeak(res, name);
  }
  await untouched(w);
});

test('no session → 401 on every route', async () => {
  const w = await world();
  session.current = null;
  const all = [...eventRoutes(w, { branchId: w.b, eventId: w.evB }), ...branchRoutes(w), ...superRoutes(w)] as const;
  for (const [name, h, method, params, body] of all) {
    const res = await call(h, method, params, body);
    expect(res.status, name).toBe(401);
    await noLeak(res, name);
  }
  await untouched(w);
});

test('cross-origin writes → 403 even for the right admin', async () => {
  const w = await world();
  as(w.adminB);
  const writes = [...eventRoutes(w, { branchId: w.b, eventId: w.evB }), ...branchRoutes(w)].filter(([, , m]) => m !== 'GET');
  for (const [name, h, method, params, body] of writes) expect((await call(h, method, params, body, 'https://evil.example')).status, name).toBe(403);
  await untouched(w);
});

test('two admins edit the same match revision → second gets 409', async () => {
  const w = await world();
  const ids = { branchId: w.b, eventId: w.evB, id: w.m };
  as(w.sa);
  expect((await call(match.PATCH, 'PATCH', ids, { revision: 0, status: 'ongoing' })).status).toBe(200);
  as(w.adminB);
  const second = await call(match.PATCH, 'PATCH', ids, { revision: 0, status: 'completed', winnerHouseId: w.h1 });
  expect(second.status).toBe(409);
  expect(await Match.findById(w.m).lean()).toMatchObject({ status: 'ongoing', revision: 1 });
});
