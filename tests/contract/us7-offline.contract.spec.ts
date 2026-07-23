import { describe, expect, it } from 'vitest';

import { us7OfflineRouteContracts } from '../../apps/api/src/modules/offline/contracts.js';

describe('US7 offline API contract', () => {
  it('requires device proof for a scoped current bundle', () => {
    expect(us7OfflineRouteContracts.bundle).toMatchObject({
      method: 'GET',
      path: '/v1/offline-bundles/current',
      deviceProofRequired: true,
      offlineEnabledRequired: true,
      rawCredentialIncluded: false,
    });
  });

  it('requires ordered idempotent bounded synchronization', () => {
    expect(us7OfflineRouteContracts.sync).toMatchObject({
      method: 'POST',
      path: '/v1/offline-sync-batches',
      deviceProofRequired: true,
      idempotencyRequired: true,
      maximumBatchEvents: 100,
      preservesDeviceAndReceiptTime: true,
      conflictStatus: 409,
    });
  });
});
