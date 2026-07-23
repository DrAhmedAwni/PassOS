export type InvitationStatus =
  'draft' | 'pending-approval' | 'authorized' | 'rejected' | 'cancelled' | 'expired';

export interface InvitationAuditEvidence {
  readonly action: string;
  readonly actorId: string;
  readonly authority: string;
  readonly correlationId: string;
  readonly occurredAt: string;
  readonly beforeStatus?: InvitationStatus;
  readonly afterStatus: InvitationStatus;
}

export interface DeliveryAttempt {
  readonly id: string;
  readonly channel: 'email' | 'sms' | 'in-product';
  readonly status: 'pending' | 'sent' | 'failed';
  readonly failureCode?: string;
  readonly idempotencyKey: string;
  readonly attemptedAt: string;
}

export interface Invitation {
  readonly id: string;
  readonly tenantId: string;
  readonly organizationId: string;
  readonly hostIdentityId: string;
  readonly visitorIdentityId: string;
  readonly siteId: string;
  readonly accessPointId?: string;
  readonly validFrom: string;
  readonly validUntil: string;
  readonly purpose: string;
  readonly details: Readonly<Record<string, unknown>>;
  readonly status: InvitationStatus;
  readonly approvalRoute?: string;
  readonly version: number;
  readonly deliveryAttempts: readonly DeliveryAttempt[];
  readonly auditTrail: readonly InvitationAuditEvidence[];
  readonly createdAt: string;
  readonly submittedAt?: string;
}

export interface HostAllowance {
  readonly tenantId: string;
  readonly hostIdentityId: string;
  readonly limit: number;
  readonly consumed: number;
  readonly version: number;
}

export function freezeInvitation(invitation: Invitation): Invitation {
  return Object.freeze({
    ...invitation,
    details: Object.freeze(structuredClone(invitation.details)),
    deliveryAttempts: Object.freeze(
      invitation.deliveryAttempts.map((attempt) => Object.freeze({ ...attempt })),
    ),
    auditTrail: Object.freeze(
      invitation.auditTrail.map((evidence) => Object.freeze({ ...evidence })),
    ),
  });
}

export function validateInvitationWindow(validFrom: string, validUntil: string): void {
  const start = Date.parse(validFrom);
  const end = Date.parse(validUntil);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
    throw new Error('INVITATION_WINDOW_INVALID');
  }
}
