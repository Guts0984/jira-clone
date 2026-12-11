import { expect, type Page, test } from '@playwright/test';
import { MEMBER_SESSION } from './sessions';

async function logIn(page: Page, email: string) {
  await page.goto('/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill('demo password 1234');
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page).toHaveURL('/');
}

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

async function openNewTask(page: Page, title: string) {
  await page.goto('/');
  await page
    .getByRole('link', { name: /Website redesign/ })
    .first()
    .click();
  await page.getByRole('button', { name: 'New task' }).click();
  await page.getByLabel('Title').fill(title);
  await page.getByRole('button', { name: 'Create task' }).click();
  await expect(page.getByText(`Task “${title}” created.`)).toBeVisible();
  await page.getByRole('link', { name: title }).click();
  await expect(page).toHaveURL(/\/tasks\//);
  await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible();
}

test.describe('as the demo member', () => {
  test.use({ storageState: MEMBER_SESSION });

  test('AC07: filters live in the URL and survive a reload', async ({ page }) => {
    await page.goto('/');
    await page
      .getByRole('link', { name: /Website redesign/ })
      .first()
      .click();
    await expect(page.getByRole('region', { name: 'To Do' })).toBeVisible();

    await page.getByRole('tab', { name: 'List' }).click();
    await page.getByLabel('Priority').click();
    await page.getByRole('option', { name: 'Urgent' }).click();
    const searched = page.waitForResponse(
      (response) => response.url().includes('q=billing') && response.ok(),
    );
    await page.getByLabel('Search tasks').fill('billing');
    const { total } = (await (await searched).json()) as { total: number };
    const summary = `Page 1 of ${Math.ceil(total / 20)} · ${total} tasks`;
    await expect(page).toHaveURL(/view=list/);
    await expect(page).toHaveURL(/q=billing/);
    await expect(page).toHaveURL(/priority=URGENT/);

    const rows = page.getByRole('listitem').filter({ hasText: 'billing' });
    await expect(rows.first()).toBeVisible();
    await expect(page.getByText(summary)).toBeVisible();
    const firstTitle = await rows.first().textContent();

    await page.reload();
    await expect(page.getByLabel('Search tasks')).toHaveValue('billing');
    await expect(page.getByLabel('Priority')).toHaveText('Urgent');
    await expect(page.getByText(summary)).toBeVisible();
    await expect(page.getByRole('listitem').first()).toHaveText(firstTitle!);
  });

  test('AC08: the status rolls back on an API error, and a 409 shows fresh data', async ({
    page,
  }) => {
    const title = `AC08 ${Date.now()}`;
    await openNewTask(page, title);
    const status = page.getByLabel('Status');

    await page.route('**/api/v1/projects/*/tasks/*/status', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 800));
      await route.fulfill({ status: 500, json: { code: 'INTERNAL_ERROR', message: 'Forced' } });
    });
    await status.click();
    await page.getByRole('option', { name: 'In Progress' }).click();
    await expect(status).toHaveText('In Progress');
    await expect(page.getByText('Could not change the status. Please try again.')).toBeVisible();
    await expect(status).toHaveText('To Do');
    await page.unroute('**/api/v1/projects/*/tasks/*/status');

    const [, projectId, taskId] = /projects\/([^/]+)\/tasks\/([^/?]+)/.exec(page.url())!;
    const csrf = (await page.context().cookies()).find((c) => c.name === 'csrf_token')!.value;
    const edited = await page.request.patch(`/api/v1/projects/${projectId}/tasks/${taskId}`, {
      headers: { 'X-CSRF-Token': csrf, Origin: new URL(page.url()).origin },
      data: { version: 1, title: `${title} (edited)` },
    });
    expect(edited.status(), await edited.text()).toBe(200);

    await status.click();
    await page.getByRole('option', { name: 'In Progress' }).click();
    await expect(
      page.getByText('Task was changed by someone else. Showing the latest version.'),
    ).toBeVisible();
    await expect(page.getByRole('heading', { level: 1, name: `${title} (edited)` })).toBeVisible();
    await expect(status).toHaveText('To Do');
  });
});
