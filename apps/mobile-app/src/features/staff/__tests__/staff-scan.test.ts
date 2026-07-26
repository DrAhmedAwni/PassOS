import {
  captureStaffQr,
  clearStaffDecision,
  decisionDisclosure,
  receiveStaffDecision,
} from '../scanning/staff-scan';

describe('unified mobile Staff scanner', () => {
  it('accepts only opaque QR presentations while ready', () => {
    expect(
      captureStaffQr({ status: 'ready' }, 'unsafe qr', 'scan_attempt_1'),
    ).toMatchObject({
      status: 'error',
      reasonCode: 'QR_UNREADABLE',
    });
    expect(
      captureStaffQr({ status: 'ready' }, 'A'.repeat(43), 'scan_attempt_1'),
    ).toMatchObject({ status: 'evaluating' });
  });

  it.each(['ALLOW', 'DENY', 'REVIEW', 'WARNING', 'ERROR'] as const)(
    'presents %s without visitor profile disclosure',
    outcome => {
      const evaluating = captureStaffQr(
        { status: 'ready' },
        'A'.repeat(43),
        'scan_attempt_1',
      );
      const decision = receiveStaffDecision(
        evaluating,
        {
          decisionId: 'decision-1',
          outcome,
          reasonCode: 'SAFE_REASON',
          confirmationRequired: outcome === 'ALLOW',
        },
        1_000,
      );
      expect(decision.status).toBe('decision');
      expect(decisionDisclosure(outcome)).not.toContain('visitor-profile');
    },
  );

  it('automatically clears sensitive decision state', () => {
    const evaluating = captureStaffQr(
      { status: 'ready' },
      'A'.repeat(43),
      'scan_attempt_1',
    );
    const decision = receiveStaffDecision(
      evaluating,
      {
        decisionId: 'decision-1',
        outcome: 'DENY',
        reasonCode: 'REVOKED',
        confirmationRequired: false,
      },
      1_000,
    );
    expect(clearStaffDecision(decision, 5_999)).toBe(decision);
    expect(clearStaffDecision(decision, 6_000)).toEqual({ status: 'ready' });
  });
});
