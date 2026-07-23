export const us3RouteContracts = [
  {
    method: 'GET',
    path: '/v1/approvals',
    tenantScoped: true,
    minimumDisclosure: true,
    auditRequired: true,
  },
  {
    method: 'POST',
    path: '/v1/approvals/:approvalId/decisions',
    tenantScoped: true,
    idempotencyRequired: true,
    optimisticConcurrencyRequired: true,
    immutableEvidence: true,
    validationErrors: [
      'VALIDATION_ERROR',
      'APPROVAL_NOT_AVAILABLE',
      'APPROVAL_WINDOW_EXPIRED',
      'STEP_UP_REQUIRED',
    ],
  },
] as const;
