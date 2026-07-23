import { expect, test } from '@playwright/test';
import { exceptionAdminDocument } from '../../apps/admin-web/src/features/exceptions/view-model.js';
test('review/override/incident states show authority and one explicit action', async ({ page }) => {
  for (const state of ['queue', 'review', 'override', 'incident'] as const) {
    await page.setContent(exceptionAdminDocument(state));
    await expect(page.getByRole('heading', { name: 'Access exceptions' })).toBeVisible();
    await expect(page.getByRole('button')).toHaveCount(1);
  }
});
