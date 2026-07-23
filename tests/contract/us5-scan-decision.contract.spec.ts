import { describe, expect, it } from 'vitest';

import { us5ScanRouteContracts } from '../../apps/api/src/modules/scanning/contracts.js';

describe('US5 scan-validation contract', () => {
  it('requires independent device proof, active operator shift, and idempotency', () => {
    expect(us5ScanRouteContracts[0]).toMatchObject({
      method: 'POST',
      path: '/v1/scans/validate',
      deviceProofRequired: true,
      operatorShiftRequired: true,
      idempotencyRequired: true,
      rawPresentationLogged: false,
    });
  });

  it('returns every canonical outcome in a governed Decision envelope', () => {
    expect(us5ScanRouteContracts[0]?.outcomes).toEqual([
      'ALLOW',
      'DENY',
      'REVIEW',
      'WARNING',
      'ERROR',
    ]);
    expect(us5ScanRouteContracts[0]?.envelopeFields).toEqual(
      expect.arrayContaining([
        'decisionId',
        'scanAttemptId',
        'outcome',
        'reasonCode',
        'confirmationRequired',
        'expiresAt',
        'correlationId',
      ]),
    );
  });

  it('bounds request size and evaluation time', () => {
    expect(us5ScanRouteContracts[0]).toMatchObject({
      timeoutMs: 5_000,
      requestLimitBytes: 2_048,
    });
  });
});
