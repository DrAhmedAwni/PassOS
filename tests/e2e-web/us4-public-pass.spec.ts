import { expect, test } from '@playwright/test';

import {
  publicPassDocument,
  publicPassStates,
} from '../../apps/user-web/src/features/public-pass/view-model.js';

for (const language of ['en', 'ar'] as const) {
  test(`accountless public Pass supports ${language} on representative devices`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.setContent(publicPassDocument(language, 'active'));
    await expect(page.locator('html')).toHaveAttribute('dir', language === 'ar' ? 'rtl' : 'ltr');
    await expect(page.getByRole('img', { name: 'QR credential' })).toBeVisible();
    const qrBounds = await page.locator('.qr').boundingBox();
    expect(qrBounds?.width).toBeGreaterThanOrEqual(240);
    expect(qrBounds?.height).toBeGreaterThanOrEqual(240);
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button')).toBeFocused();
  });
}

test('language switching preserves lifecycle state and no unusable state exposes a QR', async ({
  page,
}) => {
  for (const state of publicPassStates) {
    await page.setContent(publicPassDocument('en', state));
    await expect(page.locator('[data-state]')).toHaveAttribute('data-state', state);
    await expect(page.getByRole('button')).toHaveCount(1);
    await expect(page.getByRole('img', { name: 'QR credential' })).toHaveCount(
      state === 'active' ? 1 : 0,
    );
    await page.setContent(publicPassDocument('ar', state));
    await expect(page.locator('[data-state]')).toHaveAttribute('data-state', state);
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  }
});

test('QR print profile preserves a high-contrast minimum physical size', async ({ page }) => {
  await page.setContent(publicPassDocument('en', 'active'));
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.qr')).toHaveCSS('width', '170.078px');
  await expect(page.locator('.qr-grid')).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await expect(page.locator('.qr-grid g')).toHaveAttribute('fill', '#000');
});
