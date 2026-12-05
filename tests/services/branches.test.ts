import { afterAll, beforeAll, beforeEach, expect, test } from 'vitest';
import { Types } from 'mongoose';
import { Branch, Media } from '@/models';
import { createBranch, getBranch, listBranches, updateBranch } from '@/services/branches';
import type { Actor } from '@/services/guard';
import { clearTestDb, startTestDb, stopTestDb } from '../helpers/db';

beforeAll(startTestDb);
afterAll(stopTestDb);
beforeEach(clearTestDb);

const sa: Actor = { id: new Types.ObjectId().toString(), name: 'S', role: 'super_admin', branchId: null };
const ba: Actor = { id: new Types.ObjectId().toString(), name: 'B', role: 'branch_admin', branchId: new Types.ObjectId().toString() };

test('super admin creates and lists branches', async () => {
  const b = await createBranch(sa, { name: ' Hyderabad ', slug: 'hyd' });
  expect(b).toMatchObject({ name: 'Hyderabad', slug: 'hyd' });
  expect((await listBranches(sa)).map((x) => x.slug)).toEqual(['hyd']);
});

test('branch admin cannot create, list, read or update branches → 403', async () => {
  const b = await createBranch(sa, { name: 'A', slug: 'a' });
  await expect(createBranch(ba, { name: 'X', slug: 'x' })).rejects.toMatchObject({ status: 403 });
  await expect(listBranches(ba)).rejects.toMatchObject({ status: 403 });
  await expect(getBranch(ba, String(b._id))).rejects.toMatchObject({ status: 403 });
  await expect(updateBranch(ba, String(b._id), { name: 'Y' })).rejects.toMatchObject({ status: 403 });
});

test('duplicate slug → 409', async () => {
  await createBranch(sa, { name: 'A', slug: 'hyd' });
  await expect(createBranch(sa, { name: 'B', slug: 'hyd' })).rejects.toMatchObject({ status: 409 });
});

test('invalid slug / empty name → ZodError', async () => {
  await expect(createBranch(sa, { name: 'A', slug: 'Bad Slug' })).rejects.toMatchObject({ name: 'ZodError' });
  await expect(createBranch(sa, { name: '  ', slug: 'ok' })).rejects.toMatchObject({ name: 'ZodError' });
});

test('patch with slug → 400 "slug cannot change"; name edit works', async () => {
  const b = await createBranch(sa, { name: 'A', slug: 'a' });
  await expect(updateBranch(sa, String(b._id), { slug: 'b' })).rejects.toMatchObject({ status: 400, message: 'slug cannot change' });
  expect(await updateBranch(sa, String(b._id), { name: 'Renamed', description: 'd' })).toMatchObject({ name: 'Renamed', slug: 'a', description: 'd' });
});

test('update unknown / deleting branch → 404', async () => {
  await expect(updateBranch(sa, new Types.ObjectId().toString(), { name: 'x' })).rejects.toMatchObject({ status: 404 });
  const b = await Branch.create({ name: 'D', slug: 'd', deletionState: 'deleting' });
  await expect(updateBranch(sa, String(b._id), { name: 'x' })).rejects.toMatchObject({ status: 404 });
  expect(await listBranches(sa)).toHaveLength(0);
});

test('logo must be this branch\'s own branch-level media', async () => {
  const b = await createBranch(sa, { name: 'A', slug: 'a' });
  const media = (branchId: Types.ObjectId) => Media.create({ branchId, cloudinaryPublicId: 'p', resourceType: 'image', deliveryType: 'authenticated', contentType: 'image/png', byteSize: 1 });
  const other = await media(new Types.ObjectId());
  await expect(updateBranch(sa, String(b._id), { logoMediaId: String(other._id) })).rejects.toMatchObject({ status: 404 });
  const own = await media(b._id);
  expect((await updateBranch(sa, String(b._id), { logoMediaId: String(own._id) })).logoMediaId?.toString()).toBe(String(own._id));
});

test('branchSummaries counts admins (active/total) and events per branch', async () => {
  const { User, Event } = await import('@/models');
  const a = await createBranch(sa, { name: 'A', slug: 'a' });
  await createBranch(sa, { name: 'B', slug: 'b' });
  await User.create([
    { name: 'x', email: 'x@x.in', passwordHash: 'h', role: 'branch_admin', branchId: a._id },
    { name: 'y', email: 'y@x.in', passwordHash: 'h', role: 'branch_admin', branchId: a._id, active: false },
  ]);
  await Event.create({ branchId: a._id, name: 'E', slug: 'e', startDate: '2026-01-01', endDate: '2026-01-02' });
  const { branchSummaries } = await import('@/services/branches');
  expect(await branchSummaries(sa)).toEqual([
    expect.objectContaining({ slug: 'a', admins: 2, activeAdmins: 1, events: 1 }),
    expect.objectContaining({ slug: 'b', admins: 0, activeAdmins: 0, events: 0 }),
  ]);
  await expect(branchSummaries(ba)).rejects.toMatchObject({ status: 403 });
});

test('empty logoMediaId → ZodError, not a 500 CastError', async () => {
  const b = await createBranch(sa, { name: 'A', slug: 'a' });
  await expect(updateBranch(sa, String(b._id), { logoMediaId: '' })).rejects.toMatchObject({ name: 'ZodError' });
});
