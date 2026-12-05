// Route-level isolation for event-scoped routes: Branch Admin A against branch B's data.
import { afterAll, beforeAll, beforeEach, expect, test, vi } from 'vitest';
import { Branch, Event, House, Sport, User } from '@/models';
import { clearTestDb, startTestDb, stopTestDb } from '../helpers/db';

const session = vi.hoisted(() => ({ current: null as null | { uid: string; sv: number } }));
vi.mock('@/auth', () => ({ auth: async () => session.current }));

import * as events from '@/app/api/admin/branches/[branchId]/events/route';
import * as event from '@/app/api/admin/branches/[branchId]/events/[eventId]/route';
import * as houses from '@/app/api/admin/branches/[branchId]/events/[eventId]/houses/route';
import * as house from '@/app/api/admin/branches/[branchId]/events/[eventId]/houses/[id]/route';
import * as sports from '@/app/api/admin/branches/[branchId]/events/[eventId]/sports/route';
import * as sport from '@/app/api/admin/branches/[branchId]/events/[eventId]/sports/[id]/route';
import * as categories from '@/app/api/admin/branches/[branchId]/events/[eventId]/categories/route';
import * as matches from '@/app/api/admin/branches/[branchId]/events/[eventId]/matches/route';
import * as points from '@/app/api/admin/branches/[branchId]/events/[eventId]/points/route';
import * as announcements from '@/app/api/admin/branches/[branchId]/events/[eventId]/announcements/route';
import * as rounds from '@/app/api/admin/branches/[branchId]/events/[eventId]/rounds/route';

beforeAll(startTestDb);
afterAll(stopTestDb);
beforeEach(clearTestDb);

const ORIGIN = process.env.APP_ORIGIN!;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const call = (h: (r: Request, c: any) => Promise<Response>, method: string, params: Record<string, string>, body?: unknown) =>
  h(new Request(`${ORIGIN}/api/x`, { method, headers: { origin: ORIGIN, 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined }), { params: Promise.resolve(params) });

async function world() {
  const [a, b] = await Branch.create([{ name: 'A', slug: 'a' }, { name: 'B', slug: 'b' }]);
  const adminA = await User.create({ name: 'AA', email: 'aa@x.in', passwordHash: 'h', role: 'branch_admin', branchId: a._id });
  const evA = await Event.create({ branchId: a._id, name: 'EA', slug: 'ea', startDate: '2026-12-10', endDate: '2026-12-12' });
  const evB = await Event.create({ branchId: b._id, name: 'EB', slug: 'eb', startDate: '2026-12-10', endDate: '2026-12-12' });
  const hB = await House.create({ branchId: b._id, eventId: evB._id, name: 'H', slug: 'h', colour: '#000000' });
  const sB = await Sport.create({ branchId: b._id, eventId: evB._id, name: 'S', slug: 's' });
  return { a: String(a._id), b: String(b._id), adminA: String(adminA._id), evA: String(evA._id), evB: String(evB._id), hB: String(hB._id), sB: String(sB._id) };
}

test('branch admin A → 403 on every branch B event route; nothing changes', async () => {
  const w = await world();
  session.current = { uid: w.adminA, sv: 0 };
  const B = { branchId: w.b, eventId: w.evB };
  const runs = [
    call(events.GET, 'GET', { branchId: w.b }),
    call(events.POST, 'POST', { branchId: w.b }, { name: 'x', slug: 'x', startDate: '2026-12-10', endDate: '2026-12-10' }),
    call(event.GET, 'GET', B),
    call(event.PATCH, 'PATCH', B, { name: 'pwned' }),
    call(event.DELETE, 'DELETE', B),
    call(houses.GET, 'GET', B),
    call(houses.POST, 'POST', B, { name: 'x', slug: 'x', colour: '#000000' }),
    call(house.PATCH, 'PATCH', { ...B, id: w.hB }, { name: 'pwned' }),
    call(house.DELETE, 'DELETE', { ...B, id: w.hB }),
    call(sports.GET, 'GET', B),
    call(sport.DELETE, 'DELETE', { ...B, id: w.sB }),
    call(categories.POST, 'POST', B, { sportId: w.sB, name: 'x' }),
    call(rounds.POST, 'POST', B, { sportId: w.sB, name: 'x' }),
    call(matches.GET, 'GET', B),
    call(points.GET, 'GET', B),
    call(announcements.GET, 'GET', B),
    call(announcements.POST, 'POST', B, { title: 't', message: 'm' }),
    call(points.POST, 'POST', B, { houseId: w.hB, amount: 5, reason: 'x', requestId: 'abcdefgh-1' }),
    call(matches.POST, 'POST', B, { sportId: w.sB, house1Id: w.hB, house2Id: w.hB, scheduledAt: '2026-12-10T10:00:00Z' }),
  ];
  for (const res of await Promise.all(runs)) expect(res.status).toBe(403);
  expect(await House.findById(w.hB).lean()).toMatchObject({ name: 'H', totalPoints: 0 });
  expect(await Event.findById(w.evB).lean()).toMatchObject({ name: 'EB', deletionState: 'active' });
  expect(await Sport.countDocuments()).toBe(1);
});

test('branch admin A using own branch id with branch B ids → 404, no data', async () => {
  const w = await world();
  session.current = { uid: w.adminA, sv: 0 };
  const mixed = { branchId: w.a, eventId: w.evB };
  for (const res of [await call(event.GET, 'GET', mixed), await call(houses.GET, 'GET', mixed), await call(house.PATCH, 'PATCH', { branchId: w.a, eventId: w.evA, id: w.hB }, { name: 'x' })]) {
    expect(res.status).toBe(404);
    expect(JSON.stringify(await res.json())).not.toContain('"H"');
  }
});
