import { describe, expect, it } from 'vitest';

import {
  ApprovalService,
  InMemoryApprovalRepository,
  InMemoryInvitationRepository,
  type ApproverContext,
} from '@passos/application';

const tenantId = '11111111-1111-4111-8111-111111111111';
const organizationId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const siteId = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const approverId = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';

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
  stepUpMethod: 'webauthn',
};

function fixture(options?: { readonly elevated?: boolean; readonly expired?: boolean }) {
  const invitations = new InMemoryInvitationRepository();
  const approvals = new InMemoryApprovalRepository();
  const now = new Date('2026-08-01T09:00:00.000Z');
  const invitation = invitations.save({
    id: '99999999-9999-4999-8999-999999999999',
    tenantId,
    organizationId,
    hostIdentityId: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    visitorIdentityId: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
    siteId,
    validFrom: '2026-08-01T08:00:00.000Z',
    validUntil: options?.expired === true ? '2026-08-01T08:30:00.000Z' : '2026-08-01T12:00:00.000Z',
    purpose: 'Community visit',
    details: { visitorEmail: 'private@example.test', restriction: 'confidential' },
    status: 'pending-approval',
    approvalRoute: 'organization-approver',
    version: 2,
    deliveryAttempts: [],
    auditTrail: [],
    createdAt: '2026-07-30T12:00:00.000Z',
    submittedAt: '2026-07-30T12:05:00.000Z',
  });
  const service = new ApprovalService(invitations, approvals);
  const request = service.assign({
    tenantId,
    invitationId: invitation.id,
    assignedApproverIds: [approverId],
    risk: options?.elevated === true ? 'elevated' : 'standard',
  });
  return { approvals, invitations, invitation, now, request, service };
}

describe('US3 governed approval lifecycle', () => {
  it('assigns only matching policy scope and returns a minimum-disclosure queue', () => {
    const { now, request, service } = fixture();
    const queue = service.queue(context, now);

    expect(queue).toHaveLength(1);
    expect(queue[0]).toMatchObject({ id: request.id, siteId, purpose: 'Community visit' });
    expect(JSON.stringify(queue[0])).not.toContain('private@example.test');
    expect(JSON.stringify(queue[0])).not.toContain('restriction');
  });

  it('enforces step-up, decides once, deduplicates retry, and preserves immutable evidence', () => {
    const { approvals, invitations, now, request, service } = fixture({ elevated: true });
    const command = {
      context,
      approvalRequestId: request.id,
      expectedVersion: request.version,
      idempotencyKey: 'approval-decision-001',
      outcome: 'approve' as const,
      reason: 'Verified visit purpose and destination',
      correlationId: 'correlation-us3-approve',
      now,
    };

    expect(() =>
      service.decide({ ...command, context: { ...context, stepUpSatisfied: false } }),
    ).toThrowError('STEP_UP_REQUIRED');
    const decision = service.decide(command);
    expect(service.decide(command)).toBe(decision);
    expect(Object.isFrozen(decision)).toBe(true);
    expect(approvals.listDecisions(tenantId)).toHaveLength(1);
    expect(invitations.get(tenantId, request.invitationId).status).toBe('authorized');
    expect(invitations.get(tenantId, request.invitationId).auditTrail.at(-1)).toMatchObject({
      action: 'approval.approve',
      authority: 'invitation.approve',
      correlationId: 'correlation-us3-approve',
    });
  });

  it('expires the request and invitation without silently authorizing after the visit window', () => {
    const { invitations, now, request, service } = fixture({ expired: true });
    expect(() =>
      service.decide({
        context,
        approvalRequestId: request.id,
        expectedVersion: request.version,
        idempotencyKey: 'approval-expired-001',
        outcome: 'approve',
        reason: 'Late approval attempt',
        correlationId: 'correlation-us3-expired',
        now,
      }),
    ).toThrowError('APPROVAL_WINDOW_EXPIRED');
    expect(invitations.get(tenantId, request.invitationId).status).toBe('expired');
    expect(service.queue(context, now)).toEqual([]);
  });

  it('permits governed escalation and permitted change requests', () => {
    const { now, request, service } = fixture();
    const delegateId = 'ffffffff-ffff-4fff-8fff-ffffffffffff';
    const escalated = service.escalate({
      tenantId,
      approvalRequestId: request.id,
      fromApproverId: approverId,
      toApproverId: delegateId,
      permitted: true,
    });
    expect(escalated).toMatchObject({ status: 'escalated', escalationCount: 1 });
    const delegate = { ...context, approverId: delegateId };
    const decision = service.decide({
      context: delegate,
      approvalRequestId: request.id,
      expectedVersion: escalated.version,
      idempotencyKey: 'approval-change-001',
      outcome: 'request-change',
      reason: 'Adjust the visit window',
      correlationId: 'correlation-us3-change',
      now,
    });
    expect(decision.outcome).toBe('request-change');
  });
});
