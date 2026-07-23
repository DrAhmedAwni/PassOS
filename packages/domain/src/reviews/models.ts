export interface ReviewCase {
  readonly id: string;
  readonly tenantId: string;
  readonly organizationId: string;
  readonly siteId: string;
  readonly decisionId: string;
  readonly restrictionIds: readonly string[];
  readonly status: 'waiting' | 'approved' | 'denied' | 'escalated' | 'expired';
  readonly createdAt: string;
  readonly expiresAt: string;
  readonly outcomeAt?: string;
  readonly supervisorId?: string;
  readonly outcomeReason?: string;
}

export interface OverrideDecision {
  readonly id: string;
  readonly tenantId: string;
  readonly reviewCaseId: string;
  readonly restrictionId: string;
  readonly supervisorId: string;
  readonly action: 'allow-once' | 'deny';
  readonly reason: string;
  readonly approvedBy?: string;
  readonly effectiveAt: string;
  readonly expiresAt: string;
  readonly recordedAt: string;
}

export function freezeReviewCase(value: ReviewCase): ReviewCase {
  return Object.freeze({ ...value, restrictionIds: Object.freeze([...value.restrictionIds]) });
}

export function freezeOverride(value: OverrideDecision): OverrideDecision {
  return Object.freeze({ ...value });
}
