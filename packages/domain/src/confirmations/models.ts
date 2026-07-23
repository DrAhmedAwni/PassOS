export type ConfirmationAction = 'ENTRY' | 'EXIT' | 'DID_NOT_ENTER' | 'CANCEL';
export type ConfirmationOpportunityStatus = 'pending' | 'completed' | 'expired' | 'blocked';
export type ConfirmationResult = 'MOVEMENT_RECORDED' | 'RELEASED' | 'BLOCKED';

export interface ConfirmationOpportunity {
  readonly id: string;
  readonly tenantId: string;
  readonly decisionId: string;
  readonly reservationId: string;
  readonly passId: string;
  readonly identityId: string;
  readonly organizationId: string;
  readonly siteId: string;
  readonly accessPointId: string;
  readonly direction: 'entry' | 'exit';
  readonly permittedActions: readonly ConfirmationAction[];
  readonly status: ConfirmationOpportunityStatus;
  readonly expiresAt: string;
  readonly createdAt: string;
  readonly completedAt?: string;
  readonly version: number;
}

export interface Confirmation {
  readonly id: string;
  readonly tenantId: string;
  readonly opportunityId: string;
  readonly decisionId: string;
  readonly deviceId: string;
  readonly operatorId: string;
  readonly operatorShiftId: string;
  readonly action: ConfirmationAction;
  readonly clientConfirmationId: string;
  readonly result: ConfirmationResult;
  readonly reasonCode: string;
  readonly movementId?: string;
  readonly occurredAt: string;
  readonly recordedAt: string;
  readonly correlationId: string;
}

export function freezeConfirmationOpportunity(
  value: ConfirmationOpportunity,
): ConfirmationOpportunity {
  return Object.freeze({
    ...value,
    permittedActions: Object.freeze([...value.permittedActions]),
  });
}

export function freezeConfirmation(value: Confirmation): Confirmation {
  return Object.freeze({ ...value });
}
