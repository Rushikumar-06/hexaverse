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
  if (shots) {
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${shots}/login.png` });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({ path: `${shots}/login-mobile.png`, fullPage: true });
    await page.setViewportSize({ width: 1280, height: 720 });
  }
  await page.getByLabel('Email').fill(ADMIN.email);
  await page.getByLabel('Password', { exact: true }).fill(ADMIN.password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/admin\/dashboard$/);
}

/** Adds one record and waits until its row is listed (so the next add sees fresh data). */
async function addRecord(page: Page, noun: string, rowText: string, fill: (form: ReturnType<Page['getByRole']>) => Promise<void>) {
  const form = page.getByRole('form', { name: `Add a ${noun}` });
  if (!(await form.isVisible())) await page.getByRole('button', { name: `Add ${noun}` }).click();
  await fill(form);
  await form.getByRole('button', { name: `Add ${noun}` }).click();
  await expect(page.getByRole('row', { name: new RegExp(rowText) })).toBeVisible();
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
  const eventId = new URL(page.url()).pathname.split('/')[3];
  const removed = await page.request.get(`/api/admin/branches/${branchId}/events/${eventId}/announcements`);
  expect(removed.status()).toBe(404);

  for (const name of ['Red House', 'Blue House', 'Violet House']) {
    await addRecord(page, 'house', name, async (f) => {
      await f.getByLabel('House name').fill(name);
    });
  }
  await expect(page.getByRole('row', { name: /Red House/ })).toBeVisible();
  await expect(page.getByRole('row', { name: /Blue House/ })).toBeVisible();
  // Each new house starts with a different suggested colour.
  const swatches = await page.locator('tbody span[aria-hidden][style*=background]').evaluateAll((els) => els.map((e) => getComputedStyle(e).backgroundColor));
  expect(new Set(swatches).size).toBe(3);

  await page.getByRole('link', { name: 'Sports', exact: true }).click();
  await addRecord(page, 'sport', 'Football', async (f) => { await f.getByLabel('Sport name').fill('Football'); });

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
  await dlg.getByLabel('House 1', { exact: true }).selectOption({ label: 'Red House' });
  await dlg.getByLabel('House 2', { exact: true }).selectOption({ label: 'Blue House' });
  await dlg.getByLabel('Date').fill('2026-12-11');
  await dlg.getByRole('button', { name: 'Schedule match' }).click();
  await expect(page.getByText('Match scheduled').first()).toBeVisible();
  const row = page.getByTestId(/^match-(row|item)$/).filter({ visible: true });
  await expect(row).toContainText("Men's · Final");
  await expect(row).toContainText('Upcoming');

  // Ongoing, then complete with a winner.
  await row.getByRole('button', { name: /Edit/ }).click();
  await dlg.getByLabel('Status').selectOption('ongoing');
  await dlg.getByRole('button', { name: 'Save match' }).click();
  await expect(row).toContainText('Live');

  await row.getByRole('button', { name: /Edit/ }).click();
  await dlg.getByLabel('Status').selectOption('completed');
  await dlg.getByLabel('Winner').selectOption({ label: 'Red House' });
  // Changing a house clears the winner: it is never picked for the admin (§5.7).
  await dlg.getByLabel('House 1', { exact: true }).selectOption({ label: 'Violet House' });
  await expect(dlg.getByLabel('Winner')).toHaveValue('');
  await dlg.getByLabel('House 1', { exact: true }).selectOption({ label: 'Red House' });
  await dlg.getByLabel('Winner').selectOption({ label: 'Red House' });
  if (shots) await dlg.screenshot({ path: `${shots}/match-edit.png` });
  await dlg.getByRole('button', { name: 'Save match' }).click();
  await expect(row).toContainText(/· Final.*Done/);
  await expect(row).toContainText('(winner)');
  if (shots) await page.screenshot({ path: `${shots}/matches.png`, fullPage: true });

  // A later-round match can be scheduled before its houses are known.
  await page.getByRole('button', { name: 'Schedule a match' }).click();
  await dlg.getByLabel('Sport').selectOption({ label: 'Football' });
  await dlg.getByLabel('Round (optional)').selectOption({ label: "Winners' match" });
  await expect(dlg.getByLabel('House 1', { exact: true })).toHaveValue('');
  await dlg.getByLabel('Date').fill('2026-12-11');
  await dlg.getByRole('button', { name: 'Schedule match' }).click();
  await expect(page.getByText('Match scheduled').first()).toBeVisible();
  const tbd = row.filter({ hasText: "Winners' match" });
  await expect(tbd).toContainText('TBD');
  // It cannot start until both houses are chosen.
  await tbd.getByRole('button', { name: /Edit/ }).click();
  await dlg.getByLabel('Status').selectOption('ongoing');
  await dlg.getByRole('button', { name: 'Save match' }).click();
  await expect(dlg).toContainText('Choose both houses before starting or completing the match');
  await dlg.getByLabel('House 1', { exact: true }).selectOption({ label: 'Red House' });
  await dlg.getByLabel('House 2', { exact: true }).selectOption({ label: 'Blue House' });
  await dlg.getByRole('button', { name: 'Save match' }).click();
  await expect(tbd).toContainText('Live');
  await expect(tbd).not.toContainText('TBD');
  await tbd.getByRole('button', { name: /Delete/ }).click();
  await page.getByRole('button', { name: 'Delete match' }).click();
  await expect(tbd).toHaveCount(0);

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
  // After a deduction posts, the form returns to Add.
  await expect(page.getByRole('button', { name: 'Add points' })).toBeVisible();
  await expect(board.locator('li').first()).toContainText('Blue House');
  await expect(board.locator('li').nth(1)).toContainText('Red House');
  await expect(board.locator('li').nth(1)).toContainText('40');
  await expect(page.getByRole('heading', { name: /Points history/ })).toContainText('(3)');
  if (shots) await page.screenshot({ path: `${shots}/leaderboard.png`, fullPage: true });

  // Auto fixtures: 3 houses → Round 1, Qualifier, Final; results move on; the final posts indoor solo points (3 / 1).
  await page.getByRole('link', { name: 'Sports', exact: true }).click();
  await addRecord(page, 'sport', 'Kabaddi', async (f) => {
    await f.getByLabel('Sport name').fill('Kabaddi');
    await f.getByLabel('Public link').fill('kabaddi'); // event is published: the link isn't auto-filled
    await f.getByLabel('Sport type').selectOption('indoor');
    await f.getByLabel('Participation').selectOption('solo');
    await f.getByLabel('Auto fixtures').check();
  });
  // Same name + solo/team + category is refused with the reason.
  await addRecord(page, 'sport', 'Kabaddi', async (f) => {
    await f.getByLabel('Sport name').fill('kabaddi');
    await f.getByLabel('Public link').fill('kabaddi-2');
    await f.getByLabel('Participation').selectOption('solo');
  });
  await expect(page.getByRole('form', { name: 'Add a sport' }).getByRole('alert')).toContainText('Kabaddi (Solo, no category) already exists');
  await page.getByRole('link', { name: 'Matches', exact: true }).click();
  const fx = (round: string) => row.filter({ hasText: 'Kabaddi' }).filter({ hasText: round });
  await expect(row.filter({ hasText: 'Kabaddi' })).toHaveCount(3);
  const finish = async (round: string, winner: string, houses: [string?, string?] = []) => {
    await fx(round).getByRole('button', { name: /Edit/ }).click();
    if (houses[0]) await dlg.getByLabel('House 1', { exact: true }).selectOption({ label: houses[0] });
    if (houses[1]) await dlg.getByLabel('House 2', { exact: true }).selectOption({ label: houses[1] });
    await dlg.getByLabel('Status').selectOption('completed');
    await dlg.getByLabel('Winner').selectOption({ label: winner });
    await dlg.getByRole('button', { name: 'Save match' }).click();
    await expect(fx(round)).toContainText('(winner)');
  };
  await finish('Round 1', 'Red House', ['Red House', 'Blue House']);
  await expect(fx('Qualifier')).toContainText('Blue House');

  // Bracket view: the same fixtures as a diagram, editable from each card.
  await page.getByRole('navigation', { name: 'Match layout' }).getByRole('link', { name: 'Bracket' }).click();
  await expect(page).toHaveURL(/view=bracket/);
  const bracket = page.getByRole('region', { name: 'Kabaddi bracket' });
  const card = (slot: string) => bracket.getByTestId('bracket-match').filter({ has: page.getByRole('heading', { name: slot, exact: true }) });
  await expect(bracket.getByTestId('bracket-match')).toHaveCount(3);
  await expect(bracket.locator('path[data-connector][d]')).toHaveCount(3); // R1 → Qualifier (loser), R1 → Final, Qualifier → Final
  await expect(card('Round 1')).toContainText('(winner)');
  await expect(card('Qualifier')).toContainText('Blue House');
  await expect(card('Qualifier')).toContainText('Loser of Round 1');
  await expect(card('Final')).toContainText('Winner of Qualifier');
  await expect(page.getByText(/manual match(es)? (is|are) not in a bracket/)).toBeVisible();
  if (shots) await page.screenshot({ path: `${shots}/matches-bracket.png`, fullPage: true });
  await card('Qualifier').getByRole('button', { name: /Edit/ }).click();
  await dlg.getByLabel('House 2', { exact: true }).selectOption({ label: 'Violet House' });
  await dlg.getByLabel('Status').selectOption('completed');
  await dlg.getByLabel('Winner').selectOption({ label: 'Violet House' });
  await dlg.getByRole('button', { name: 'Save match' }).click();
  await expect(card('Qualifier')).toContainText('(winner)');
  await expect(card('Final')).toContainText('Violet House');
  await page.getByLabel('Highlight a house path').selectOption({ label: 'Violet House' });
  await expect(bracket.locator('[data-house-path]')).toHaveCount(2); // Qualifier and Final rows
  await page.getByRole('navigation', { name: 'Match layout' }).getByRole('link', { name: 'List' }).click();
  await expect(page).not.toHaveURL(/view=bracket/);
  await expect(fx('Final')).toContainText('Violet House');
  await finish('Final', 'Red House');
  await page.getByRole('link', { name: 'Leaderboard', exact: true }).click();
  await expect(board.locator('li').nth(1)).toContainText('Red House');
  await expect(board.locator('li').nth(1)).toContainText('43');
  await expect(page.getByText('Kabaddi final: runner-up').filter({ visible: true })).toBeVisible();

  if (shots) {
    await page.setViewportSize({ width: 390, height: 844 });
    for (const s of ['matches', 'leaderboard', 'houses', 'settings']) {
      await page.getByRole('link', { name: s[0].toUpperCase() + s.slice(1), exact: true }).click();
      await page.waitForURL(new RegExp(`/${s}$`));
      await page.screenshot({ path: `${shots}/${s}-mobile.png`, fullPage: true });
    }
    await page.getByRole('link', { name: 'Matches', exact: true }).click();
    await page.getByTestId('match-item').getByRole('button', { name: /Edit/ }).first().click();
    await page.getByRole('dialog').screenshot({ path: `${shots}/match-edit-mobile.png` });
  }
});
