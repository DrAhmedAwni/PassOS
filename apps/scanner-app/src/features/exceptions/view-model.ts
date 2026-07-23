export type ExceptionState = 'warning' | 'review' | 'escalated' | 'incident' | 'ready';
export function exceptionView(state: ExceptionState, language: 'en' | 'ar' = 'en') {
  return Object.freeze({
    state,
    direction: language === 'ar' ? 'rtl' : 'ltr',
    outcome: state === 'warning' ? 'WARNING' : state === 'review' ? 'REVIEW' : undefined,
    action:
      state === 'warning'
        ? 'Acknowledge warning'
        : state === 'review'
          ? 'Wait for supervisor'
          : state === 'escalated'
            ? 'Deny and escalate'
            : state === 'incident'
              ? 'Save incident and return to ready'
              : 'Scan credential',
    minimumTouchTarget: 48,
  });
}
