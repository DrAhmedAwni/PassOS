import { exceptionView } from '../../apps/scanner-app/src/features/exceptions/view-model';
describe('US12 scanner exceptions', () => {
  test.each(['warning', 'review', 'escalated', 'incident', 'ready'] as const)(
    '%s has explicit safe action',
    (state) => {
      expect(exceptionView(state).action.length).toBeGreaterThan(5);
      expect(exceptionView(state).minimumTouchTarget).toBe(48);
    },
  );
  test('Arabic RTL and incident rapid return remain explicit', () => {
    expect(exceptionView('review', 'ar').direction).toBe('rtl');
    expect(exceptionView('incident').action).toContain('return to ready');
  });
});
