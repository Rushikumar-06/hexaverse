import { MongoClient } from 'mongodb';
import { expect, test } from '@playwright/test';
import { E2E_DB } from '../playwright.config';
import { purgePublicCache, seedPublic, unseed, type PublicSeed } from './seed';

const shots = process.env.SHOTS; // set SHOTS=<dir> to capture review screenshots
let A: PublicSeed;
let B: PublicSeed;

test.beforeAll(async () => {
  const c = await MongoClient.connect(E2E_DB);
  A = await seedPublic(c.db(), 'pub-a', 'Alpha Campus');
  B = await seedPublic(c.db(), 'pub-b', 'Beta Campus');
  await c.close();
  await purgePublicCache(A.branchId, 'Alpha Campus');
});

test.afterAll(async () => {
  const c = await MongoClient.connect(E2E_DB);
  await unseed(c.db(), A.branchId);
  await unseed(c.db(), B.branchId);
  await c.close();
});

test('anonymous visitor browses home → branch → event → matches → match', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: /Alpha Campus/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Alpha Campus' })).toBeVisible();

  // Draft event is absent; the completed event is listed under Past events.
  await expect(page.getByText('Secret Draft Cup')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Past events' })).toBeVisible();
  await expect(page.getByRole('link', { name: /Monsoon Games 2026/ })).toBeVisible();

  await page.getByRole('link', { name: /Sports Week 2026/ }).click();
  await expect(page).toHaveURL(A.eventPath);
  // Today view opens on the live matches and the top three houses.
  await expect(page.getByRole('link', { name: /Now 2/ })).toHaveAttribute('aria-current', 'true');
  await expect(page.getByRole('link', { name: /Agni.*Vayu/ })).toContainText('Live');
  await expect(page.getByRole('table', { name: /House standings/ }).getByRole('row')).toHaveCount(4); // header + top 3
  if (shots) await page.screenshot({ path: `${shots}/public-today.png`, fullPage: true });

  await page.getByRole('navigation', { name: 'Event sections' }).getByRole('link', { name: 'Matches' }).first().click();
  await expect(page).toHaveURL(`${A.eventPath}/matches`);
  await expect(page.getByText('6 matches')).toBeVisible();
  await page.getByRole('link', { name: /Prithvi.*Vayu/ }).click();
  await expect(page).toHaveURL(`${A.eventPath}/matches/${A.matches.done._id}`);
  await expect(page.getByText('Winner')).toBeVisible();

  // The match link works opened directly, in a fresh page.
  const direct = await page.context().newPage();
  await direct.goto(`${A.eventPath}/matches/${A.matches.live._id}`);
  await expect(direct.getByRole('heading', { name: "Football · Men's · Final" })).toBeVisible();
});

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });
  test('home renders a still crest under reduced motion', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto('/');
    await expect(page.getByRole('img', { name: /Hexavers crest/ })).toBeVisible();
    await page.waitForTimeout(500);
    await expect(page.locator('canvas')).toHaveCount(0);
    expect(errors).toEqual([]);
  });
});

test('filters live in the URL and survive reload and sharing', async ({ page }) => {
  await page.goto(`${A.eventPath}/matches`);
  await page.getByRole('navigation', { name: 'Sports' }).getByRole('link', { name: 'Volleyball', exact: true }).click();
  await expect(page).toHaveURL(/sport=[0-9a-f]{24}/);
  await page.getByText('Filter matches').click();
  await page.getByLabel('Status').selectOption({ label: 'Done' });
  await page.getByRole('button', { name: 'Show matches' }).click();
  await expect(page).toHaveURL(/sport=[0-9a-f]{24}/);
  await expect(page).toHaveURL(/status=completed/);
  await expect(page.getByText('1 match', { exact: true })).toBeVisible();

  const shared = page.url();
  const other = await page.context().newPage();
  await other.goto(shared);
  await expect(other.getByText('1 match', { exact: true })).toBeVisible();
  await expect(other.getByLabel('Status')).toHaveValue('completed'); // form shows the active filters
  await other.getByRole('link', { name: 'Clear filters' }).click();
  await expect(other.getByText('6 matches')).toBeVisible();
});

test('draft, removed, mismatched and invalid URLs are 404 and leak nothing', async ({ page }) => {
  for (const url of [
    `${A.eventPath}/announcements`,
    `${A.eventPath}/guidelines`,
    `/branches/pub-a/${A.draft.slug}`,
    `/branches/pub-a/${A.draft.slug}/matches`,
    `/branches/nope/${A.live.slug}/houses/agni`,
    `${A.eventPath}/matches/${B.matches.live._id}`, // match of branch B under A's event
    `${A.eventPath}/matches/${A.otherEventMatch._id}`, // match of A's draft event
    `${A.eventPath}/matches/not-an-id`,
    `${A.eventPath}/houses/hidden`, // house of the draft event
    `${A.eventPath}/sports/hidden-sport`, // sport of the draft event
    '/branches/nope',
  ]) {
    const res = await page.goto(url);
    expect(res?.status(), url).toBe(404);
    await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
    await expect(page.getByText('Secret Draft Cup')).toHaveCount(0);
  }
  // B's event slug equals A's, but the branch decides which event loads.
  const cross = await page.goto(`/branches/pub-b/${A.live.slug}/matches/${A.matches.live._id}`);
  expect(cross?.status()).toBe(404);
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
  // Public 404s keep the site header.
  await expect(page.getByRole('link', { name: /Hexavers/ }).first()).toBeVisible();
});

test('completed event stays public', async ({ page }) => {
  const res = await page.goto(`/branches/pub-a/${A.past.slug}`);
  expect(res?.status()).toBe(200);
  await expect(page.getByText('Completed', { exact: true })).toBeVisible();
});

test('phone: bottom tabs', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  await page.goto(A.eventPath);
  const tabs = page.getByRole('navigation', { name: 'Event sections' }).last();
  await expect(tabs).toBeVisible();
  await tabs.getByRole('link', { name: 'Standings' }).click();
  await expect(page).toHaveURL(`${A.eventPath}/leaderboard`);
  await expect(page.getByRole('table', { name: /House standings/ }).getByRole('row')).toHaveCount(7); // header + 6 houses
  if (shots) await page.screenshot({ path: `${shots}/public-standings-mobile.png`, fullPage: true });
  await ctx.close();
});

test('tapping a card shows it is loading on a slow connection', async ({ page }) => {
  await page.goto(A.eventPath);
  const target = `${A.eventPath}/matches/${A.matches.live._id}`;
  // Hold the client-side fetch of the match page so the pending state is observable.
  await page.route((u) => u.pathname === target, async (route) => {
    await new Promise((r) => setTimeout(r, 2000));
    await route.continue();
  });
  const card = page.locator(`a[href="${target}"]`);
  await card.click();
  await expect(card.locator('[data-pending]')).toBeVisible();
  await expect(page).toHaveURL(target);
});

test('gate screenshots', async ({ browser }) => {
  test.skip(!shots, 'set SHOTS=<dir>');
  for (const [w, h, tag] of [[1280, 900, 'desktop'], [390, 844, 'phone']] as const) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: tag === 'phone', hasTouch: tag === 'phone' });
    const page = await ctx.newPage();
    const all = [
      ['/', 'home'], [A.eventPath, 'event'], [`${A.eventPath}/leaderboard`, 'leaderboard'],
      ['/branches', 'branches'], ['/branches/pub-a', 'branch'],
      [`${A.eventPath}/matches`, 'matches'], [`${A.eventPath}/matches/${A.matches.live._id}`, 'match'],
      [`${A.eventPath}/sports`, 'sports'], [`${A.eventPath}/sports/football`, 'sport'],
      [`${A.eventPath}/houses`, 'houses'], [`${A.eventPath}/houses/suvarna`, 'house'], ['/nope/nothing', '404'],
    ];
    // PAGES=branches,branch limits the capture to those names.
    const only = process.env.PAGES?.split(',');
    for (const [path, name] of all.filter(([, n]) => !only || only.includes(n))) {
      await page.goto(path);
      // Scroll through once so below-the-fold entrances run, then settle at the top.
      await page.waitForTimeout(800);
      for (let y = 0; y < 3000; y += 250) { await page.mouse.wheel(0, 250); await page.waitForTimeout(100); }
      await page.waitForTimeout(1500);
      await page.evaluate(() => scrollTo(0, 0));
      await page.waitForTimeout(500);
      await page.screenshot({ path: `${shots}/${name}-${tag}.png`, fullPage: true });
    }
    await ctx.close();
  }
});
