import { describe, expect, it } from 'vitest';

import { us3RouteContracts } from '../../apps/api/src/modules/approvals/contracts.js';

describe('US3 approval API contract', () => {
  it('exposes a minimum-disclosure queue and immutable decision command', () => {
    expect(us3RouteContracts).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          method: 'GET',
          path: '/v1/approvals',
          tenantScoped: true,
          minimumDisclosure: true,
          auditRequired: true,
        }),
        expect.objectContaining({
          method: 'POST',
          path: '/v1/approvals/:approvalId/decisions',
          idempotencyRequired: true,
          optimisticConcurrencyRequired: true,
          immutableEvidence: true,
        }),
      ]),
    );
  });

  it('publishes safe expiry, authorization, validation, and step-up errors', () => {
    const decision = us3RouteContracts.find((route) => route.method === 'POST');
    expect(decision?.validationErrors).toEqual(
      expect.arrayContaining([
        'VALIDATION_ERROR',
        'APPROVAL_NOT_AVAILABLE',
        'APPROVAL_WINDOW_EXPIRED',
        'STEP_UP_REQUIRED',
      ]),
    );
  });
});
