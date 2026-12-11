import { expect, test } from '@playwright/test';

test('an Owner creates, renames and archives a project', async ({ page }) => {
  await page.goto('/register');
  await page.getByLabel('Name').fill('Pat Owner');
  await page.getByLabel('Email').fill(`e2e-projects-${Date.now()}@example.com`);
  await page.getByLabel('Password').fill('correct horse battery staple');
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByText('No projects here yet')).toBeVisible();

  await page.getByRole('button', { name: 'New project' }).first().click();
  await page.getByLabel('Name').fill('Launch');
  await page.getByRole('button', { name: 'Create project' }).click();
  await expect(page.getByRole('heading', { name: 'Launch', level: 1 })).toBeVisible();

  await page.getByRole('button', { name: 'Edit' }).click();
  await page.getByLabel('Name').fill('Public launch');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByRole('heading', { name: 'Public launch', level: 1 })).toBeVisible();

  await page.getByRole('button', { name: 'Archive' }).click();
  await page.getByRole('button', { name: 'Archive project' }).click();
  await expect(page.getByText('This project is archived')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Edit' })).toHaveCount(0);

  await page.reload();
  await expect(page.getByText('This project is archived')).toBeVisible();
});
