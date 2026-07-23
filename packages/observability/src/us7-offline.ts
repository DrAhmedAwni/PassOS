import { metrics } from '@opentelemetry/api';

const meter = metrics.getMeter('passos.offline');

export const offlineBundleAge = meter.createHistogram('passos.offline.bundle.age_seconds');
export const offlineSecondsUntilExpiry = meter.createHistogram(
  'passos.offline.bundle.seconds_until_expiry',
);
export const offlineQueueDepth = meter.createHistogram('passos.offline.queue.depth');
export const offlineConflictCount = meter.createCounter('passos.offline.sync.conflicts');
export const offlineClockFailureCount = meter.createCounter(
  'passos.offline.clock_integrity_failures',
);
export const offlineRevokedDeviceContactCount = meter.createCounter(
  'passos.offline.revoked_device_contacts',
);
export const offlineSyncBacklogAge = meter.createHistogram(
  'passos.offline.sync.oldest_pending_seconds',
);

export const offlineAlertThresholds = Object.freeze({
  expiryNearSeconds: 900,
  queueCapacityEvents: 80,
  backlogAgeSeconds: 900,
});
