import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

import { invitationWizardDocument } from '../../apps/user-web/src/features/invitations/view-model.js';

for (const language of ['en', 'ar'] as const) {
  test(`invitation wizard has no detectable WCAG A/AA violations in ${language}`, async ({
    page,
  }) => {
    await page.setContent(invitationWizardDocument(language, 'blocked'));
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    expect(results.violations).toEqual([]);
  });
}
