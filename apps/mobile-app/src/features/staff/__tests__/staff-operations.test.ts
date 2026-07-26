import { MobileConfirmationMachine } from '../confirmation/confirmation-machine';
import { enrollmentPolicy } from '../enrollment/enrollment';
import { exceptionAction, overrideAllowed } from '../exceptions/exception-flow';
import { canCloseShift, staffShiftAction } from '../shifts/shift-machine';

describe('mobile staff operations', () => {
  it('previews confirmation consequence and preserves an idempotent attempt across retry', () => {
    const machine = new MobileConfirmationMachine({
      attemptId: 'confirm_attempt_1',
      direction: 'entry',
      expiresAt: 10_000,
    });
    expect(machine.consequence('ENTRY')).toContain('consumes');
    expect(machine.confirm('ENTRY', 1_000).attemptId).toBe('confirm_attempt_1');
    machine.failed('NETWORK_UNAVAILABLE');
    expect(machine.retry().attemptId).toBe('confirm_attempt_1');
    expect(machine.succeeded('movement-1').sensitiveDataVisible).toBe(false);
    expect(machine.ready().state).toBe('ready');
  });

  it('requires reauthentication and fails closed after timeout', () => {
    const machine = new MobileConfirmationMachine({
      attemptId: 'confirm_attempt_2',
      direction: 'exit',
      expiresAt: 2_000,
    });
    machine.confirm('EXIT', 1_000);
    expect(machine.failed('SESSION_EXPIRED').state).toBe('reauthentication');
    expect(machine.reauthenticated(2_000).state).toBe('expired');
  });

  it('allows scanning only on an approved healthy enrollment and active shift', () => {
    expect(enrollmentPolicy('approved').scanningAllowed).toBe(true);
    expect(enrollmentPolicy('lost').scanningAllowed).toBe(false);
    expect(staffShiftAction('active', 0).scanningAllowed).toBe(true);
    expect(
      canCloseShift({
        authenticated: true,
        unresolvedEvidenceCount: 1,
        queueSynchronized: true,
      }),
    ).toBe(false);
  });

  it('requires governed authority and evidence for overrides', () => {
    expect(exceptionAction('review').supervisorRequired).toBe(true);
    expect(
      overrideAllowed({
        authority: true,
        stepUpFresh: true,
        reasonPresent: true,
        evidenceAttached: true,
      }),
    ).toBe(true);
    expect(
      overrideAllowed({
        authority: true,
        stepUpFresh: false,
        reasonPresent: true,
        evidenceAttached: true,
      }),
    ).toBe(false);
  });
});
