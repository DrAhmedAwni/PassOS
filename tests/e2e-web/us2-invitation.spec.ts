import { expect, test } from '@playwright/test';

import {
  invitationWizardDocument,
  invitationWizardStates,
} from '../../apps/user-web/src/features/invitations/view-model.js';

for (const language of ['en', 'ar'] as const) {
  test(`host invitation wizard supports ${language}`, async ({ page }) => {
    await page.setContent(invitationWizardDocument(language, 'review'));
    await expect(page.locator('html')).toHaveAttribute('dir', language === 'ar' ? 'rtl' : 'ltr');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByRole('navigation')).toContainText(
      language === 'ar' ? 'المراجعة' : 'Review',
    );
    await expect(page.locator('[data-private]')).not.toContainText('visitor@example.test');
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button')).toBeFocused();
  });
}

test('every invitation recovery state has one safe next action', async ({ page }) => {
  for (const state of invitationWizardStates) {
    await page.setContent(invitationWizardDocument('en', state));
    await expect(page.locator('[data-state]')).toHaveAttribute('data-state', state);
    await expect(page.getByRole('button')).toHaveCount(1);
  }
});
