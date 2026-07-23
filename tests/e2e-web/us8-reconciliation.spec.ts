import { expect, test } from '@playwright/test';

import { reconciliationDocument } from '../../apps/admin-web/src/features/reconciliation/view-model.js';

test('reconciliation queue is accessible and exposes evidence, preview, and escalation', async ({
  page,
}) => {
  await page.setContent(reconciliationDocument('queue'));
  await expect(page.getByRole('heading', { name: 'Reconciliation queue' })).toBeVisible();
  await expect(page.getByText('Freshness')).toBeVisible();
  await page.getByRole('button', { name: 'Review case' }).click();
  await page.setContent(reconciliationDocument('review'));
  await expect(page.getByRole('heading', { name: 'Immutable evidence timeline' })).toBeVisible();
  await expect(page.getByText('Impact preview')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Append correction' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Escalate case' })).toBeVisible();
});

test('empty, stale, conflict, and Arabic RTL states keep a safe next action', async ({ page }) => {
  await page.setContent(reconciliationDocument('empty'));
  await expect(page.getByRole('status')).toContainText('No open cases');
  for (const state of ['stale', 'conflict'] as const) {
    await page.setContent(reconciliationDocument(state));
    await expect(page.getByRole('alert')).toBeVisible();
    await expect(page.getByRole('button')).toHaveCount(1);
  }
  await page.setContent(reconciliationDocument('review', 'ar'));
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await page.keyboard.press('Tab');
  await expect(page.getByLabel('Reason')).toBeFocused();
});
