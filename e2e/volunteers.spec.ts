import bcrypt from 'bcryptjs';
import { MongoClient, ObjectId } from 'mongodb';
import { expect, test, type Page } from '@playwright/test';
import { BASE_URL, E2E_DB } from '../playwright.config';

const ADMIN = { email: 'vol-admin@e2e.test', password: 'branch-admin-e2e-pass' };
const VOL = { email: 'helper@e2e.test', password: 'volunteer-pass' };
const branchId = new ObjectId();
const mine = new ObjectId();
const other = new ObjectId();
const red = new ObjectId();

test.beforeAll(async () => {
  const c = await MongoClient.connect(E2E_DB);
  const db = c.db();
  const now = new Date();
  await db.collection('branches').insertOne({ _id: branchId, name: 'Volunteer Campus', slug: 'vol-campus', description: '', logoMediaId: null, deletionState: 'active', guardVersion: 0, createdAt: now, updatedAt: now });
  const ev = (_id: ObjectId, name: string) => ({
    _id, branchId, name, slug: name.toLowerCase().replace(/ /g, '-'), description: '', bannerMediaId: null, startDate: '2026-12-10', endDate: '2026-12-12',
    publicationState: 'draft', lifecycleStatus: 'upcoming', firstPublishedAt: null, pointsSequence: 0, deletionState: 'active', guardVersion: 0, createdAt: now, updatedAt: now,
  });
  await db.collection('events').insertMany([ev(mine, 'Helper Cup'), ev(other, 'Other Cup')]);
  await db.collection('houses').insertOne({
    _id: red, branchId, eventId: mine, name: 'Red', slug: 'red', logoMediaId: null, colour: '#ff0000', description: '',
    totalPoints: 0, pointsReachedAt: null, pointsReachedOrder: 0, createdAt: now, updatedAt: now,
  });
  await db.collection('users').insertOne({
    name: 'Vol Admin', email: ADMIN.email, role: 'branch_admin', branchId, active: true, sessionVersion: 0,
    passwordHash: await bcrypt.hash(ADMIN.password, 4), createdAt: now, updatedAt: now,
  });
  await c.close();
});

// Specs share one DB: leave it as found.
test.afterAll(async () => {
  const c = await MongoClient.connect(E2E_DB);
  const db = c.db();
  for (const col of await db.collections()) await col.deleteMany(col.collectionName === 'branches' ? { _id: branchId } : { branchId });
  await c.close();
});

async function login(page: Page, { email, password }: { email: string; password: string }) {
  await page.goto('/admin/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
}

test('branch admin creates a volunteer who can only work on their one event', async ({ page, browser }) => {
  // Branch admin creates the volunteer from the Volunteers page.
  await login(page, ADMIN);
  await expect(page).toHaveURL(/\/admin\/dashboard$/);
  await page.getByRole('link', { name: 'Volunteers' }).first().click();
  await expect(page.getByRole('heading', { name: 'Volunteers', level: 1 })).toBeVisible();
  await page.getByLabel('Full name').fill('Helper Hari');
  await page.getByLabel('Email (used to sign in)').fill(VOL.email);
  await page.getByRole('combobox', { name: 'Event' }).click();
  await page.getByRole('option', { name: 'Helper Cup' }).click();
  await page.getByLabel('Password').fill(VOL.password);
  await page.getByRole('button', { name: 'Create volunteer' }).click();
  await expect(page.getByTestId('volunteer-row')).toContainText('Helper Hari');
  await expect(page.getByTestId('volunteer-row')).toContainText('Helper Cup');

  // Volunteer signs in (separate browser session) and lands on their event.
  const ctx = await browser.newContext({ extraHTTPHeaders: { origin: BASE_URL } }); // API writes need the app's Origin (CSRF check)
  const v = await ctx.newPage();
  await login(v, VOL);
  await expect(v).toHaveURL(new RegExp(`/admin/events/${mine}/matches$`));
  await expect(v.getByRole('heading', { name: 'Helper Cup' })).toBeVisible();
  await expect(v.getByRole('heading', { name: 'Delete this event' })).toHaveCount(0);

  // Everything outside the event redirects back to it.
  for (const url of ['/admin/dashboard', '/admin/events', `/admin/events/${other}/houses`, '/admin/volunteers', '/super-admin/dashboard']) {
    await v.goto(url);
    await expect(v).toHaveURL(new RegExp(`/admin/events/${mine}/`));
  }

  // Only matches and points: setup is refused even inside the event, as are the sibling event and branch-level actions.
  const api = `/api/admin/branches/${branchId}/events`;
  const house = { name: 'Red', slug: 'red', colour: '#ff0000' };
  expect((await v.request.post(`${api}/${mine}/houses`, { data: house })).status()).toBe(403);
  expect((await v.request.post(`${api}/${other}/houses`, { data: house })).status()).toBe(403);
  expect((await v.request.post(api, { data: { name: 'N', slug: 'n', startDate: '2026-12-10', endDate: '2026-12-10' } })).status()).toBe(403);
  expect((await v.request.delete(`${api}/${mine}`)).status()).toBe(403);
  expect((await v.request.post('/api/admin/volunteers', { data: { name: 'X', email: 'x@e2e.test', eventId: String(mine), password: 'xxxxxx' } })).status()).toBe(403);
  await v.goto(`/admin/events/${mine}/houses`);
  await expect(v).toHaveURL(new RegExp(`/admin/events/${mine}/matches$`));

  // Points are allowed, and the branch admin sees them in the activity log.
  const pts = { houseId: String(red), amount: 5, reason: 'Relay win', requestId: 'e2e-vol-points-1' };
  expect((await v.request.post(`${api}/${mine}/points`, { data: pts })).status()).toBe(200);
  await page.reload();
  await expect(page.getByTestId('volunteer-log')).toContainText('+5 points to Red (total 5): Relay win');
  await expect(page.getByTestId('volunteer-log')).toContainText('Helper Hari · Helper Cup');

  // Deactivation signs the volunteer out immediately.
  await page.getByRole('button', { name: 'Deactivate' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Deactivate' }).click();
  await expect(page.getByTestId('volunteer-row')).toContainText('Deactivated');
  await v.goto(`/admin/events/${mine}/houses`);
  await expect(v).toHaveURL(/\/admin\/login$/);
  await ctx.close();
});
