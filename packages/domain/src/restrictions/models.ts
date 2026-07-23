export interface Restriction {
  readonly id: string;
  readonly tenantId: string;
  readonly organizationId: string;
  readonly siteId?: string;
  readonly subjectDigest: string;
  readonly effect: 'deny' | 'review' | 'warning';
  readonly reasonCode: string;
  readonly operatorMessageKey: string;
  readonly sensitiveDetail?: string;
  readonly allowOverride: boolean;
  readonly overrideApprovalRequired: boolean;
  readonly effectiveAt: string;
  readonly expiresAt?: string;
  readonly status: 'active' | 'revoked' | 'expired';
}

export interface WarningAcknowledgment {
  readonly id: string;
  readonly tenantId: string;
  readonly restrictionId: string;
  readonly decisionId: string;
  readonly operatorId: string;
  readonly acknowledgedAt: string;
  readonly idempotencyKey: string;
}

export function freezeRestriction(value: Restriction): Restriction {
  return Object.freeze({ ...value });
}
