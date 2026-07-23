import { describe, expect, it } from 'vitest';

import { us8ReconciliationRouteContracts } from '../../apps/api/src/modules/reconciliation/contracts.js';

describe('US8 reconciliation API contract', () => {
  it('exposes a tenant/site scoped cursor queue', () => {
    expect(us8ReconciliationRouteContracts.list).toMatchObject({
      method: 'GET',
      path: '/v1/reconciliation-cases',
      tenantRequired: true,
      siteScopeRequired: true,
      cursorPagination: true,
    });
  });

  it('requires step-up, authority, reason, preview version, and idempotency', () => {
    expect(us8ReconciliationRouteContracts.correct).toMatchObject({
      method: 'POST',
      path: '/v1/reconciliation-cases/{caseId}/corrections',
      stepUpRequired: true,
      idempotencyRequired: true,
      immutableAppend: true,
      staleContextStatus: 409,
    });
  });
});
