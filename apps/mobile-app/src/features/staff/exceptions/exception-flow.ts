export type StaffExceptionState =
  'warning' | 'review' | 'escalated' | 'override' | 'incident' | 'ready';

export function exceptionAction(state: StaffExceptionState): {
  action: string;
  supervisorRequired: boolean;
  incidentRequired: boolean;
  scanningAllowed: boolean;
} {
  const actions: Record<StaffExceptionState, string> = {
    warning: 'Acknowledge warning',
    review: 'Request supervisor review',
    escalated: 'Deny and escalate',
    override: 'Record governed override',
    incident: 'Save incident',
    ready: 'Scan credential',
  };
  return {
    action: actions[state],
    supervisorRequired: state === 'review' || state === 'override',
    incidentRequired:
      state === 'escalated' || state === 'override' || state === 'incident',
    scanningAllowed: state === 'ready',
  };
}

export function overrideAllowed(input: {
  authority: boolean;
  stepUpFresh: boolean;
  reasonPresent: boolean;
  evidenceAttached: boolean;
}): boolean {
  return (
    input.authority &&
    input.stepUpFresh &&
    input.reasonPresent &&
    input.evidenceAttached
  );
}
