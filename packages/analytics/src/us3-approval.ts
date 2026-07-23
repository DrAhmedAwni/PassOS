export type ApprovalAnalyticsEventName =
  | 'approval_queue_viewed'
  | 'approval_decided'
  | 'approval_expired'
  | 'approval_escalated'
  | 'approval_blocked';

export interface ApprovalAnalyticsEvent {
  readonly name: ApprovalAnalyticsEventName;
  readonly tenantId: string;
  readonly organizationId: string;
  readonly approvalRequestId?: string;
  readonly outcome: 'approved' | 'rejected' | 'change-requested' | 'expired' | 'blocked';
  readonly occurredAt: string;
}

export function approvalAnalyticsEvent(
  input: Omit<ApprovalAnalyticsEvent, 'occurredAt'>,
): ApprovalAnalyticsEvent {
  return Object.freeze({ ...input, occurredAt: new Date().toISOString() });
}
