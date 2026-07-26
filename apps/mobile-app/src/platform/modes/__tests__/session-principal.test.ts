import type { MobileSessionContext } from '../../api/mobile-api';
import { principalFromSession } from '../session-principal';

const session: MobileSessionContext = {
  subject: 'operator-subject',
  expiresAt: '2030-01-01T00:00:00.000Z',
  assurance: ['mfa'],
  memberships: [
    {
      accountId: 'operator-1',
      tenantId: 'tenant-1',
      organizationIds: ['organization-1'],
      roleCode: 'owner',
      permissions: ['*'],
      authority: {
        active: true,
        organizationIds: ['organization-1'],
        permissions: ['*'],
      },
      entitlements: [
        { capability: 'scans:decide', active: true, source: 'access-truth' },
      ],
      staffContexts: [
        {
          assignmentId: 'assignment-1',
          deviceId: 'device-1',
          organizationId: 'organization-1',
          siteId: 'site-1',
          accessPointIds: ['gate-1'],
          directions: ['entry'],
          deviceApproved: true,
          deviceHealthy: true,
          shiftId: 'shift-1',
          shiftActive: true,
          shiftAccessPointId: 'gate-1',
          shiftDirection: 'entry',
          shiftExpiresAt: '2030-01-01T00:00:00.000Z',
        },
      ],
    },
  ],
};

describe('mobile principal from verified session', () => {
  it('does not expose Staff mode without a device-bound local enrollment', () => {
    expect(principalFromSession(session).staff).toBeNull();
    expect(principalFromSession(session, 'another-device').staff).toBeNull();
  });

  it('enables Staff context only for the matching authoritative device and shift', () => {
    expect(principalFromSession(session, 'device-1').staff).toMatchObject({
      accountActive: true,
      hasPermission: true,
      hasAuthority: true,
      hasEntitlement: true,
      deviceApproved: true,
      operatorAuthenticated: true,
      assignmentActive: true,
      shiftActive: true,
    });
  });
});
