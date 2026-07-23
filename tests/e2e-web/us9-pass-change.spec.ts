import { expect, test } from '@playwright/test';

import {
  passManagementDocument,
  type PassManagementState,
} from '../../apps/user-web/src/features/pass-management/view-model.js';

test('preview and destructive confirmation require a reason and explicit action', async ({
  page,
}) => {
  await page.setContent(passManagementDocument('preview'));
  await expect(page.getByText(/old QR will stop/)).toBeVisible();
  await expect(page.getByLabel('Reason')).toHaveAttribute('required', '');
  await page.setContent(passManagementDocument('confirm-revoke'));
  await expect(page.getByText(/cannot be undone/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Confirm revoke pass' })).toBeVisible();
});

test('reapproval, delivery failure, success, and conflict have one recovery action', async ({
  page,
}) => {
  for (const state of [
    'reapproval',
    'delivery-failed',
    'success',
    'conflict',
  ] satisfies PassManagementState[]) {
    await page.setContent(passManagementDocument(state));
    await expect(page.getByRole('button')).toHaveCount(1);
  }
});

test('Arabic layout is RTL and keyboard accessible', async ({ page }) => {
  await page.setContent(passManagementDocument('confirm-revoke', 'ar'));
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await page.keyboard.press('Tab');
  await expect(page.getByLabel('Reason')).toBeFocused();
});
