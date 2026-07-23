export interface Movement {
  readonly id: string;
  readonly tenantId: string;
  readonly organizationId: string;
  readonly siteId: string;
  readonly accessPointId: string;
  readonly identityId: string;
  readonly passId: string;
  readonly confirmationId: string;
  readonly decisionId: string;
  readonly direction: 'ENTRY' | 'EXIT';
  readonly occurredAt: string;
  readonly recordedAt: string;
  readonly deviceId: string;
  readonly operatorShiftId: string;
  readonly networkMode: 'online' | 'offline';
  readonly sourcePosition: number;
  readonly correlationId: string;
}

export function freezeMovement(value: Movement): Movement {
  return Object.freeze({ ...value });
}
