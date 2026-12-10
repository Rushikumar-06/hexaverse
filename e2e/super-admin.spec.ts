import { expect, test, type Page } from '@playwright/test';
import { SUPER } from './global-setup';

const shots = process.env.SHOTS; // set SHOTS=<dir> to capture review screenshots

async function login(page: Page, email: string, password: string) {
  await page.goto('/admin/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
}

test('super admin creates a branch and an admin; admin is locked to that branch', async ({ page }) => {
  // Unauthenticated → login
  await page.goto('/super-admin/dashboard');
  await expect(page).toHaveURL(/\/admin\/login$/);

  await login(page, SUPER.email, SUPER.password);
  await expect(page).toHaveURL(/\/super-admin\/dashboard$/);
  await expect(page.getByRole('heading', { name: 'Overview' })).toBeVisible();
  // Browser surfaces themed from the tokens (--accent, --muted)
  const surf = await page.evaluate(() => {
    const s = getComputedStyle(document.body), probe = document.createElement('i');
    document.body.append(probe);
    const tok = (v: string) => { probe.style.color = `var(${v})`; return getComputedStyle(probe).color; };
    const out = [s.caretColor, s.accentColor, s.scrollbarColor, tok('--accent'), tok('--muted')];
    probe.remove(); return out;
  });
  expect(surf.slice(0, 3)).toEqual([surf[3], surf[3], `${surf[4]} rgba(0, 0, 0, 0)`]);
  if (shots) await page.screenshot({ path: `${shots}/dashboard-empty.png`, fullPage: true });

  // Create branch (slug suggested from name)
  await page.getByRole('link', { name: 'Create the first branch' }).click();
  await page.getByLabel('Branch name').fill('Hyderabad Campus');
  await expect(page.getByLabel('Public link')).toHaveValue('hyderabad-campus');
  await page.getByRole('button', { name: 'Create branch' }).click();
  await expect(page.getByRole('heading', { name: 'Hyderabad Campus' })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'You are editing' })).toContainText('Hyderabad Campus');

  // Duplicate slug shows inline error
  await page.goto('/super-admin/branches/new');
  await page.getByLabel('Branch name').fill('Hyderabad Campus');
  await page.getByRole('button', { name: 'Create branch' }).click();
  await expect(page.getByText('That slug is already used by another branch')).toBeVisible();

  // Second branch so "Move" is available
  await page.getByLabel('Branch name').fill('Bengaluru');
  await page.getByRole('button', { name: 'Create branch' }).click();
  await expect(page.getByRole('heading', { name: 'Bengaluru' })).toBeVisible();

  // Create an admin for Hyderabad
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/super-admin/admins');
  await page.getByLabel('Full name').fill('Asha Rao');
  await page.getByLabel('Email (used to sign in)').fill('asha@e2e.test');
  const branchPicker = page.getByRole('combobox', { name: 'Branch', exact: true });
  await branchPicker.click();
  const listbox = page.getByRole('listbox');
  await expect(listbox).toBeInViewport();
  const triggerBounds = (await branchPicker.boundingBox())!;
  const listBounds = (await listbox.boundingBox())!;
  expect(listBounds.x).toBeGreaterThanOrEqual(triggerBounds.x);
  expect(listBounds.x + listBounds.width).toBeLessThanOrEqual(triggerBounds.x + triggerBounds.width);
  await page.getByRole('option', { name: 'Hyderabad Campus' }).click();
  await page.getByLabel('Password').fill('asha-initial-pass');
  await page.getByRole('button', { name: 'Create admin' }).click();
  const row = page.getByTestId('admin-row').filter({ hasText: 'Asha Rao' });
  await expect(row).toContainText('Hyderabad Campus');
  await expect(row).toContainText('Active');

  // Second admin in the same branch
  await page.getByLabel('Full name').fill('Vikram Das');
  await page.getByLabel('Email (used to sign in)').fill('vikram@e2e.test');
  await expect(branchPicker).toHaveText('Choose a branch');
  await branchPicker.press('Enter');
  await page.keyboard.press('End');
  await page.keyboard.press('Enter');
  await expect(branchPicker).toHaveText('Hyderabad Campus');
  await page.getByLabel('Password').fill('vikram-initial-pass');
  await page.getByRole('button', { name: 'Create admin' }).click();
  const secondAdmin = page.getByTestId('admin-row').filter({ hasText: 'Vikram Das' });
  await expect(secondAdmin).toContainText('Hyderabad Campus');
  await secondAdmin.getByRole('button', { name: 'Move', exact: true }).click();
  await page.getByRole('combobox', { name: 'New branch' }).click();
  await page.getByRole('option', { name: 'Bengaluru' }).click();
  await page.getByRole('button', { name: 'Move admin', exact: true }).click();
  await expect(secondAdmin).toContainText('Bengaluru');
  await page.setViewportSize({ width: 1280, height: 800 });
  if (shots) await page.screenshot({ path: `${shots}/admins.png`, fullPage: true });

  // Set password via dialog
  await row.getByRole('button', { name: 'Set password' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('signed out everywhere');
  if (shots) { await dialog.getByLabel(/New password/).fill('abc'); await page.waitForTimeout(400); await page.screenshot({ path: `${shots}/set-password-dialog.png`, caret: 'initial' }); }
  await dialog.getByLabel(/New password/).fill('asha-second-pass-1');
  await dialog.getByRole('button', { name: 'Set password' }).click();
  await expect(dialog).toBeHidden();

  if (shots) {
    await page.goto('/super-admin/dashboard');
    await page.screenshot({ path: `${shots}/dashboard.png`, fullPage: true });
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.getByRole('link', { name: 'Password' })).toBeVisible(); // icon-only link keeps its accessible name
    await page.screenshot({ path: `${shots}/dashboard-mobile.png`, fullPage: true });
    await page.goto('/super-admin/admins');
    await page.screenshot({ path: `${shots}/admins-mobile.png`, fullPage: true });
    await page.setViewportSize({ width: 1280, height: 800 });
  }

  // Log out, log in as the branch admin with the password the super admin set
  await page.getByRole('button', { name: 'Log out' }).click();
  await expect(page).toHaveURL(/\/admin\/login$/);
  await login(page, 'asha@e2e.test', 'asha-initial-pass');
  await expect(page.getByText('Invalid email or password.')).toBeVisible();
  await login(page, 'asha@e2e.test', 'asha-second-pass-1');
  await expect(page).toHaveURL(/\/admin\/dashboard$/);
  await expect(page.getByRole('heading', { name: 'Hyderabad Campus' })).toBeVisible();
  if (shots) await page.screenshot({ path: `${shots}/branch-dashboard.png`, fullPage: true });

  // Locked to one branch: super admin pages and APIs are refused
  await page.goto('/super-admin/dashboard');
  await expect(page).toHaveURL(/\/admin\/dashboard$/);
  const res = await page.request.get('/api/admin/branches');
  expect(res.status()).toBe(403);
});
