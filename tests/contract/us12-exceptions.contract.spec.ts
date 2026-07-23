import { describe, expect, it } from 'vitest';
import { us12ExceptionContracts } from '../../apps/api/src/modules/exceptions/contracts.js';

describe('US12 exception contracts', () => {
  it('keeps restrictions, review outcomes, overrides, and incidents explicit', () => {
    expect(us12ExceptionContracts).toMatchObject({
      restrictions: { tenantScoped: true, sensitiveDisclosurePermission: true },
      review: { supervisorAuthorityRequired: true, noImplicitAllow: true },
      override: { stepUpRequired: true, boundedExpiry: true },
      incident: { rapidCapture: true, returnsScannerToReady: true },
    });
  });
});
