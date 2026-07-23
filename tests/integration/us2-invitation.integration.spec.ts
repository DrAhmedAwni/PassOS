import { describe, expect, it } from 'vitest';

import {
  HostAllowanceLedger,
  IdentityDirectory,
  InMemoryInvitationRepository,
  InvitationService,
  type HostEligibility,
} from '@passos/application';

const tenantId = '11111111-1111-4111-8111-111111111111';
const organizationId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const hostIdentityId = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

const eligible: HostEligibility = {
  tenantActive: true,
  organizationActive: true,
  relationshipActive: true,
  permissionGranted: true,
  authorityInScope: true,
  entitlementActive: true,
  siteInScope: true,
  unrestricted: true,
  allowanceAvailable: true,
};

function fixture() {
  const identities = new IdentityDirectory();
  const invitations = new InMemoryInvitationRepository();
  const allowances = new HostAllowanceLedger();
  allowances.configure(tenantId, hostIdentityId, 2);
  return {
    identities,
    invitations,
    allowances,
    service: new InvitationService(identities, invitations, allowances),
  };
}

function draftInput(visitorIdentityId: string) {
  return {
    tenantId,
    organizationId,
    hostIdentityId,
    visitorIdentityId,
    siteId: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
    accessPointId: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
    validFrom: '2026-08-01T08:00:00.000Z',
    validUntil: '2026-08-01T12:00:00.000Z',
    purpose: 'Community visit',
    details: { vehiclePlate: 'MASKED' },
    idempotencyKey: 'create-invitation-001',
    actorId: hostIdentityId,
    correlationId: 'correlation-us2-create',
  } as const;
}

describe('US2 accountless visitor invitation', () => {
  it('captures a visitor Identity without creating an Account', () => {
    const { identities } = fixture();
    const visitor = identities.captureAccountless({
      tenantId,
      displayName: 'Synthetic Visitor',
      contact: { email: 'visitor@example.test' },
      purpose: 'visitor-invitation',
    });

    expect(visitor.accountRequired).toBe(false);
    expect(visitor.accountId).toBeUndefined();
    expect(visitor.contact.classification).toBe('confidential');
  });

  it('revalidates host eligibility at submit and routes approval', () => {
    const { identities, service } = fixture();
    const visitor = identities.captureAccountless({
      tenantId,
      displayName: 'Synthetic Visitor',
      contact: { phone: '+201000000000' },
      purpose: 'visitor-invitation',
    });
    const draft = service.createDraft(draftInput(visitor.id));
    const pending = service.submit({
      tenantId,
      invitationId: draft.id,
      expectedVersion: draft.version,
      idempotencyKey: 'submit-invitation-001',
      eligibility: eligible,
      requiresApproval: true,
      actorId: hostIdentityId,
      correlationId: 'correlation-us2-submit',
    });

    expect(pending.status).toBe('pending-approval');
    expect(pending.approvalRoute).toBe('organization-approver');
    expect(pending.auditTrail.at(-1)?.action).toBe('invitation.submitted');
  });

  it('blocks an expired relationship without disclosing a restriction reason', () => {
    const { identities, service } = fixture();
    const visitor = identities.captureAccountless({
      tenantId,
      displayName: 'Synthetic Visitor',
      contact: { email: 'visitor@example.test' },
      purpose: 'visitor-invitation',
    });
    const draft = service.createDraft(draftInput(visitor.id));

    expect(() =>
      service.submit({
        tenantId,
        invitationId: draft.id,
        expectedVersion: draft.version,
        idempotencyKey: 'submit-invitation-expired',
        eligibility: { ...eligible, relationshipActive: false, unrestricted: false },
        requiresApproval: false,
        actorId: hostIdentityId,
        correlationId: 'correlation-us2-blocked',
      }),
    ).toThrowError('HOST_NOT_ELIGIBLE');
  });

  it('deduplicates create/submit and appends failed-delivery retries', () => {
    const { identities, invitations, service } = fixture();
    const visitor = identities.captureAccountless({
      tenantId,
      displayName: 'Synthetic Visitor',
      contact: { email: 'visitor@example.test' },
      purpose: 'visitor-invitation',
    });
    const firstDraft = service.createDraft(draftInput(visitor.id));
    const duplicateDraft = service.createDraft(draftInput(visitor.id));
    expect(duplicateDraft.id).toBe(firstDraft.id);

    const command = {
      tenantId,
      invitationId: firstDraft.id,
      expectedVersion: firstDraft.version,
      idempotencyKey: 'submit-invitation-idempotent',
      eligibility: eligible,
      requiresApproval: false,
      actorId: hostIdentityId,
      correlationId: 'correlation-us2-idempotent',
    } as const;
    const authorized = service.submit(command);
    const duplicateSubmit = service.submit(command);
    expect(duplicateSubmit.id).toBe(authorized.id);
    expect(invitations.list(tenantId)).toHaveLength(1);

    const failed = service.recordDeliveryFailure(
      tenantId,
      authorized.id,
      'provider-unavailable',
      'delivery-initial',
    );
    const retried = service.retryDelivery(
      tenantId,
      failed.deliveryAttempts[0]!.id,
      'delivery-retry-001',
      hostIdentityId,
      'correlation-us2-retry',
    );
    expect(retried.id).toBe(authorized.id);
    expect(retried.deliveryAttempts).toHaveLength(2);
    expect(invitations.list(tenantId)).toHaveLength(1);
  });
});
