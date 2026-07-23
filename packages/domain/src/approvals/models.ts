export type ApprovalRequestStatus = 'pending' | 'escalated' | 'decided' | 'expired';
export type ApprovalOutcome = 'approve' | 'reject' | 'request-change';
export type ApprovalRisk = 'standard' | 'elevated';

export interface ApprovalRequest {
  readonly id: string;
  readonly tenantId: string;
  readonly organizationId: string;
  readonly siteId: string;
  readonly invitationId: string;
  readonly assignedApproverIds: readonly string[];
  readonly status: ApprovalRequestStatus;
  readonly risk: ApprovalRisk;
  readonly stepUpRequired: boolean;
  readonly requestChangeAllowed: boolean;
  readonly expiresAt: string;
  readonly escalationCount: number;
  readonly version: number;
  readonly createdAt: string;
}

export interface ApprovalDecision {
  readonly id: string;
  readonly tenantId: string;
  readonly approvalRequestId: string;
  readonly invitationId: string;
  readonly approverId: string;
  readonly outcome: ApprovalOutcome;
  readonly reason: string;
  readonly effectiveAuthority: string;
  readonly organizationId: string;
  readonly siteId: string;
  readonly stepUpMethod?: string;
  readonly idempotencyKey: string;
  readonly correlationId: string;
  readonly decidedAt: string;
}

export function freezeApprovalRequest(request: ApprovalRequest): ApprovalRequest {
  return Object.freeze({
    ...request,
    assignedApproverIds: Object.freeze([...request.assignedApproverIds]),
  });
}

export function freezeApprovalDecision(decision: ApprovalDecision): ApprovalDecision {
  return Object.freeze({ ...decision });
}
