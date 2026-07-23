export const us8ReconciliationRouteContracts = {
  list: {
    method: 'GET',
    path: '/v1/reconciliation-cases',
    tenantRequired: true,
    siteScopeRequired: true,
    cursorPagination: true,
    maximumPageSize: 100,
  },
  correct: {
    method: 'POST',
    path: '/v1/reconciliation-cases/{caseId}/corrections',
    stepUpRequired: true,
    idempotencyRequired: true,
    immutableAppend: true,
    staleContextStatus: 409,
  },
} as const;
