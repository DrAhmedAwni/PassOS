import { describe, expect, it } from 'vitest';

import { us9PassChangeContracts } from '../../apps/api/src/modules/passes/pass-change.contracts.js';

describe('US9 pass change contract', () => {
  it('requires preview, reasons, idempotency, and optimistic concurrency', () => {
    expect(us9PassChangeContracts.reschedule).toMatchObject({
      method: 'POST',
      path: '/v1/passes/{passId}/reschedule',
      expectedVersionRequired: true,
      reasonRequired: true,
      idempotencyRequired: true,
      impactPreviewAvailable: true,
    });
    expect(us9PassChangeContracts.revoke).toMatchObject({
      oldCredentialInvalidated: true,
      destructiveConfirmationRequired: true,
    });
  });
});
