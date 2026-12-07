import { afterAll, beforeAll, beforeEach, expect, test } from 'vitest';
import { Types } from 'mongoose';
import { Branch, Event, Match } from '@/models';
import { createEvent, getEventForAdmin, listEvents, updateEvent } from '@/services/events';
import type { Actor } from '@/services/guard';
import { clearTestDb, startTestDb, stopTestDb } from '../helpers/db';

beforeAll(startTestDb);
afterAll(stopTestDb);
beforeEach(clearTestDb);

const sa: Actor = { id: new Types.ObjectId().toString(), name: 'S', role: 'super_admin', branchId: null };
const admin = (branchId: string): Actor => ({ id: new Types.ObjectId().toString(), name: 'B', role: 'branch_admin', branchId });
const mkBranch = async (slug: string) => String((await Branch.create({ name: slug, slug }))._id);
const base = { name: 'Sports Day', slug: 'sports-day', startDate: '2026-12-10', endDate: '2026-12-12' };

test('branch admin creates, lists and reads events of own branch', async () => {
  const b = await mkBranch('a');
  const ev = await createEvent(admin(b), b, { ...base, rules: 'old client', guidelines: 'old client' });
  expect(ev).toMatchObject({ name: 'Sports Day', publicationState: 'draft', lifecycleStatus: 'upcoming', firstPublishedAt: null });
  expect(ev).not.toHaveProperty('rules');
  expect(ev).not.toHaveProperty('guidelines');
  await Event.collection.updateOne({ _id: ev._id }, { $set: { rules: 'legacy rules', guidelines: 'legacy guidelines' } });
  const listed = await listEvents(admin(b), b);
  expect(listed.map((e) => e.slug)).toEqual(['sports-day']);
  const detail = await getEventForAdmin(sa, b, String(ev._id));
  expect(detail).toMatchObject({ slug: 'sports-day' });
  const updated = await updateEvent(sa, b, String(ev._id), { rules: 'old client', guidelines: 'old client' });
  for (const result of [listed[0], detail, updated]) {
    expect(result).not.toHaveProperty('rules');
    expect(result).not.toHaveProperty('guidelines');
  }
  expect(await Event.collection.findOne({ _id: ev._id })).toMatchObject({ rules: 'legacy rules', guidelines: 'legacy guidelines' });
});

test('end before start → 400', async () => {
  const b = await mkBranch('a');
  await expect(createEvent(sa, b, { ...base, endDate: '2026-12-09' })).rejects.toMatchObject({ status: 400 });
  const ev = await createEvent(sa, b, base);
  await expect(updateEvent(sa, b, String(ev._id), { endDate: '2026-12-01' })).rejects.toMatchObject({ status: 400 });
});

test('invalid calendar date → ZodError', async () => {
  const b = await mkBranch('a');
  await expect(createEvent(sa, b, { ...base, startDate: '2026-02-30' })).rejects.toMatchObject({ name: 'ZodError' });
});

test('branch admin of another branch → 403 on every operation', async () => {
  const [a, b] = [await mkBranch('a'), await mkBranch('b')];
  const ev = await createEvent(sa, a, base);
  const other = admin(b);
  await expect(createEvent(other, a, base)).rejects.toMatchObject({ status: 403 });
  await expect(listEvents(other, a)).rejects.toMatchObject({ status: 403 });
  await expect(getEventForAdmin(other, a, String(ev._id))).rejects.toMatchObject({ status: 403 });
  await expect(updateEvent(other, a, String(ev._id), { name: 'x' })).rejects.toMatchObject({ status: 403 });
});

test('event id from another branch → 404', async () => {
  const [a, b] = [await mkBranch('a'), await mkBranch('b')];
  const ev = await createEvent(sa, a, base);
  await expect(getEventForAdmin(sa, b, String(ev._id))).rejects.toMatchObject({ status: 404 });
  await expect(updateEvent(sa, b, String(ev._id), { name: 'x' })).rejects.toMatchObject({ status: 404 });
});

test('slug unique per branch → 409; same slug in another branch OK', async () => {
  const [a, b] = [await mkBranch('a'), await mkBranch('b')];
  await createEvent(sa, a, base);
  await expect(createEvent(sa, a, base)).rejects.toMatchObject({ status: 409 });
  await expect(createEvent(sa, b, base)).resolves.toBeTruthy();
});

test('slug editable while draft; after first publish slug edit → 400, name edit OK', async () => {
  const b = await mkBranch('a');
  const id = String((await createEvent(sa, b, base))._id);
  expect(await updateEvent(sa, b, id, { slug: 'renamed' })).toMatchObject({ slug: 'renamed' });
  const pub = await updateEvent(sa, b, id, { publicationState: 'published' });
  expect(pub.firstPublishedAt).toBeInstanceOf(Date);
  await updateEvent(sa, b, id, { publicationState: 'draft' });
  await expect(updateEvent(sa, b, id, { slug: 'again' })).rejects.toMatchObject({ status: 400 });
  expect(await updateEvent(sa, b, id, { name: 'New Name', slug: 'renamed' })).toMatchObject({ name: 'New Name', slug: 'renamed' });
});

test('first publish timestamp is kept on re-publish', async () => {
  const b = await mkBranch('a');
  const id = String((await createEvent(sa, b, base))._id);
  const first = (await updateEvent(sa, b, id, { publicationState: 'published' })).firstPublishedAt;
  await updateEvent(sa, b, id, { publicationState: 'draft' });
  expect((await updateEvent(sa, b, id, { publicationState: 'published' })).firstPublishedAt).toEqual(first);
});

test('publication and lifecycle change independently', async () => {
  const b = await mkBranch('a');
  const id = String((await createEvent(sa, b, base))._id);
  expect(await updateEvent(sa, b, id, { lifecycleStatus: 'completed' })).toMatchObject({ lifecycleStatus: 'completed', publicationState: 'draft' });
  expect(await updateEvent(sa, b, id, { publicationState: 'published' })).toMatchObject({ lifecycleStatus: 'completed', publicationState: 'published' });
});

test('date shrink that excludes a match → 409 naming the count; inclusive Kolkata end date OK', async () => {
  const b = await mkBranch('a');
  const ev = await createEvent(sa, b, base);
  const m = (iso: string) => ({ branchId: b, eventId: ev._id, sportId: new Types.ObjectId(), house1Id: new Types.ObjectId(), house2Id: new Types.ObjectId(), scheduledAt: new Date(iso) });
  // 2026-12-12 23:00 IST = 17:30Z: still on the 12th in Kolkata.
  await Match.create([m('2026-12-12T17:30:00Z'), m('2026-12-11T05:00:00Z')]);
  await expect(updateEvent(sa, b, String(ev._id), { endDate: '2026-12-11' })).rejects.toMatchObject({ status: 409, message: expect.stringContaining('1 match') });
  await expect(updateEvent(sa, b, String(ev._id), { startDate: '2026-12-12' })).rejects.toMatchObject({ status: 409 });
  expect(await updateEvent(sa, b, String(ev._id), { startDate: '2026-12-11' })).toMatchObject({ startDate: '2026-12-11' });
});

test('deleting branch → 404; unknown fields stripped', async () => {
  const b = await mkBranch('a');
  const ev = await createEvent(sa, b, { ...base, pointsSequence: 99, guardVersion: 5 });
  expect(ev.pointsSequence).toBe(0);
  await Branch.updateOne({ _id: b }, { deletionState: 'deleting' });
  await expect(createEvent(sa, b, { ...base, slug: 'x' })).rejects.toMatchObject({ status: 404 });
});
