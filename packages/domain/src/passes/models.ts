export type PassStatus =
  | 'pending'
  | 'not-yet-valid'
  | 'active'
  | 'suspended'
  | 'expired'
  | 'revoked'
  | 'fully-used'
  | 'cancelled'
  | 'archived';

export interface PassLifecycleEvidence {
  readonly action: string;
  readonly actorId: string;
  readonly authority: string;
  readonly reason?: string;
  readonly correlationId: string;
  readonly occurredAt: string;
  readonly beforeStatus?: PassStatus;
  readonly afterStatus: PassStatus;
}

export interface Pass {
  readonly id: string;
  readonly tenantId: string;
  readonly organizationId: string;
  readonly invitationId: string;
  readonly hostIdentityId?: string;
  readonly visitorIdentityId: string;
  readonly siteId: string;
  readonly accessPointId?: string;
  readonly templateVersion: string;
  readonly validFrom: string;
  readonly validUntil: string;
  readonly directions: readonly ('entry' | 'exit')[];
  readonly status: PassStatus;
  readonly usageLimit: number;
  readonly usageCount: number;
  readonly activeCredentialId?: string;
  readonly version: number;
  readonly auditTrail: readonly PassLifecycleEvidence[];
  readonly createdAt: string;
}

export interface PassAcknowledgment {
  readonly id: string;
  readonly tenantId: string;
  readonly passId: string;
  readonly acknowledgmentVersion: string;
  readonly locale: 'ar' | 'en';
  readonly acknowledgedAt: string;
}

export function freezePass(pass: Pass): Pass {
  return Object.freeze({
    ...pass,
    directions: Object.freeze([...pass.directions]),
    auditTrail: Object.freeze(pass.auditTrail.map((evidence) => Object.freeze({ ...evidence }))),
  });
}

export function freezePassAcknowledgment(acknowledgment: PassAcknowledgment): PassAcknowledgment {
  return Object.freeze({ ...acknowledgment });
}
