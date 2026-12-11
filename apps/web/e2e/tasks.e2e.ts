import { expect, type Page, test } from '@playwright/test';

async function logIn(page: Page, email: string) {
  await page.goto('/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill('demo password 1234');
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page).toHaveURL('/');
}

test('AC07: filters live in the URL and survive a reload', async ({ page }) => {
  await logIn(page, 'member@example.com');
  await page
    .getByRole('link', { name: /Website redesign/ })
    .first()
    .click();
  await expect(page.getByRole('region', { name: 'To Do' })).toBeVisible();

  await page.getByRole('tab', { name: 'List' }).click();
  await page.getByLabel('Priority').click();
  await page.getByRole('option', { name: 'Urgent' }).click();
  await page.getByLabel('Search tasks').fill('billing');
  await expect(page).toHaveURL(/view=list/);
  await expect(page).toHaveURL(/q=billing/);
  await expect(page).toHaveURL(/priority=URGENT/);

  const rows = page.getByRole('listitem').filter({ hasText: 'billing' });
  await expect(rows.first()).toBeVisible();
  const summary = await page.getByText(/Page 1 of \d+ · \d+ tasks/).textContent();
  const firstTitle = await rows.first().textContent();

  await page.reload();
  await expect(page.getByLabel('Search tasks')).toHaveValue('billing');
  await expect(page.getByLabel('Priority')).toHaveText('Urgent');
  await expect(page.getByText(summary!)).toBeVisible();
  await expect(page.getByRole('listitem').first()).toHaveText(firstTitle!);
});

test('AC07: the server never serves one user the data of another', async ({ page }) => {
  await logIn(page, 'owner@example.com');
  await page
    .getByRole('link', { name: /Website redesign/ })
    .first()
    .click();
  await expect(page.getByRole('region', { name: 'To Do' })).toBeVisible();
  const projectUrl = page.url();
  const html = await (await page.request.get(projectUrl)).text();
  expect(html).toContain('Website redesign');

  await page.getByRole('button', { name: /Olivia Owner/ }).click();
  await page.getByRole('menuitem', { name: 'Log out' }).click();
  await expect(page).toHaveURL(/\/login/);

  const stranger = `stranger-${Date.now()}@example.com`;
  await page.goto('/register');
  await page.getByLabel('Name').fill('Stranger');
  await page.getByLabel('Email').fill(stranger);
  await page.getByLabel('Password').fill('demo password 1234');
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page).toHaveURL('/');

  const strangerHtml = await (await page.request.get(projectUrl)).text();
  expect(strangerHtml).not.toContain('Website redesign');
  expect(strangerHtml).not.toMatch(/Fix login page #/);
  await page.goto(projectUrl);
  await expect(page.getByText('Project not found')).toBeVisible();
});
