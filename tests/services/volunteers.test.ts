import { afterAll, beforeAll, beforeEach, expect, test } from 'vitest';
import { Branch, User, VolunteerLog } from '@/models';
import { requireActor, type Actor } from '@/services/guard';
import { createVolunteer, deleteOldVolunteerLogs, listVolunteerLogs, listVolunteers, setPassword, updateAdmin, createBranchAdmin, verifyLogin } from '@/services/users';
import { createEvent, listEvents, updateEvent } from '@/services/events';
import { createHouse } from '@/services/houses';
import { createSport } from '@/services/sports';
import { createMatch, removeMatch, updateMatch } from '@/services/matches';
import { postPoints } from '@/services/points';
import { deleteEvent } from '@/services/deletion';
import { clearTestDb, startTestDb, stopTestDb } from '../helpers/db';
import { admin, mkEvent, sa } from '../helpers/world';

beforeAll(startTestDb);
afterAll(stopTestDb);
beforeEach(clearTestDb);

const PW = 'volunteer-pass';
const session = (uid: string, sv = 0) => async () => ({ uid, sv, at: Date.now() });
const vol = async (by: Actor, eventId: string, email = 'v@x.in') => (await createVolunteer(by, { name: 'Vee', email, eventId, password: PW })).user;

test('volunteer only updates matches and posts points, and every change is logged', async () => {
  const { b, e } = await mkEvent('a');
  const v = await requireActor(session(String((await vol(admin(b), e))._id)));
  const [red, blue] = await Promise.all(['red', 'blue'].map((s) => createHouse(admin(b), b, e, { name: s, slug: s, colour: '#123456' })));
  const sp = await createSport(admin(b), b, e, { name: 'F', slug: 'f' });
  const base = { sportId: String(sp._id), house1Id: String(red._id), house2Id: String(blue._id), scheduledAt: '2026-12-11T10:00:00+05:30' };
  const m = await createMatch(admin(b), b, e, base);

  for (const f of [
    () => createHouse(v, b, e, { name: 'G', slug: 'g', colour: '#123456' }), () => createSport(v, b, e, { name: 'X', slug: 'x' }),
    () => updateEvent(v, b, e, { name: 'Renamed' }), () => createMatch(v, b, e, base), () => removeMatch(v, b, e, String(m._id)),
  ]) await expect(f()).rejects.toMatchObject({ status: 403 });

  await updateMatch(v, b, e, String(m._id), { revision: 0, status: 'ongoing' });
  await postPoints(v, b, e, { houseId: String(red._id), amount: 5, reason: 'win', requestId: 'req-00001' });
  await postPoints(v, b, e, { houseId: String(red._id), amount: 5, reason: 'win', requestId: 'req-00001' }); // replay: not a new change
  await updateMatch(admin(b), b, e, String(m._id), { revision: 1, status: 'upcoming' }); // admins are not logged

  const logs = await VolunteerLog.find().sort({ createdAt: 1 }).lean();
  expect(logs.map((l) => l.action)).toEqual(['match.update', 'points.post']);
  expect(logs[0]).toMatchObject({ userName: 'Vee', before: { status: 'upcoming' }, after: { status: 'ongoing', revision: 1 } });
  expect(logs[1]).toMatchObject({ after: { amount: 5, reason: 'win', balanceAfter: 5 } });

  // Admins read the log for their own scope only; volunteers can't read it.
  const far = await mkEvent('z');
  expect((await listVolunteerLogs(admin(b))).total).toBe(2);
  expect((await listVolunteerLogs(sa)).total).toBe(2);
  expect((await listVolunteerLogs(admin(far.b))).total).toBe(0);
  await expect(listVolunteerLogs(v)).rejects.toMatchObject({ status: 403 });

  // Only entries at least 15 days old can be deleted, and only within the admin's scope.
  await expect(deleteOldVolunteerLogs(v)).rejects.toMatchObject({ status: 403 });
  expect(await deleteOldVolunteerLogs(admin(b))).toEqual({ deleted: 0 });
  const day = 86400000;
  await VolunteerLog.collection.updateOne({ _id: logs[0]._id }, { $set: { createdAt: new Date(Date.now() - 15 * day - 1000) } });
  await VolunteerLog.collection.updateOne({ _id: logs[1]._id }, { $set: { createdAt: new Date(Date.now() - 14 * day) } });
  expect((await listVolunteerLogs(admin(b))).deletable).toBe(1);
  expect(await deleteOldVolunteerLogs(admin(far.b))).toEqual({ deleted: 0 });
  expect(await deleteOldVolunteerLogs(admin(b))).toEqual({ deleted: 1 });
  expect((await VolunteerLog.find().lean()).map((l) => l.action)).toEqual(['points.post']);
});

test('volunteer stays inside its own event', async () => {
  const { b, e } = await mkEvent('a');
  const other = await mkEvent('a'); // same branch, other event
  const far = await mkEvent('z'); // other branch
  const u = await vol(admin(b), e);
  const v = await requireActor(session(String(u._id)));
  expect(v).toMatchObject({ role: 'volunteer', branchId: b, eventId: e });


  await expect(createHouse(v, other.b, other.e, { name: 'Red', slug: 'red', colour: '#ff0000' })).rejects.toMatchObject({ status: 403 });
  await expect(createHouse(v, far.b, far.e, { name: 'Red', slug: 'red', colour: '#ff0000' })).rejects.toMatchObject({ status: 403 });
  await expect(listEvents(v, b)).rejects.toMatchObject({ status: 403 });
  await expect(createEvent(v, b, { name: 'N', slug: 'n', startDate: '2026-12-10', endDate: '2026-12-10' })).rejects.toMatchObject({ status: 403 });
  await expect(deleteEvent(v, b, e)).rejects.toMatchObject({ status: 403 });
  await expect(createVolunteer(v, { name: 'X', email: 'x@x.in', eventId: e, password: PW })).rejects.toMatchObject({ status: 403 });
});

test('branch admin manages only its own branch volunteers; super admin manages all', async () => {
  const { b, e } = await mkEvent('a');
  const far = await mkEvent('z');
  await expect(vol(admin(b), far.e)).rejects.toMatchObject({ status: 403 });
  const farVol = await vol(sa, far.e, 'far@x.in');
  const mine = await vol(admin(b), e);
  expect((await listVolunteers(admin(b))).map((u) => u.email)).toEqual(['v@x.in']);
  expect(await listVolunteers(sa)).toHaveLength(2);
  await expect(setPassword(admin(b), String(farVol._id), { password: 'newpass' })).rejects.toMatchObject({ status: 403 });
  await expect(setPassword(admin(b), String(mine._id), { password: 'newpass' })).resolves.toEqual({ ok: true });
  // A branch admin can't touch other branch admins.
  const ba = (await createBranchAdmin(sa, { name: 'BA', email: 'ba@x.in', branchId: b, password: PW })).user;
  await expect(updateAdmin(admin(b), String(ba._id), { active: false })).rejects.toMatchObject({ status: 403 });
});

test('moving or deactivating a volunteer ends its session; event deletion locks it out', async () => {
  const { b, e } = await mkEvent('a');
  const two = await mkEvent('a');
  const u = await vol(admin(b), e);
  const id = String(u._id);
  await updateAdmin(admin(b), id, { eventId: two.e });
  await expect(requireActor(session(id, 0))).rejects.toMatchObject({ status: 401 });
  expect(await requireActor(session(id, 1))).toMatchObject({ eventId: two.e });

  await deleteEvent(admin(b), b, two.e);
  await expect(requireActor(session(id, 2))).rejects.toMatchObject({ status: 401 });
  expect(await User.exists({ _id: id })).toBeNull();
});

test('volunteer login refused once its event is gone', async () => {
  const { b, e } = await mkEvent('a');
  await vol(sa, e);
  expect(await verifyLogin('v@x.in', PW, 'ip')).toBeTruthy();
  await Branch.updateOne({ _id: b }, { deletionState: 'deleting' });
  await expect(verifyLogin('v@x.in', PW, 'ip2')).rejects.toMatchObject({ status: 401 });
});
