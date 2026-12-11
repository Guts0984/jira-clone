import { expect, test as setup } from '@playwright/test';
import { OWNER_SESSION } from './sessions';

setup('log in as the demo owner', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Email').fill('owner@example.com');
  await page.getByLabel('Password').fill('demo password 1234');
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page).toHaveURL('/');
  await page.context().storageState({ path: OWNER_SESSION });
});
