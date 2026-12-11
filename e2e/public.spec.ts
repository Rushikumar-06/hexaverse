import { MongoClient, ObjectId } from 'mongodb';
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
  await expect(page.getByText('No linked fixtures for these matches.')).toHaveCount(0);
  await page.getByRole('link', { name: /Prithvi.*Vayu/ }).click();
  await expect(page).toHaveURL(`${A.eventPath}/matches/${A.matches.done._id}`);
  await expect(page.getByText('Winner')).toBeVisible();

  // The match link works opened directly, in a fresh page.
  const direct = await page.context().newPage();
  await direct.goto(`${A.eventPath}/matches/${A.matches.live._id}`);
  await expect(direct.getByRole('heading', { name: "Football · Men's · Final" })).toBeVisible();
});

test('branch directory highlights live campuses and searches by campus name', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/branches');
  const live = page.getByRole('region', { name: 'Live at these campuses' });
  await expect(live.getByRole('link', { name: /Alpha Campus/ })).toBeVisible();
  await expect(live.getByRole('link', { name: /Beta Campus/ })).toBeVisible();

  const search = page.getByRole('searchbox', { name: 'Campus name' });
  await search.fill('ALPHA');
  await search.press('Enter');
  await expect(page).toHaveURL(/q=ALPHA/);
  await expect(page.getByText('1 campus found')).toBeVisible();
  await expect(live.getByRole('link', { name: /Beta Campus/ })).toHaveCount(0);

  await search.fill('unknown campus');
  await search.press('Enter');
  await expect(page.getByText('No campuses found')).toBeVisible();
  await page.getByRole('link', { name: 'Show all campuses' }).click();
  await expect(live.getByRole('link', { name: /Beta Campus/ })).toBeVisible();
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

test('standings chart includes each house and its points', async ({ page }) => {
  const client = await MongoClient.connect(E2E_DB);
  const houses = client.db().collection('houses');
  const logoId = new ObjectId();
  try {
    await houses.updateOne({ _id: A.houses.agni }, { $set: { logoMediaId: logoId } });
    await purgePublicCache(A.branchId, A.name);
    await page.route(`**/api/public/media/${logoId}?*`, (route) => route.fulfill({ path: 'public/brand/fest-athletes.webp' }));
    await page.goto(`${A.eventPath}/leaderboard`);
    const chart = page.getByRole('figure', { name: 'Points by house' });
    await expect(chart).toBeVisible();
    const columns = chart.getByRole('listitem');
    await expect(columns).toHaveCount(6);
    const agni = columns.filter({ hasText: 'Agni' });
    await expect(agni).toContainText('340 points');
    await expect(columns.filter({ hasText: 'Neel' })).toContainText('0 points');
    const chartLogo = agni.locator('img');
    await expect(chartLogo).toHaveCSS('object-fit', 'cover'); // logos are full-bleed since 15e93c9
    await expect(chartLogo).toHaveCSS('width', '32px');
    await expect(chartLogo).toHaveCSS('height', '32px');

    await page.getByRole('link', { name: 'Agni' }).click();
    const profileLogo = page.locator(`img[src*="${logoId}"]`).first();
    await expect(profileLogo).toHaveCSS('width', '128px'); // enlarged in 15e93c9
    await expect(profileLogo).toHaveCSS('height', '128px');
  } finally {
    await houses.updateOne({ _id: A.houses.agni }, { $set: { logoMediaId: null } });
    await client.close();
    await purgePublicCache(A.branchId, A.name);
  }
});

test('filters live in the URL and survive reload and sharing', async ({ page }) => {
  await page.goto(`${A.eventPath}/matches`);
  const volleyball = page.getByRole('navigation', { name: 'Sports' }).getByRole('link', { name: 'Volleyball', exact: true });
  await expect(volleyball).toBeVisible();
  await expect(volleyball.locator('svg')).toHaveCount(0);
  await volleyball.click();
  await expect(page).toHaveURL(/sport=[0-9a-f]{24}/);
  await page.getByText('Filter matches').click();
  await page.getByRole('combobox', { name: 'Status', exact: true }).selectOption({ label: 'Done' });
  await page.getByRole('button', { name: 'Show matches' }).click();
  await expect(page).toHaveURL(/sport=[0-9a-f]{24}/);
  await expect(page).toHaveURL(/status=completed/);
  await expect(page.getByText('1 match', { exact: true })).toBeVisible();

  const shared = page.url();
  const other = await page.context().newPage();
  await other.goto(shared);
  await expect(other.getByText('1 match', { exact: true })).toBeVisible();
  await expect(other.getByRole('combobox', { name: 'Status', exact: true })).toHaveValue('completed');
  await other.getByRole('link', { name: 'Remove status filter: Done' }).click();
  await expect(other).toHaveURL(/sport=[0-9a-f]{24}/);
  await expect(other).not.toHaveURL(/status=/);
  await expect(other.getByText('3 matches', { exact: true })).toBeVisible();
  await expect(other.getByRole('link', { name: 'Remove sport filter: Volleyball' })).toBeVisible();
  await other.getByRole('link', { name: 'Clear filters' }).click();
  await expect(other.getByText('6 matches')).toBeVisible();

  await other.goto(`${A.eventPath}/matches?view=list&category=womens&status=completed`);
  await expect(other.getByText('No matches match these filters')).toBeVisible();
  await other.getByRole('link', { name: 'Clear filters' }).click();
  await expect(other).toHaveURL(/\/matches\?view=list$/);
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

test('match layout defaults by viewport and shows the winner’s path to the final', async ({ page }) => {
  const client = await MongoClient.connect(E2E_DB);
  const matches = client.db().collection('matches');
  const opening = new ObjectId();
  const qualifier = new ObjectId();
  const final = new ObjectId();
  try {
    await matches.insertMany([
      { ...A.matches.live, _id: opening, slot: 'R1', round: 'round-1', status: 'completed', winnerHouseId: A.houses.agni },
      { ...A.matches.live, _id: qualifier, slot: 'Q', round: 'qualifier', status: 'upcoming', house1Id: A.houses.vayu, house2Id: A.houses.jal, src1: { matchId: opening, take: 'loser' } },
      { ...A.matches.live, _id: final, slot: 'F', status: 'upcoming', house2Id: null, src1: { matchId: opening, take: 'winner' }, src2: { matchId: qualifier, take: 'winner' } },
    ]);
    await purgePublicCache(A.branchId, A.name);
    const defaultUrl = `${A.eventPath}/matches?category=mens`;
    await page.goto(defaultUrl);
    const layout = page.getByRole('navigation', { name: 'Match layout' });
    const diagram = page.getByRole('region', { name: "Football · Men's bracket" });
    const arrow = diagram.locator('path[marker-end]').first();
    const finalMatch = diagram.getByRole('link', { name: /Final/ });
    await expect(layout.getByRole('link', { name: 'Bracket' })).toHaveAttribute('aria-current', 'page');
    await expect(finalMatch).toContainText('Winner of Round 1');
    await expect(finalMatch).toContainText('Winner of Qualifier');
    await expect(finalMatch).toContainText('Agni');
    await expect(diagram.getByRole('link', { name: /Qualifier.*Loser of Round 1/ })).toContainText('Vayu');
    await expect(diagram.locator('path[marker-end]')).toHaveCount(3);
    await expect(diagram.locator('path[stroke-dasharray]')).toHaveCount(1);
    await expect(arrow).toHaveAttribute('d', /^M.+L/);
    const desktopPath = await arrow.getAttribute('d');
    for (const round of ['Round 1', 'Qualifier', 'Final']) {
      await expect(diagram.getByRole('heading', { name: round, level: 4 })).toBeVisible();
    }
    const housePath = page.getByLabel('Highlight a house path');
    await housePath.selectOption({ label: 'Agni' });
    await expect(diagram.locator('[data-house-path]')).toHaveCount(2);
    await expect(finalMatch.locator('[data-house-path]')).toContainText('Agni');
    await expect(diagram.locator('path[stroke-width="4"]')).toHaveCount(1);
    if (shots) await diagram.screenshot({ path: `${shots}/bracket-desktop.png`, animations: 'disabled' });
    await housePath.selectOption({ label: 'All houses' });
    await expect(diagram.locator('[data-house-path]')).toHaveCount(0);

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(defaultUrl);
    await expect(layout.getByRole('link', { name: 'List' })).toHaveAttribute('aria-current', 'page');
    await expect(diagram).toBeHidden();
    await layout.getByRole('link', { name: 'Bracket' }).click();
    await expect(page).toHaveURL(/view=bracket/);
    await expect(page).toHaveURL(/category=mens/);
    await expect(arrow).toHaveAttribute('d', /^M.+L/);
    await expect(arrow).not.toHaveAttribute('d', desktopPath!);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
    await page.getByRole('link', { name: 'Jump to Final' }).click();
    await expect(page).toHaveURL(/#bracket-final-/);
    await expect(finalMatch).toBeInViewport();
    if (shots) await diagram.screenshot({ path: `${shots}/bracket-phone.png`, animations: 'disabled' });
    await layout.getByRole('link', { name: 'List' }).click();
    await expect(page).toHaveURL(/view=list/);
    await expect(diagram).toBeHidden();
  } finally {
    await matches.deleteMany({ _id: { $in: [opening, qualifier, final] } });
    await client.close();
    await purgePublicCache(A.branchId, A.name);
  }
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
