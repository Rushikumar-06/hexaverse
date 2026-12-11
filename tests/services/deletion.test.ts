import { afterAll, beforeAll, beforeEach, expect, test, vi } from 'vitest';
import { Branch, Event, House, Match, Media, PointTransaction, Sport, User, VolunteerLog } from '@/models';
import { requireActor } from '@/services/guard';
import { clearTestDb, startTestDb, stopTestDb } from '../helpers/db';
import { admin, mkEvent, oid, sa } from '../helpers/world';

const cld = vi.hoisted(() => ({ destroyed: [] as string[], fail: false }));
vi.mock('@/lib/cloudinary', () => ({
  destroyAsset: async (id: string) => {
    if (cld.fail) throw new Error('cloudinary down');
    cld.destroyed.push(id);
  },
}));

import { countPendingDeletions, deleteBranch, deleteEvent, resumeDeletions } from '@/services/deletion';
import { createHouse } from '@/services/houses';

beforeAll(startTestDb);
afterAll(stopTestDb);
beforeEach(async () => {
  await clearTestDb();
  Object.assign(cld, { destroyed: [], fail: false });
});

/** One event with one of every child, plus a media row. */
async function fill(b: string, e: string) {
  const [h1, h2] = await House.create([{ branchId: b, eventId: e, name: 'R', slug: `r${oid()}`, colour: '#000000' }, { branchId: b, eventId: e, name: 'B', slug: `b${oid()}`, colour: '#000000' }]);
  const s = await Sport.create({ branchId: b, eventId: e, name: 'S', slug: `s${oid()}` });
  await Match.create({ branchId: b, eventId: e, sportId: s._id, house1Id: h1._id, house2Id: h2._id, scheduledAt: new Date() });
  await PointTransaction.create({ branchId: b, eventId: e, houseId: h1._id, amount: 5, reason: 'r', adminId: oid(), adminName: 'a', requestId: oid(), balanceAfter: 5, pointsReachedOrder: 1 });
  await VolunteerLog.create({ userId: oid(), userName: 'v', branchId: b, eventId: e, action: 'points.post', targetId: oid() });
  await Media.create({ branchId: b, eventId: e, cloudinaryPublicId: `pid-${e}`, resourceType: 'image', deliveryType: 'authenticated', contentType: 'image/png', byteSize: 1 });
}
const children = [House, Sport, Match, PointTransaction, VolunteerLog, Media];
const count = (filter: object) => Promise.all(children.map((m) => (m as typeof House).countDocuments(filter)));

test('event deletion removes everything of that event only, media from Cloudinary, parent last', async () => {
  const A = await mkEvent('a');
  const A2 = await mkEvent('a');
  await fill(A.b, A.e);
  await fill(A2.b, A2.e);
  await deleteEvent(admin(A.b), A.b, A.e);
  expect(await count({ eventId: A.e })).toEqual([0, 0, 0, 0, 0, 0]);
  expect(await count({ eventId: A2.e })).toEqual([2, 1, 1, 1, 1, 1]);
  expect(cld.destroyed).toEqual([`pid-${A.e}`]);
  expect(await Event.exists({ _id: A.e })).toBeNull();
  expect(await Event.exists({ _id: A2.e })).toBeTruthy();
});

test('other branch admin → 403; unknown event → 404', async () => {
  const A = await mkEvent('a');
  const B = await mkEvent('b');
  await expect(deleteEvent(admin(B.b), A.b, A.e)).rejects.toMatchObject({ status: 403 });
  await expect(deleteEvent(sa, B.b, A.e)).rejects.toMatchObject({ status: 404 });
  expect(await Event.countDocuments()).toBe(2);
});

test('createHouse racing deleteEvent never leaves an orphan', async () => {
  for (let i = 0; i < 5; i++) {
    const { b, e } = await mkEvent('a');
    await Promise.allSettled([createHouse(sa, b, e, { name: 'R', slug: 'r', colour: '#000000' }), deleteEvent(sa, b, e)]);
    expect(await House.countDocuments({ eventId: e })).toBe(0);
    expect(await Event.exists({ _id: e })).toBeNull();
  }
});

test('Cloudinary failure keeps the parent (hidden, deleting); resumeDeletions finishes it', async () => {
  const { b, e } = await mkEvent('a');
  await fill(b, e);
  cld.fail = true;
  await deleteEvent(sa, b, e);
  expect(await Event.findById(e).lean()).toMatchObject({ deletionState: 'deleting' });
  expect(await Media.findOne({ eventId: e }).lean()).toMatchObject({ pendingDeletion: true });
  expect(await House.countDocuments({ eventId: e })).toBe(0);
  await expect(createHouse(sa, b, e, { name: 'X', slug: 'x', colour: '#000000' })).rejects.toMatchObject({ status: 404 });
  cld.fail = false;
  await resumeDeletions();
  expect(await Event.exists({ _id: e })).toBeNull();
  expect(await Media.countDocuments()).toBe(0);
});

test('branch deletion: super admin only; removes events, children, media, admin accounts; admin session → 401', async () => {
  const A = await mkEvent('a');
  const B = await mkEvent('b');
  await fill(A.b, A.e);
  await fill(B.b, B.e);
  await Media.create({ branchId: A.b, eventId: null, cloudinaryPublicId: 'logo-a', resourceType: 'image', deliveryType: 'authenticated', contentType: 'image/png', byteSize: 1 });
  const u = await User.create({ name: 'AA', email: 'aa@x.in', passwordHash: 'h', role: 'branch_admin', branchId: A.b });
  await expect(deleteBranch(admin(A.b), A.b)).rejects.toMatchObject({ status: 403 });
  await deleteBranch(sa, A.b);
  await expect(requireActor(async () => ({ uid: String(u._id), sv: 0, at: Date.now() }))).rejects.toMatchObject({ status: 401 });
  expect(await Branch.exists({ _id: A.b })).toBeNull();
  expect(await Event.countDocuments({ branchId: A.b })).toBe(0);
  expect(await User.countDocuments({ branchId: A.b })).toBe(0);
  expect(await count({ branchId: A.b })).toEqual([0, 0, 0, 0, 0, 0]);
  expect(await count({ branchId: B.b })).toEqual([2, 1, 1, 1, 1, 1]);
  expect(cld.destroyed.sort()).toEqual(['logo-a', `pid-${A.e}`]);
});

test('branch deletion with Cloudinary down: branch hidden, admins locked out at once; resume finishes', async () => {
  const A = await mkEvent('a');
  await fill(A.b, A.e);
  const u = await User.create({ name: 'AA', email: 'aa@x.in', passwordHash: 'h', role: 'branch_admin', branchId: A.b });
  cld.fail = true;
  await deleteBranch(sa, A.b);
  expect(await Branch.findById(A.b).lean()).toMatchObject({ deletionState: 'deleting' });
  await expect(requireActor(async () => ({ uid: String(u._id), sv: 0, at: Date.now() }))).rejects.toMatchObject({ status: 401 });
  cld.fail = false;
  await resumeDeletions();
  expect(await Branch.exists({ _id: A.b })).toBeNull();
  expect(await Event.countDocuments()).toBe(0);
});

test('pending deletions: a stuck branch counts once with its events; a stuck event of a live branch counts', async () => {
  const x = await mkEvent('x', { deletionState: 'deleting' });
  await mkEvent('x', { deletionState: 'deleting' });
  await Branch.updateOne({ _id: x.b }, { deletionState: 'deleting' });
  await mkEvent('y', { deletionState: 'deleting' });
  await mkEvent('y');
  expect(await countPendingDeletions(sa)).toBe(2);
  await expect(countPendingDeletions(admin(x.b))).rejects.toMatchObject({ status: 403 });
});
