import { by, device, element, expect } from 'detox';

describe('PassOS Mobile critical journeys', () => {
  beforeEach(async () => {
    await device.launchApp({ newInstance: true, permissions: { camera: 'YES' } });
  });

  it('opens a governed delivered-Pass link into Invitations', async () => {
    await device.launchApp({
      newInstance: true,
      url: `passos://public/pass-links/${'L'.repeat(43)}#credential=${'C'.repeat(43)}`,
    });
    await expect(element(by.text('Invitations'))).toBeVisible();
  });

  it('shows the empty Pass wallet without exposing a QR', async () => {
    await expect(element(by.text('No passes yet'))).toBeVisible();
    await expect(element(by.label('Pass QR credential'))).not.toBeVisible();
  });

  it('does not expose Staff mode to a principal without full staff context', async () => {
    await expect(element(by.text('Staff Scanner'))).not.toBeVisible();
    await expect(
      element(by.text('Camera permission is required only for authorized Staff mode.')),
    ).not.toBeVisible();
  });
});
