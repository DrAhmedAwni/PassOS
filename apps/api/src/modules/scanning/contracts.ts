export const us5ScanRouteContracts = [
  {
    method: 'POST',
    path: '/v1/scans/validate',
    deviceProofRequired: true,
    operatorShiftRequired: true,
    idempotencyRequired: true,
    rawPresentationLogged: false,
    timeoutMs: 5_000,
    requestLimitBytes: 2_048,
    outcomes: ['ALLOW', 'DENY', 'REVIEW', 'WARNING', 'ERROR'],
    envelopeFields: [
      'decisionId',
      'scanAttemptId',
      'outcome',
      'reasonCode',
      'operatorMessageKey',
      'confirmationRequired',
      'expiresAt',
      'correlationId',
    ],
  },
] as const;
