import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const mobile = (path: string) =>
  readFileSync(resolve(process.cwd(), 'apps/mobile-app/src', path), 'utf8');

describe('mobile Arabic and English localization', () => {
  it('uses structural RTL for Arabic and preserves LTR as the default', () => {
    const app = mobile('App.tsx');
    expect(app).toContain("language === 'ar' && styles.rtl");
    expect(app).toContain("rtl: { direction: 'rtl' }");
  });

  it('localizes pass, invitation, staff, permission, and scanner recovery surfaces', () => {
    const source = [
      mobile('App.tsx'),
      mobile('features/pass-wallet/PassWalletScreen.tsx'),
      mobile('features/invitations/InvitationExperience.tsx'),
      mobile('features/staff/StaffHome.tsx'),
      mobile('features/staff/scanning/StaffScanner.tsx'),
    ].join('\n');
    expect(source).toContain('لا توجد تصاريح');
    expect(source).toContain('تفعيل التصريح');
    expect(source).toContain('وضع الموظف');
    expect(source).toContain('السماح بالكاميرا');
    expect(source).toContain('إغلاق');
  });
});
