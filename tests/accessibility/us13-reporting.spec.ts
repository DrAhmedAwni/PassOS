import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { reportingDocument } from '../../apps/admin-web/src/features/reporting/view-model.js';
test('US13 reporting has no serious accessibility violations', async ({ page }) => {
  await page.setContent(reportingDocument('ready'));
  const results = await new AxeBuilder({ page }).analyze();
  expect(
    results.violations.filter((v) => ['serious', 'critical'].includes(v.impact ?? '')),
  ).toEqual([]);
});
