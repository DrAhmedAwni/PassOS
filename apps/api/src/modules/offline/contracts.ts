export const us7OfflineRouteContracts = {
  bundle: {
    method: 'GET',
    path: '/v1/offline-bundles/current',
    deviceProofRequired: true,
    offlineEnabledRequired: true,
    rawCredentialIncluded: false,
    maximumLifetimeHours: 8,
  },
  sync: {
    method: 'POST',
    path: '/v1/offline-sync-batches',
    deviceProofRequired: true,
    idempotencyRequired: true,
    maximumBatchEvents: 100,
    preservesDeviceAndReceiptTime: true,
    conflictStatus: 409,
  },
} as const;
