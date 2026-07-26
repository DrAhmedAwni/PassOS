import { describe, expect, it } from 'vitest';

import {
  availableMobileModes,
  authorizeMobileMode,
  type MobilePrincipal,
} from '../../apps/mobile-app/src/platform/modes/mobile-mode';
import { parseActivationLink } from '../../apps/mobile-app/src/platform/linking/activation-link';

const passHolder: MobilePrincipal = {
  canUsePassMode: true,
  staff: null,
};

describe('PassOS Mobile contract', () => {
  it('keeps ordinary users out of Staff mode', () => {
    expect(availableMobileModes(passHolder)).toEqual(['pass']);
    expect(() => authorizeMobileMode(passHolder, 'staff')).toThrowError(
      'MOBILE_STAFF_CONTEXT_REQUIRED',
    );
  });

  it('requires the complete staff authorization context', () => {
    expect(
      availableMobileModes({
        canUsePassMode: true,
        staff: {
          accountActive: true,
          hasPermission: true,
          hasAuthority: true,
          hasEntitlement: true,
          deviceApproved: true,
          operatorAuthenticated: true,
          assignmentActive: true,
          shiftActive: true,
        },
      }),
    ).toEqual(['pass', 'staff']);
  });

  it('accepts governed custom-scheme and universal delivered-Pass links', () => {
    const linkToken = 'L'.repeat(43);
    const credential = 'C'.repeat(43);
    expect(
      parseActivationLink(`passos://public/pass-links/${linkToken}#credential=${credential}`),
    ).toEqual({ kind: 'pass', linkToken, credential });
    expect(
      parseActivationLink(
        `https://app.passos.example/public/pass-links/${linkToken}#credential=${credential}`,
      ),
    ).toEqual({ kind: 'pass', linkToken, credential });
  });

  it('rejects unknown, insecure, or malformed links', () => {
    expect(
      parseActivationLink(
        `http://app.passos.example/public/pass-links/${'L'.repeat(43)}#credential=${'C'.repeat(43)}`,
      ),
    ).toBe(null);
    expect(
      parseActivationLink(`https://app.passos.example/public/pass-links/${'L'.repeat(43)}`),
    ).toBe(null);
    expect(parseActivationLink('passos://admin/tenant')).toBe(null);
    expect(parseActivationLink('not a link')).toBe(null);
  });
});
