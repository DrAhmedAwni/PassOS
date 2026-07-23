export const us9PassChangeContracts = {
  reschedule: {
    method: 'POST',
    path: '/v1/passes/{passId}/reschedule',
    expectedVersionRequired: true,
    reasonRequired: true,
    idempotencyRequired: true,
    impactPreviewAvailable: true,
    reapprovalLineagePreserved: true,
  },
  revoke: {
    method: 'POST',
    path: '/v1/passes/{passId}/revoke',
    expectedVersionRequired: true,
    reasonRequired: true,
    idempotencyRequired: true,
    destructiveConfirmationRequired: true,
    oldCredentialInvalidated: true,
  },
  reissue: {
    method: 'POST',
    path: '/v1/passes/{passId}/credentials',
    expectedVersionRequired: true,
    rotatesCredential: true,
  },
} as const;
