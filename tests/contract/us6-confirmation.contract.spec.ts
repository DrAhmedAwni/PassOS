import { describe, expect, it } from 'vitest';

import { us6ConfirmationRouteContracts } from '../../apps/api/src/modules/confirmations/contracts.js';

describe('US6 confirmation contracts', () => {
  it('requires exact device, shift, direction, decision, and idempotency context', () => {
    expect(us6ConfirmationRouteContracts.confirm).toMatchObject({
      method: 'POST',
      path: '/v1/scans/{decisionId}/confirmations',
      deviceProofRequired: true,
      operatorShiftRequired: true,
      idempotencyRequired: true,
      permittedActions: ['ENTRY', 'EXIT', 'DID_NOT_ENTER', 'CANCEL'],
    });
  });

  it('governs success, duplicate, stale, and conflict responses', () => {
    expect(us6ConfirmationRouteContracts.confirm.responses).toEqual({
      confirmed: 200,
      duplicate: 200,
      conflict: 409,
      stale: 410,
    });
    expect(us6ConfirmationRouteContracts.confirm.envelopeFields).toEqual(
      expect.arrayContaining([
        'confirmationId',
        'decisionId',
        'action',
        'result',
        'reasonCode',
        'correlationId',
      ]),
    );
  });

  it('exposes only tenant-scoped, cursor-paged immutable Movements', () => {
    expect(us6ConfirmationRouteContracts.movements).toMatchObject({
      method: 'GET',
      path: '/v1/movements',
      tenantContextRequired: true,
      cursorPagination: true,
      immutableEvidence: true,
    });
  });
});
