import { shiftView } from '../../apps/scanner-app/src/features/shifts/view-model';

describe('US11 scanner shift experience', () => {
  test.each([
    'login',
    'readiness',
    'active',
    'handoff',
    'expired',
    'force-close',
    'summary',
    'blocked',
  ] as const)('%s exposes one safe action and field touch target', (state) => {
    expect(shiftView(state)).toMatchObject({
      state,
      minimumTouchTarget: 48,
    });
    expect(shiftView(state).action.length).toBeGreaterThan(3);
  });

  test('handoff/force-close/summary preserve unresolved evidence and Arabic RTL', () => {
    for (const state of ['handoff', 'force-close', 'summary'] as const) {
      expect(shiftView(state).unresolvedEvidenceVisible).toBe(true);
    }
    expect(shiftView('readiness', 'ar').direction).toBe('rtl');
  });
});
