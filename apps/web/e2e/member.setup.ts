import { expect, test as setup } from '@playwright/test';
import { MEMBER_SESSION } from './sessions';

setup('log in as the demo member', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Email').fill('member@example.com');
  await page.getByLabel('Password').fill('demo password 1234');
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page).toHaveURL('/');
  await page.context().storageState({ path: MEMBER_SESSION });
});
