export type StaffShiftState =
  | 'signed-out'
  | 'readiness'
  | 'active'
  | 'paused'
  | 'handoff'
  | 'expired'
  | 'closing'
  | 'summary'
  | 'blocked';

export function staffShiftAction(
  state: StaffShiftState,
  unresolvedEvidenceCount: number,
): { scanningAllowed: boolean; action: string; evidenceVisible: boolean } {
  const actions: Record<StaffShiftState, string> = {
    'signed-out': 'Authenticate operator',
    readiness: 'Start shift',
    active: 'Pause or end shift',
    paused: 'Resume shift',
    handoff: 'Authenticate receiving operator',
    expired: 'Reauthenticate',
    closing: 'Finish synchronization',
    summary: 'Return to ready',
    blocked: 'Resolve unresolved evidence',
  };
  return {
    scanningAllowed: state === 'active',
    action: actions[state],
    evidenceVisible: unresolvedEvidenceCount > 0,
  };
}

export function canCloseShift(input: {
  authenticated: boolean;
  unresolvedEvidenceCount: number;
  queueSynchronized: boolean;
}): boolean {
  return (
    input.authenticated &&
    input.unresolvedEvidenceCount === 0 &&
    input.queueSynchronized
  );
}
