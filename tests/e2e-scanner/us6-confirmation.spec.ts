import { confirmationPresentation } from '../../apps/scanner-app/src/features/confirmation/presentation';
import { ConfirmationMachine } from '../../apps/scanner-app/src/features/confirmation/state-machine';

describe('US6 scanner confirmation experience', () => {
  test('previews direction and consequence before explicit confirmation', () => {
    const machine = new ConfirmationMachine({
      expiresAt: 5_000,
      direction: 'entry',
    });
    expect(machine.snapshot()).toMatchObject({
      state: 'preview',
      direction: 'entry',
      sensitiveDataVisible: true,
    });
    expect(machine.confirm('ENTRY', 1_000)).toMatchObject({ state: 'submitting' });
    expect(machine.succeeded('movement-1')).toMatchObject({
      state: 'success',
      movementId: 'movement-1',
      sensitiveDataVisible: false,
    });
    expect(machine.ready()).toMatchObject({ state: 'ready', sensitiveDataVisible: false });
  });

  test('handles timeout, retry, controlled reauthentication, and safe recovery', () => {
    const machine = new ConfirmationMachine({ expiresAt: 2_000, direction: 'exit' });
    expect(machine.tick(2_001)).toMatchObject({ state: 'expired', sensitiveDataVisible: false });
    machine.restart({ expiresAt: 8_000, direction: 'exit' });
    machine.confirm('EXIT', 3_000);
    expect(machine.failed('SESSION_EXPIRED')).toMatchObject({ state: 'reauthentication' });
    expect(machine.reauthenticated()).toMatchObject({ state: 'preview' });
    machine.confirm('EXIT', 4_000);
    expect(machine.failed('NETWORK_UNAVAILABLE')).toMatchObject({ state: 'retryable-error' });
    expect(machine.retry()).toMatchObject({ state: 'submitting' });
  });

  test.each(['en', 'ar'] as const)(
    'presents consequences accessibly with structural direction in %s',
    (locale) => {
      const presentation = confirmationPresentation('entry', locale);
      expect(presentation).toMatchObject({
        direction: locale === 'ar' ? 'rtl' : 'ltr',
        action: 'ENTRY',
      });
      expect(presentation.heading.length).toBeGreaterThan(0);
      expect(presentation.consequence.length).toBeGreaterThan(0);
      expect(presentation.accessibilityLabel).toContain(presentation.heading);
      expect(presentation.primaryAction.length).toBeGreaterThan(0);
      expect(presentation.cancelAction.length).toBeGreaterThan(0);
      expect(presentation.minimumTouchTarget).toBeGreaterThanOrEqual(48);
    },
  );

  test('blocks a directionally incorrect physical action', () => {
    const machine = new ConfirmationMachine({ expiresAt: 5_000, direction: 'entry' });
    expect(machine.confirm('EXIT', 1_000)).toMatchObject({
      state: 'direction-conflict',
      sensitiveDataVisible: false,
    });
  });
});
