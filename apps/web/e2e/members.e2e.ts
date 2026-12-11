import { expect, test } from '@playwright/test';

// Needs the demo seed (admin@example.com is an Admin of "Website redesign").
test('an Admin cannot grant the Admin role', async ({ page, context, baseURL }) => {
  await page.goto('/login');
  await page.getByLabel('Email').fill('admin@example.com');
  await page.getByLabel('Password').fill('demo password 1234');
  await page.getByRole('button', { name: 'Log in' }).click();

  await page
    .getByRole('link', { name: /Website redesign/ })
    .first()
    .click();
  await page.getByRole('link', { name: 'Members' }).click();
  await expect(page.getByRole('heading', { name: 'Members', level: 1 })).toBeVisible();

  await page.getByRole('button', { name: 'Add member' }).click();
  await page.getByRole('dialog').getByLabel('Role', { exact: true }).click();
  await expect(page.getByRole('option', { name: 'Member' })).toBeVisible();
  await expect(page.getByRole('option', { name: 'Admin' })).toHaveCount(0);
  await page.keyboard.press('Escape');

  const projectId = page.url().split('/projects/')[1]!.split('/')[0]!;
  const csrf = (await context.cookies()).find((cookie) => cookie.name === 'csrf_token')!.value;
  const response = await page.request.post(`/api/v1/projects/${projectId}/members`, {
    headers: { Origin: new URL(baseURL!).origin, 'X-CSRF-Token': csrf },
    data: { email: 'viewer@example.com', role: 'ADMIN' },
  });
  expect(response.status()).toBe(403);
});
