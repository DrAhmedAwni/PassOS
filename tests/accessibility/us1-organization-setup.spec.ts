import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

import { organizationSetupDocument } from '../../apps/admin-web/src/features/organization-setup/view-model.js';

for (const language of ['en', 'ar'] as const) {
  test(`organization setup has no detectable WCAG A/AA violations in ${language}`, async ({
    page,
  }) => {
    await page.setContent(organizationSetupDocument(language, 'blocked'));
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    expect(results.violations).toEqual([]);
  });
}
