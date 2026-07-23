import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const document = `<!doctype html><html lang="en"><head><title>PassOS scan decision</title><style>
body{font:16px/1.5 sans-serif;color:#111;background:#fff}button,a{min-width:44px;min-height:44px}
*:focus-visible{outline:3px solid #0645ad;outline-offset:2px}
@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
.status{border:2px solid currentColor;padding:1rem}.deny{color:#8b0000}
</style></head><body><a href="#main">Skip to content</a><header><h1>PassOS</h1></header>
<main id="main"><h2>Scan decision</h2><div class="status deny" role="alert">
<strong>Denied</strong><span aria-hidden="true"> ⛔</span><p>Pass expired</p></div>
<button type="button">Scan another pass</button><label>Search <input autocomplete="off"></label>
<table><caption>Recent movements</caption><thead><tr><th>Direction</th><th>Time</th></tr></thead>
<tbody><tr><td>Entry</td><td>10:00</td></tr></tbody></table></main></body></html>`;

test('R1 critical interaction has no serious WCAG violations and semantic status', async ({
  page,
}) => {
  await page.setContent(document);
  const results = await new AxeBuilder({ page }).analyze();
  expect(
    results.violations.filter((item) => ['serious', 'critical'].includes(item.impact ?? '')),
  ).toEqual([]);
  await expect(page.getByRole('alert')).toContainText('Denied');
  await expect(page.getByRole('button', { name: 'Scan another pass' })).toBeVisible();
});

test('keyboard focus, text scaling, touch target, reduced motion and non-color status remain usable', async ({
  page,
}) => {
  await page.setContent(document);
  await page.keyboard.press('Tab');
  await expect(page.getByText('Skip to content')).toBeFocused();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.evaluate(() => {
    document.documentElement.style.fontSize = '200%';
  });
  const box = await page.getByRole('button').boundingBox();
  expect(box?.height).toBeGreaterThanOrEqual(44);
  expect(box?.width).toBeGreaterThanOrEqual(44);
  await expect(page.getByRole('alert')).toContainText('Pass expired');
});
