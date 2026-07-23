import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

import { publicPassDocument } from '../../apps/user-web/src/features/public-pass/view-model.js';

for (const language of ['en', 'ar'] as const) {
  test(`public Pass has no detectable WCAG A/AA violations in ${language}`, async ({ page }) => {
    await page.setContent(publicPassDocument(language, 'active'));
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    expect(results.violations).toEqual([]);
  });
}
