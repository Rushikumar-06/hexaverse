import bcrypt from 'bcryptjs';
import { MongoClient, type ObjectId } from 'mongodb';
import { expect, test, type Page } from '@playwright/test';
import { E2E_DB } from '../playwright.config';

const shots = process.env.SHOTS; // set SHOTS=<dir> to capture review screenshots
const ADMIN = { email: 'events@e2e.test', password: 'branch-admin-e2e-pass' };

let branchId: ObjectId;

test.beforeAll(async () => {
  const c = await MongoClient.connect(E2E_DB);
  const db = c.db();
  const now = new Date();
  const { insertedId } = await db.collection('branches').insertOne({ name: 'Vizag Campus', slug: 'vizag', description: '', logoMediaId: null, deletionState: 'active', guardVersion: 0, createdAt: now, updatedAt: now });
  await db.collection('users').insertOne({
    name: 'Priya Admin', email: ADMIN.email, role: 'branch_admin', branchId: insertedId, active: true, sessionVersion: 0,
    passwordHash: await bcrypt.hash(ADMIN.password, 4), createdAt: now, updatedAt: now,
  });
  branchId = insertedId;
  await c.close();
});

// Specs share one DB: leave it as found (the super-admin spec starts from an empty branch list).
test.afterAll(async () => {
  const c = await MongoClient.connect(E2E_DB);
  const db = c.db();
  for (const col of await db.collections()) await col.deleteMany(col.collectionName === 'branches' ? { _id: branchId } : { branchId });
  await c.close();
});

async function login(page: Page) {
  await page.goto('/admin/login');
  await page.getByLabel('Email').fill(ADMIN.email);
  await page.getByLabel('Password').fill(ADMIN.password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/admin\/dashboard$/);
}

async function addRecord(page: Page, noun: string, fill: (form: ReturnType<Page['getByRole']>) => Promise<void>) {
  const form = page.getByRole('form', { name: `Add a ${noun}` });
  if (!(await form.isVisible())) await page.getByRole('button', { name: `Add ${noun}` }).click();
  await fill(form);
  await form.getByRole('button', { name: `Add ${noun}` }).click();
  await expect(page.getByText(new RegExp(`^${noun} added$`, 'i'))).toBeVisible();
}

test('branch admin sets up an event and runs a competition', async ({ page }) => {
  await login(page);
  if (shots) await page.screenshot({ path: `${shots}/branch-dashboard-empty.png`, fullPage: true });

  // ── Task 15: event setup ──
  await page.getByRole('link', { name: 'Create the first event' }).click();
  await page.getByLabel('Event name').fill('Sports Day 2026');
  await expect(page.getByLabel('Public link')).toHaveValue('sports-day-2026');
  await page.getByLabel('First day').fill('2026-12-10');
  await page.getByLabel('Last day').fill('2026-12-09');
  await page.getByRole('button', { name: 'Create draft event' }).click();
  await expect(page.getByText('End date must be on or after the start date')).toBeVisible();
  await page.getByLabel('Last day').fill('2026-12-12');
  await page.getByRole('button', { name: 'Create draft event' }).click();
  await expect(page).toHaveURL(/\/admin\/events\/[a-f0-9]{24}\/houses$/);
  await expect(page.getByRole('navigation', { name: 'You are editing' })).toContainText('Vizag Campus');
  await expect(page.getByRole('navigation', { name: 'You are editing' })).toContainText('Sports Day 2026');

  for (const name of ['Red House', 'Blue House']) {
    await addRecord(page, 'house', async (f) => {
      await f.getByLabel('House name').fill(name);
    });
  }
  await expect(page.getByRole('row', { name: /Red House/ })).toBeVisible();
  await expect(page.getByRole('row', { name: /Blue House/ })).toBeVisible();
  // Each new house starts with a different suggested colour.
  const swatches = await page.locator('tbody span[aria-hidden].rounded-full').evaluateAll((els) => els.map((e) => getComputedStyle(e).backgroundColor));
  expect(new Set(swatches).size).toBe(2);

  await page.getByRole('link', { name: 'Sports', exact: true }).click();
  await addRecord(page, 'sport', async (f) => { await f.getByLabel('Sport name').fill('Football'); });

  await page.getByRole('link', { name: 'Categories', exact: true }).click();
  await addRecord(page, 'category', async (f) => {
    await f.getByLabel('Sport').selectOption({ label: 'Football' });
    await f.getByLabel('Category name').fill("Men's");
  });

  await page.getByRole('link', { name: 'Rounds', exact: true }).click();
  await addRecord(page, 'round', async (f) => {
    await f.getByLabel('Sport').selectOption({ label: 'Football' });
    await f.getByLabel('Round name').fill('Final');
    await f.getByLabel('Order (optional)').fill('1');
  });
  if (shots) await page.screenshot({ path: `${shots}/rounds.png`, fullPage: true });

  await page.getByRole('link', { name: 'Settings', exact: true }).click();
  await page.getByLabel('Visibility').selectOption('published');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByText('Event saved')).toBeVisible();
  await expect(page.getByText('Fixed: this event has been published')).toBeVisible();
  await expect(page.getByRole('link', { name: /Public page/ })).toBeVisible();
  if (shots) await page.screenshot({ path: `${shots}/settings.png`, fullPage: true });

  // ── Task 20: competition ──
  await page.getByRole('link', { name: 'Matches', exact: true }).click();
  await page.getByRole('button', { name: 'Schedule a match' }).click();
  const dlg = page.getByRole('dialog');
  await dlg.getByLabel('Sport').selectOption({ label: 'Football' });
  await dlg.getByLabel('Category (optional)').selectOption({ label: "Men's" });
  await dlg.getByLabel('Round (optional)').selectOption({ label: 'Final' });
  await dlg.getByLabel('House 1').selectOption({ label: 'Red House' });
  await dlg.getByLabel('House 2').selectOption({ label: 'Blue House' });
  await dlg.getByLabel('Date').fill('2026-12-11');
  await dlg.getByLabel('Start time (IST)').fill('10:30');
  await dlg.getByLabel('Playing area').fill('Ground 2');
  await dlg.getByRole('button', { name: 'Schedule match' }).click();
  await expect(page.getByText('Match scheduled')).toBeVisible();
  const row = page.getByTestId('match-row');
  await expect(row).toContainText('Ground 2');
  await expect(row).toContainText('Upcoming');

  // Enter scores while ongoing (equal is fine), then complete with a winner.
  await row.getByRole('button', { name: /Edit/ }).click();
  await dlg.getByLabel('Status').selectOption('ongoing');
  await dlg.getByLabel('Score').first().fill('1');
  await dlg.getByLabel('Score').last().fill('1');
  await dlg.getByRole('button', { name: 'Save match' }).click();
  await expect(row).toContainText('Ongoing');

  await row.getByRole('button', { name: /Edit/ }).click();
  await dlg.getByLabel('Status').selectOption('completed');
  await dlg.getByLabel('Winner').selectOption({ label: 'Red House' });
  await dlg.getByRole('button', { name: 'Save match' }).click();
  await expect(dlg.getByText('Final scores cannot be equal')).toBeVisible();
  await dlg.getByLabel('Score').first().fill('3');
  await dlg.getByRole('button', { name: 'Save match' }).click();
  await expect(row).toContainText('Completed');
  await expect(row).toContainText('(winner)');
  if (shots) await page.screenshot({ path: `${shots}/matches.png`, fullPage: true });

  // Points: never automatic; add and deduct by hand; order follows.
  await page.getByRole('link', { name: 'Leaderboard', exact: true }).click();
  const board = page.getByTestId('leaderboard');
  await expect(board.locator('li').first()).toContainText('Red House'); // created first, both on 0
  const post = async (dir: 'Add' | 'Deduct', house: string, amount: string, reason: string) => {
    const form = page.getByRole('form', { name: 'Add or deduct points' });
    await form.getByText(dir, { exact: true }).click();
    const sel = form.getByLabel('House');
    await sel.selectOption((await sel.locator('option', { hasText: house }).getAttribute('value'))!);
    await form.getByLabel('Points').fill(amount);
    await form.getByLabel('Reason').fill(reason);
    await form.getByRole('button', { name: `${dir} points` }).click();
  };
  await expect(board.locator('li').first()).toContainText('0');
  await post('Add', 'Blue House', '50', 'Relay win');
  await expect(page.getByText('Blue House: +50 points. New total 50.')).toBeVisible();
  await expect(board.locator('li').first()).toContainText('Blue House');
  await post('Add', 'Red House', '70', 'Football final victory');
  await expect(board.locator('li').first()).toContainText('Red House');
  await post('Deduct', 'Red House', '100', 'Rule violation');
  await expect(page.getByText('Rejected: the house total cannot go negative')).toBeVisible();
  await post('Deduct', 'Red House', '30', 'Rule violation');
  await expect(board.locator('li').first()).toContainText('Blue House');
  await expect(board.locator('li').last()).toContainText('40');
  await expect(page.getByRole('heading', { name: /Points history/ })).toContainText('(3)');
  if (shots) await page.screenshot({ path: `${shots}/leaderboard.png`, fullPage: true });

  // Announcement
  await page.getByRole('link', { name: 'Announcements', exact: true }).click();
  await addRecord(page, 'announcement', async (f) => {
    await f.getByLabel('Title').fill('Finals moved');
    await f.getByLabel('Message').fill('The football final starts at 10:30 on Ground 2.');
  });
  await expect(page.getByRole('row', { name: /Finals moved/ })).toBeVisible();

  if (shots) {
    await page.setViewportSize({ width: 390, height: 844 });
    for (const s of ['matches', 'leaderboard', 'houses']) {
      await page.getByRole('link', { name: s[0].toUpperCase() + s.slice(1), exact: true }).click();
      await page.waitForURL(new RegExp(`/${s}$`));
      await page.screenshot({ path: `${shots}/${s}-mobile.png`, fullPage: true });
    }
  }
});
