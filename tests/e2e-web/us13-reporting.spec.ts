import { expect, test } from '@playwright/test';
import { reportingDocument } from '../../apps/admin-web/src/features/reporting/view-model.js';
import { auditDocument } from '../../apps/admin-web/src/features/audit/view-model.js';
test('reports distinguish Movement evidence and expose definitions/freshness/confidence', async ({
  page,
}) => {
  await page.setContent(reportingDocument('partial'));
  await expect(page.getByText('Movement evidence only')).toBeVisible();
  await expect(page.getByText(/Definition v1.0.0/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Export CSV' })).toBeVisible();
});
test('all states, Arabic RTL, masking and audit timeline are explicit', async ({ page }) => {
  for (const state of [
    'ready',
    'empty',
    'stale',
    'partial',
    'exporting',
    'export-failed',
  ] as const) {
    await page.setContent(reportingDocument(state));
    await expect(page.getByRole(state === 'export-failed' ? 'alert' : 'status')).toBeVisible();
  }
  await page.setContent(reportingDocument('ready', 'ar'));
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await page.setContent(auditDocument());
  await expect(page.getByText('Sensitive fields masked')).toBeVisible();
  await expect(page.getByRole('list', { name: 'Correlation timeline' })).toBeVisible();
});
