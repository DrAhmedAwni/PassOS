import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

import { approvalWorkspaceDocument } from '../../apps/user-web/src/features/approvals/view-model.js';

for (const language of ['en', 'ar'] as const) {
  test(`approval workflow has no detectable WCAG A/AA violations in ${language}`, async ({
    page,
  }) => {
    await page.setContent(approvalWorkspaceDocument(language, 'review'));
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    expect(results.violations).toEqual([]);
  });
}
