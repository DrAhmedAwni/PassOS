import { expect, test } from '@playwright/test';

import {
  organizationSetupDocument,
  organizationSetupStates,
} from '../../apps/admin-web/src/features/organization-setup/view-model.js';

for (const language of ['en', 'ar'] as const) {
  test(`guided organization setup supports ${language}`, async ({ page }) => {
    await page.setContent(organizationSetupDocument(language, 'ready'));

    await expect(page.locator('html')).toHaveAttribute('dir', language === 'ar' ? 'rtl' : 'ltr');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByRole('navigation')).toBeVisible();
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button').first()).toBeFocused();
  });
}

test('renders every required setup state with an explicit next action', async ({ page }) => {
  for (const state of organizationSetupStates) {
    await page.setContent(organizationSetupDocument('en', state));
    await expect(page.locator('[data-state]')).toHaveAttribute('data-state', state);
    await expect(page.getByRole('button')).toHaveCount(1);
  }
});
