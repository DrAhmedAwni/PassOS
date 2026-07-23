export interface ScannerOperatorAssignment {
  readonly id: string;
  readonly tenantId: string;
  readonly operatorId: string;
  readonly deviceIds: readonly string[];
  readonly organizationId: string;
  readonly siteId: string;
  readonly accessPointIds: readonly string[];
  readonly directions: readonly ('entry' | 'exit')[];
  readonly effectiveAt: string;
  readonly expiresAt: string;
  readonly status: 'active' | 'revoked' | 'expired';
}

export interface ShiftContext {
  readonly organizationId: string;
  readonly siteId: string;
  readonly accessPointId: string;
  readonly direction: 'entry' | 'exit';
  readonly networkState: 'online' | 'offline';
  readonly bundleId?: string;
  readonly queueDepth: number;
}

export interface OperatorShift {
  readonly id: string;
  readonly tenantId: string;
  readonly deviceId: string;
  readonly operatorId: string;
  readonly assignmentId: string;
  readonly context: ShiftContext;
  readonly status: 'active' | 'ended' | 'handed-off' | 'force-closed' | 'expired';
  readonly startedAt: string;
  readonly sessionExpiresAt: string;
  readonly lastReauthenticatedAt: string;
  readonly endedAt?: string;
  readonly receivingShiftId?: string;
  readonly priorShiftId?: string;
  readonly unresolvedQueueReferences: readonly string[];
  readonly unresolvedIncidentReferences: readonly string[];
  readonly summary?: Readonly<{
    scanCount: number;
    movementCount: number;
    pendingQueueCount: number;
    incidentCount: number;
    closeReason: string;
  }>;
  readonly version: number;
}

export function freezeOperatorAssignment(
  value: ScannerOperatorAssignment,
): ScannerOperatorAssignment {
  return Object.freeze({
    ...value,
    deviceIds: Object.freeze([...value.deviceIds]),
    accessPointIds: Object.freeze([...value.accessPointIds]),
    directions: Object.freeze([...value.directions]),
  });
}

export function freezeOperatorShift(value: OperatorShift): OperatorShift {
  return Object.freeze({
    ...value,
    context: Object.freeze({ ...value.context }),
    unresolvedQueueReferences: Object.freeze([...value.unresolvedQueueReferences]),
    unresolvedIncidentReferences: Object.freeze([...value.unresolvedIncidentReferences]),
    ...(value.summary === undefined ? {} : { summary: Object.freeze({ ...value.summary }) }),
  });
}
