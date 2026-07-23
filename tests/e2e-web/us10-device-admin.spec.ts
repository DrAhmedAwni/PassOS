import { expect, test } from '@playwright/test';

import { scannerDeviceAdminDocument } from '../../apps/admin-web/src/features/scanner-devices/view-model.js';

test('device inventory exposes health and last-seen state', async ({ page }) => {
  await page.setContent(scannerDeviceAdminDocument('inventory'));
  await expect(page.getByRole('heading', { name: 'Scanner devices' })).toBeVisible();
  await expect(page.getByRole('status')).toContainText('Health and last seen');
});

test('approval shows proof/assignment and revocation preserves queue', async ({ page }) => {
  await page.setContent(scannerDeviceAdminDocument('approval'));
  await expect(page.getByText('Enrollment proof and assignment')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Approve and assign' })).toBeVisible();
  await page.setContent(scannerDeviceAdminDocument('revoked'));
  await expect(page.getByRole('status')).toContainText('local queue preserved');
});
