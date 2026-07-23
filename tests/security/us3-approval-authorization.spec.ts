import { describe, expect, it } from 'vitest';

import {
  ApprovalService,
  InMemoryInvitationRepository,
  type ApproverContext,
} from '@passos/application';

const tenantId = '11111111-1111-4111-8111-111111111111';
const organizationId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const siteId = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const approverId = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';

function fixture() {
  const invitations = new InMemoryInvitationRepository();
  const invitation = invitations.save({
    id: '99999999-9999-4999-8999-999999999999',
    tenantId,
    organizationId,
    hostIdentityId: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    visitorIdentityId: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
    siteId,
    validFrom: '2026-08-01T08:00:00.000Z',
    validUntil: '2026-08-01T12:00:00.000Z',
    purpose: 'Community visit',
    details: { email: 'private@example.test', restricted: true },
    status: 'pending-approval',
    approvalRoute: 'organization-approver',
    version: 2,
    deliveryAttempts: [],
    auditTrail: [],
    createdAt: '2026-07-30T12:00:00.000Z',
  });
  const service = new ApprovalService(invitations);
  const request = service.assign({
    tenantId,
    invitationId: invitation.id,
    assignedApproverIds: [approverId],
  });
  const context: ApproverContext = {
    tenantId,
    organizationId,
    siteIds: [siteId],
    approverId,
    sessionActive: true,
    permissionGranted: true,
    authorityActive: true,
    entitlementActive: true,
    stepUpSatisfied: true,
  };
  return { context, request, service };
}

describe('US3 approval authorization and privacy', () => {
  it('returns no queue records across tenant, organization, site, or unrelated approver scope', () => {
    const { context, service } = fixture();
    for (const mismatch of [
      { tenantId: '22222222-2222-4222-8222-222222222222' },
      { organizationId: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb' },
      { siteIds: ['dddddddd-dddd-4ddd-8ddd-dddddddddddd'] },
      { approverId: 'ffffffff-ffff-4fff-8fff-ffffffffffff' },
    ]) {
      expect(service.queue({ ...context, ...mismatch }, new Date('2026-08-01T09:00:00Z'))).toEqual(
        [],
      );
    }
  });

  it('uses one non-enumerating denial for revoked session, permission, authority, and entitlement', () => {
    const { context, request, service } = fixture();
    for (const revoked of [
      { sessionActive: false },
      { permissionGranted: false },
      { authorityActive: false },
      { entitlementActive: false },
      { siteIds: [] },
    ]) {
      expect(() =>
        service.decide({
          context: { ...context, ...revoked },
          approvalRequestId: request.id,
          expectedVersion: request.version,
          idempotencyKey: `revoked-${Object.keys(revoked)[0]}`,
          outcome: 'reject',
          reason: 'Not allowed',
          correlationId: 'correlation-us3-denied',
          now: new Date('2026-08-01T09:00:00Z'),
        }),
      ).toThrowError('APPROVAL_NOT_AVAILABLE');
    }
  });

  it('never exposes private visitor contact or restriction data in the queue', () => {
    const { context, service } = fixture();
    const serialized = JSON.stringify(service.queue(context, new Date('2026-08-01T09:00:00Z')));
    expect(serialized).not.toContain('private@example.test');
    expect(serialized).not.toContain('restricted');
    expect(serialized).not.toContain('visitorIdentityId');
  });
});
