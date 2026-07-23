export const us6ConfirmationRouteContracts = {
  confirm: {
    method: 'POST',
    path: '/v1/scans/{decisionId}/confirmations',
    deviceProofRequired: true,
    operatorShiftRequired: true,
    idempotencyRequired: true,
    permittedActions: ['ENTRY', 'EXIT', 'DID_NOT_ENTER', 'CANCEL'],
    responses: {
      confirmed: 200,
      duplicate: 200,
      conflict: 409,
      stale: 410,
    },
    envelopeFields: [
      'confirmationId',
      'decisionId',
      'action',
      'result',
      'reasonCode',
      'movementId',
      'occupancyCount',
      'correlationId',
    ],
  },
  movements: {
    method: 'GET',
    path: '/v1/movements',
    tenantContextRequired: true,
    cursorPagination: true,
    immutableEvidence: true,
  },
} as const;
