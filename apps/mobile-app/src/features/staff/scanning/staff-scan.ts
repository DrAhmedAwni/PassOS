export type StaffDecisionOutcome =
  'ALLOW' | 'DENY' | 'REVIEW' | 'WARNING' | 'ERROR';

export type StaffScanState =
  | { status: 'permission-required' }
  | { status: 'ready' }
  | { status: 'evaluating'; presentation: string; attemptId: string }
  | {
      status: 'decision';
      decisionId: string;
      outcome: StaffDecisionOutcome;
      reasonCode: string;
      confirmationRequired: boolean;
      clearAt: number;
    }
  | { status: 'error'; reasonCode: string; clearAt: number };

export function captureStaffQr(
  current: StaffScanState,
  presentation: string,
  attemptId: string,
): StaffScanState {
  if (current.status !== 'ready') return current;
  if (!/^[A-Za-z0-9_-]{43,256}$/.test(presentation)) {
    return {
      status: 'error',
      reasonCode: 'QR_UNREADABLE',
      clearAt: Date.now() + 2_000,
    };
  }
  if (!/^[A-Za-z0-9:_-]{8,128}$/.test(attemptId)) {
    throw new Error('MOBILE_SCAN_ATTEMPT_ID_INVALID');
  }
  return { status: 'evaluating', presentation, attemptId };
}

export function receiveStaffDecision(
  current: StaffScanState,
  decision: {
    decisionId: string;
    outcome: StaffDecisionOutcome;
    reasonCode: string;
    confirmationRequired: boolean;
  },
  now = Date.now(),
): StaffScanState {
  if (current.status !== 'evaluating')
    throw new Error('MOBILE_SCAN_STATE_INVALID');
  return {
    status: 'decision',
    ...decision,
    clearAt: now + (decision.confirmationRequired ? 30_000 : 5_000),
  };
}

export function clearStaffDecision(
  current: StaffScanState,
  now = Date.now(),
): StaffScanState {
  return 'clearAt' in current && now >= current.clearAt
    ? { status: 'ready' }
    : current;
}

export function decisionDisclosure(
  outcome: StaffDecisionOutcome,
): readonly string[] {
  if (outcome === 'ALLOW')
    return ['outcome', 'safe-reason', 'confirmation-action'];
  if (outcome === 'REVIEW' || outcome === 'WARNING') {
    return ['outcome', 'safe-reason', 'supervisor-action'];
  }
  return ['outcome', 'safe-reason', 'safe-next-action'];
}
