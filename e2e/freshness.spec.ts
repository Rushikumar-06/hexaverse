import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { MongoClient, ObjectId } from 'mongodb';
import { expect, test } from '@playwright/test';
import { E2E_DB } from '../playwright.config';
import { purgePublicCache, seedPublic, unseed, type PublicSeed } from './seed';

// Refresh freshness (§13.1): a visitor's next reload shows the latest committed data, with the public
// read cache on (run with E2E_PROD=1 for a production build).
const ADMIN = { email: 'fresh@e2e.test', password: 'fresh-admin-e2e-pass' };
let S: PublicSeed;
let bannerId: ObjectId;

test.beforeAll(async () => {
  const c = await MongoClient.connect(E2E_DB);
  const db = c.db();
  S = await seedPublic(db, 'fresh', 'Fresh Campus');
  const now = new Date();
  await db.collection('users').insertOne({
    name: 'Fresh Admin', email: ADMIN.email, role: 'branch_admin', branchId: S.branchId, active: true, sessionVersion: 0,
    passwordHash: await bcrypt.hash(ADMIN.password, 4), createdAt: now, updatedAt: now,
  });
  bannerId = new ObjectId();
  await db.collection('media').insertOne({
    _id: bannerId, branchId: S.branchId, eventId: S.live._id, cloudinaryPublicId: 'e2e/banner', resourceType: 'image',
    deliveryType: 'authenticated', contentType: 'image/png', byteSize: 1, originalName: 'b.png', pendingDeletion: false, createdAt: now, updatedAt: now,
  });
  await db.collection('events').updateOne({ _id: S.live._id }, { $set: { bannerMediaId: bannerId } });
  await c.close();
  await purgePublicCache(S.branchId, 'Fresh Campus');
});

test.afterAll(async () => {
  const c = await MongoClient.connect(E2E_DB);
  await unseed(c.db(), S.branchId);
  await c.close();
});

test('visitor reload shows new standings, then 404 after unpublish', async ({ browser, baseURL }) => {
  const visitorCtx = await browser.newContext();
  const visitor = await visitorCtx.newPage();
  const board = `${S.eventPath}/leaderboard`;
  const ranks = visitor.getByRole('table', { name: /House standings/ }).getByRole('rowheader');
  await visitor.goto(board);
  await expect(ranks).toHaveText([/Agni/, /Vayu/, /Jal/, /Prithvi/, /Suvarna/, /Neel/]);

  // Admin, in a separate session, posts points that move Prithvi to the top.
  const adminCtx = await browser.newContext();
  const admin = await adminCtx.newPage();
  await admin.goto('/admin/login');
  await admin.getByLabel('Email').fill(ADMIN.email);
  await admin.getByLabel('Password', { exact: true }).fill(ADMIN.password);
  await admin.getByRole('button', { name: 'Sign in' }).click();
  await expect(admin).toHaveURL(/\/admin\/dashboard$/);
  const api = `/api/admin/branches/${S.branchId}/events/${S.live._id}`;
  const headers = { origin: new URL(baseURL!).origin };
  const posted = await admin.request.post(`${api}/points`, {
    headers, data: { houseId: String(S.houses.prithvi), amount: 500, reason: 'Relay final', requestId: randomUUID() },
  });
  expect(posted.status()).toBe(200);

  // Open page does not change by itself; the reload does.
  await expect(ranks).toHaveText([/Agni/, /Vayu/, /Jal/, /Prithvi/, /Suvarna/, /Neel/]);
  await visitor.reload();
  await expect(ranks).toHaveText([/Prithvi/, /Agni/, /Vayu/, /Jal/, /Suvarna/, /Neel/]);

  // Admin unpublishes: the visitor's reload and the saved image URL are both gone.
  const unpub = await admin.request.patch(api, { headers, data: { publicationState: 'draft' } });
  expect(unpub.status()).toBe(200);
  const res = await visitor.reload();
  expect(res?.status()).toBe(404);
  const media = await visitor.request.get(`/api/public/media/${bannerId}?w=640`);
  expect(media.status()).toBe(404);
  expect(media.headers()['cache-control']).toBe('private, no-store');
  const branch = await visitor.goto(`/branches/fresh`);
  expect(branch?.status()).toBe(200);
  await expect(visitor.getByText('Sports Week 2026')).toHaveCount(0);

  await visitorCtx.close();
  await adminCtx.close();
});
