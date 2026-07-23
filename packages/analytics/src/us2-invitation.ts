export type InvitationAnalyticsEventName =
  | 'invitation_started'
  | 'invitation_submitted'
  | 'invitation_blocked'
  | 'invitation_delivery_failed'
  | 'invitation_delivery_retried';

export interface InvitationAnalyticsEvent {
  readonly name: InvitationAnalyticsEventName;
  readonly tenantId: string;
  readonly organizationId: string;
  readonly invitationId?: string;
  readonly outcome: 'success' | 'pending-approval' | 'blocked' | 'failure';
  readonly occurredAt: string;
}

export function invitationAnalyticsEvent(
  input: Omit<InvitationAnalyticsEvent, 'occurredAt'>,
): InvitationAnalyticsEvent {
  return Object.freeze({ ...input, occurredAt: new Date().toISOString() });
}
