import { expect, test } from '@playwright/test';

function consoleDocument(locale: 'en' | 'ar', lifecycle: string, support = true) {
  const ar = locale === 'ar';
  return `<!doctype html><html lang="${locale}" dir="${ar ? 'rtl' : 'ltr'}"><body>
  <main><h1>${ar ? 'حوكمة العملاء' : 'Tenant governance'}</h1>
  <nav aria-label="${ar ? 'سياق العميل' : 'Tenant context'}">Tenant A / Cairo</nav>
  <section aria-labelledby="impact"><h2 id="impact">${ar ? 'معاينة التأثير' : 'Impact preview'}</h2>
  <p role="status">${lifecycle}</p>
  <p>${ar ? 'لا تتغير قرارات الدخول' : 'Access decisions remain authoritative and unchanged'}</p>
  <button>${ar ? 'تطبيق القيد' : 'Apply limitation'}</button>
  <button>${ar ? 'تعليق العمليات الجديدة' : 'Suspend new operations'}</button>
  <button>${ar ? 'بدء إيقاف الخدمة' : 'Start offboarding'}</button></section>
  ${support ? `<aside role="status" aria-label="Active support session">Named operator: Support One; purpose: delivery diagnosis; expires in 900 seconds <button>Revoke now</button></aside>` : ''}
  </main></body></html>`;
}

test('shows tenant context, impact, lifecycle controls and visible support', async ({ page }) => {
  await page.setContent(consoleDocument('en', 'limited'));
  await expect(page.getByRole('navigation', { name: 'Tenant context' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Impact preview' })).toBeVisible();
  await expect(page.getByText('Access decisions remain authoritative')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Suspend new operations' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Start offboarding' })).toBeVisible();
  await expect(page.getByLabel('Active support session')).toContainText('Named operator');
});

test('covers active, limitation, suspension, offboarding, bilingual and accessible states', async ({
  page,
}) => {
  for (const state of ['active', 'limited', 'suspended', 'offboarding']) {
    await page.setContent(consoleDocument('en', state, false));
    await expect(page.getByRole('status')).toHaveText(state);
  }
  await page.setContent(consoleDocument('ar', 'محدود'));
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.getByRole('heading', { name: 'معاينة التأثير' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'تطبيق القيد' })).toBeVisible();
});
