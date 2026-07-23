import { describe, expect, it } from 'vitest';

import {
  HostAllowanceLedger,
  IdentityDirectory,
  InMemoryInvitationRepository,
  InvitationService,
} from '@passos/application';

const tenantA = '11111111-1111-4111-8111-111111111111';
const tenantB = '22222222-2222-4222-8222-222222222222';

describe('US2 tenant isolation and disclosure safety', () => {
  it('does not return cross-tenant host or visitor identities', () => {
    const identities = new IdentityDirectory();
    identities.captureAccountless({
      tenantId: tenantA,
      displayName: 'Tenant A Visitor',
      contact: { email: 'private@example.test' },
      purpose: 'visitor-invitation',
    });

    expect(identities.search(tenantB, 'Tenant A')).toEqual([]);
    expect(identities.search(tenantB, 'private@example.test')).toEqual([]);
  });

  it('uses one generic denial for entitlement, relationship, scope, and restrictions', () => {
    const service = new InvitationService(
      new IdentityDirectory(),
      new InMemoryInvitationRepository(),
      new HostAllowanceLedger(),
    );

    for (const eligibility of [
      { relationshipActive: false },
      { entitlementActive: false },
      { authorityInScope: false },
      { unrestricted: false },
    ]) {
      expect(() =>
        service.assertHostEligible({
          tenantActive: true,
          organizationActive: true,
          relationshipActive: true,
          permissionGranted: true,
          authorityInScope: true,
          entitlementActive: true,
          siteInScope: true,
          unrestricted: true,
          allowanceAvailable: true,
          ...eligibility,
        }),
      ).toThrowError('HOST_NOT_ELIGIBLE');
    }
  });
});
