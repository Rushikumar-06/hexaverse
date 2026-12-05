import { afterAll, beforeAll, beforeEach, expect, test } from 'vitest';
import { Announcement } from '@/models';
import { createAnnouncement, listAnnouncements, removeAnnouncement, updateAnnouncement } from '@/services/announcements';
import { clearTestDb, startTestDb, stopTestDb } from '../helpers/db';
import { admin, mkEvent, sa } from '../helpers/world';

beforeAll(startTestDb);
afterAll(stopTestDb);
beforeEach(clearTestDb);

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

test('scoped to one event; ordered by displayOrder (unset last) then newest first', async () => {
  const w = await mkEvent('a');
  const other = await mkEvent('a');
  await createAnnouncement(sa, other.b, other.e, { title: 'elsewhere', message: 'm' });
  await createAnnouncement(admin(w.b), w.b, w.e, { title: 'old', message: 'm' });
  await sleep(5);
  await createAnnouncement(sa, w.b, w.e, { title: 'new', message: 'm' });
  await createAnnouncement(sa, w.b, w.e, { title: 'pinned2', message: 'm', displayOrder: 2 });
  await createAnnouncement(sa, w.b, w.e, { title: 'pinned1', message: 'm', displayOrder: 1 });
  expect((await listAnnouncements(sa, w.b, w.e)).map((a) => a.title)).toEqual(['pinned1', 'pinned2', 'new', 'old']);
});

test('other branch admin → 403; announcement of another event → 404', async () => {
  const A = await mkEvent('a');
  const B = await mkEvent('b');
  const a = await createAnnouncement(sa, A.b, A.e, { title: 't', message: 'm' });
  await expect(createAnnouncement(admin(B.b), A.b, A.e, { title: 't', message: 'm' })).rejects.toMatchObject({ status: 403 });
  await expect(listAnnouncements(admin(B.b), A.b, A.e)).rejects.toMatchObject({ status: 403 });
  await expect(updateAnnouncement(sa, B.b, B.e, String(a._id), { title: 'x' })).rejects.toMatchObject({ status: 404 });
  await expect(removeAnnouncement(sa, B.b, B.e, String(a._id))).rejects.toMatchObject({ status: 404 });
});

test('limits: title ≤ 200, message ≤ 5000, both required; text stored as given', async () => {
  const { b, e } = await mkEvent();
  await expect(createAnnouncement(sa, b, e, { title: 'x'.repeat(201), message: 'm' })).rejects.toMatchObject({ name: 'ZodError' });
  await expect(createAnnouncement(sa, b, e, { title: 't', message: 'x'.repeat(5001) })).rejects.toMatchObject({ name: 'ZodError' });
  await expect(createAnnouncement(sa, b, e, { title: ' ', message: 'm' })).rejects.toMatchObject({ name: 'ZodError' });
  expect(await createAnnouncement(sa, b, e, { title: 't', message: '<b>hi</b>' })).toMatchObject({ message: '<b>hi</b>' });
});

test('edit and permanent delete', async () => {
  const { b, e } = await mkEvent();
  const a = await createAnnouncement(sa, b, e, { title: 't', message: 'm', displayOrder: 1 });
  expect(await updateAnnouncement(sa, b, e, String(a._id), { title: 'T2', displayOrder: null })).toMatchObject({ title: 'T2', displayOrder: null, message: 'm' });
  await removeAnnouncement(sa, b, e, String(a._id));
  expect(await Announcement.countDocuments()).toBe(0);
});
