import { describe, expect, it } from 'vitest';

import {
  authorizeMobileMode,
  type MobilePrincipal,
} from '../../apps/mobile-app/src/platform/modes/mobile-mode';
import { captureStaffQr } from '../../apps/mobile-app/src/features/staff/scanning/staff-scan';

describe('US5 unified mobile Staff mode', () => {
  it('fails closed unless every staff context dimension is valid', () => {
    const principal: MobilePrincipal = {
      canUsePassMode: true,
      staff: {
        accountActive: true,
        hasPermission: true,
        hasAuthority: true,
        hasEntitlement: true,
        deviceApproved: true,
        operatorAuthenticated: true,
        assignmentActive: true,
        shiftActive: false,
      },
    };
    expect(() => authorizeMobileMode(principal, 'staff')).toThrow('MOBILE_STAFF_CONTEXT_REQUIRED');
  });

  it('starts evaluation without interpreting QR contents on-device', () => {
    expect(captureStaffQr({ status: 'ready' }, 'Z'.repeat(43), 'scan_attempt_1')).toMatchObject({
      status: 'evaluating',
      presentation: 'Z'.repeat(43),
    });
  });
});
