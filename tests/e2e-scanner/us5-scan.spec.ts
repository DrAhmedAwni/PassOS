import {
  ScannerCaptureMachine,
  isOpaquePresentation,
} from '../../apps/scanner-app/src/features/scanning/state-machine';
import { decisionPresentation } from '../../apps/scanner-app/src/features/decisions/presentation';

describe('US5 scanner capture and decision experience', () => {
  test('handles camera permission, damaged input, debounce, bounded slow state, and retry', () => {
    const machine = new ScannerCaptureMachine({ debounceMs: 1_200, slowAfterMs: 2_000 });
    expect(machine.snapshot()).toMatchObject({ state: 'ready' });
    machine.cameraDenied();
    expect(machine.snapshot()).toMatchObject({ state: 'camera-permission-denied' });
    machine.cameraGranted();
    expect(machine.capture('damaged', 1_000)).toMatchObject({ state: 'unreadable' });

    const presentation = 'A'.repeat(43);
    expect(machine.capture(presentation, 2_000)).toMatchObject({ state: 'evaluating' });
    expect(machine.capture(presentation, 2_500)).toMatchObject({ state: 'debounced' });
    expect(machine.tick(4_100)).toMatchObject({ state: 'slow' });
    expect(machine.networkFailed()).toMatchObject({ state: 'retryable-error', retryCount: 1 });
    expect(machine.retry()).toMatchObject({ state: 'evaluating' });
    expect(machine.networkFailed()).toMatchObject({ state: 'retryable-error', retryCount: 2 });
    expect(machine.retry()).toMatchObject({ state: 'blocked' });
    expect(isOpaquePresentation(presentation)).toBe(true);
  });

  test.each(['ALLOW', 'DENY', 'REVIEW', 'WARNING', 'ERROR'] as const)(
    'presents %s with non-color semantics, sound, haptics, safe reason, and one action',
    (outcome) => {
      for (const locale of ['en', 'ar'] as const) {
        const presentation = decisionPresentation(
          {
            outcome,
            reasonCode: `${outcome}_TEST_REASON`,
            confirmationRequired: outcome === 'ALLOW' || outcome === 'WARNING',
          },
          locale,
        );
        expect(presentation).toMatchObject({
          outcome,
          direction: locale === 'ar' ? 'rtl' : 'ltr',
        });
        expect(presentation.icon.length).toBeGreaterThan(0);
        expect(presentation.shape.length).toBeGreaterThan(0);
        expect(presentation.sound).not.toBe('none');
        expect(presentation.haptic).not.toBe('none');
        expect(presentation.primaryAction.length).toBeGreaterThan(0);
        expect(presentation.visitorData).toEqual({});
      }
    },
  );

  test('defines field controls for sunlight, low light, glare, throughput, noise, and accessibility', () => {
    const machine = new ScannerCaptureMachine({ debounceMs: 1_200, slowAfterMs: 2_000 });
    expect(machine.fieldProfile()).toEqual(
      expect.arrayContaining([
        'sunlight',
        'low-light',
        'glare',
        'damaged-qr',
        'high-throughput',
        'sound',
        'haptics',
        'large-text',
        'screen-reader',
        'rtl',
      ]),
    );
  });
});
