import { expect, test } from '@playwright/test';
import { OWNER_SESSION } from './sessions';

const CSV = [
  'title,description,priority',
  `Imported A ${Date.now()},first,HIGH`,
  ',no title,LOW',
  `Imported B ${Date.now()},second,`,
  'Bad priority,,SOON',
  `Imported C ${Date.now()},"with, comma",URGENT`,
].join('\n');

test.use({ storageState: OWNER_SESSION });

test('F10: a CSV import shows exact counters, the report, and stops polling', async ({ page }) => {
  await page.goto('/');
  await page
    .getByRole('link', { name: /Website redesign/ })
    .first()
    .click();
  await page.getByRole('link', { name: 'Import' }).click();
  await expect(page.getByRole('heading', { name: 'Import', level: 1 })).toBeVisible();

  await page.getByLabel('CSV file').setInputFiles({
    name: 'tasks.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from(CSV),
  });
  await page.getByRole('button', { name: 'Start import' }).click();

  await expect(page.getByText('Completed with errors')).toBeVisible({ timeout: 20_000 });
  await expect(page.getByTestId('import-total')).toHaveText('5');
  await expect(page.getByTestId('import-processed')).toHaveText('5');
  await expect(page.getByTestId('import-succeeded')).toHaveText('3');
  await expect(page.getByTestId('import-failed')).toHaveText('2');
  const report = page.getByRole('region', { name: /Rows that were skipped/ });
  await expect(report.getByRole('row')).toHaveCount(3);
  await expect(report.getByRole('cell', { name: '2', exact: true })).toBeVisible();
  await expect(report.getByRole('cell', { name: '4', exact: true })).toBeVisible();

  let polls = 0;
  page.on('request', (request) => {
    if (request.url().includes('/imports/')) {
      polls += 1;
    }
  });
  await page.waitForTimeout(4_000);
  expect(polls).toBe(0);

  await page.reload();
  await expect(page.getByText('Completed with errors')).toBeVisible();
});
