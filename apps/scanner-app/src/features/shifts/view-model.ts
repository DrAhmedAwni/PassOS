export type ShiftViewState =
  'login' | 'readiness' | 'active' | 'handoff' | 'expired' | 'force-close' | 'summary' | 'blocked';

export function shiftView(state: ShiftViewState, language: 'en' | 'ar' = 'en') {
  const actions: Record<ShiftViewState, string> = {
    login: 'Authenticate operator',
    readiness: 'Start shift',
    active: 'Scan credential',
    handoff: 'Authenticate receiving operator',
    expired: 'Reauthenticate',
    'force-close': 'Contact supervisor',
    summary: 'Return to ready',
    blocked: 'Resolve blocker',
  };
  return Object.freeze({
    state,
    direction: language === 'ar' ? 'rtl' : 'ltr',
    action: actions[state],
    unresolvedEvidenceVisible:
      state === 'handoff' || state === 'force-close' || state === 'summary',
    minimumTouchTarget: 48,
  });
}
