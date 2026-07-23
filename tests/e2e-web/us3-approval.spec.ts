import { expect, test } from '@playwright/test';

import {
  approvalWorkspaceDocument,
  approvalWorkspaceStates,
} from '../../apps/user-web/src/features/approvals/view-model.js';

for (const language of ['en', 'ar'] as const) {
  test(`approver queue and review support ${language}`, async ({ page }) => {
    await page.setContent(approvalWorkspaceDocument(language, 'review'));
    await expect(page.locator('html')).toHaveAttribute('dir', language === 'ar' ? 'rtl' : 'ltr');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.locator('[data-visitor-reference]')).not.toContainText('@');
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button')).toBeFocused();
  });
}

test('every approval outcome and recovery state has one safe next action', async ({ page }) => {
  for (const state of approvalWorkspaceStates) {
    await page.setContent(approvalWorkspaceDocument('en', state));
    await expect(page.locator('[data-state]')).toHaveAttribute('data-state', state);
    await expect(page.getByRole('button')).toHaveCount(1);
  }
});
