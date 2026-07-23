export interface OfflineHealthSnapshot {
  readonly bundleAgeSeconds: number;
  readonly secondsUntilExpiry: number;
  readonly pendingEvents: number;
  readonly oldestPendingEventSeconds: number;
  readonly conflictCount: number;
  readonly clockRollbackCount: number;
  readonly revokedBundleContactCount: number;
}

export function offlineAlerts(snapshot: OfflineHealthSnapshot): readonly string[] {
  const alerts: string[] = [];
  if (snapshot.secondsUntilExpiry <= 900) alerts.push('OFFLINE_BUNDLE_EXPIRY_NEAR');
  if (snapshot.pendingEvents >= 80) alerts.push('OFFLINE_QUEUE_CAPACITY_HIGH');
  if (snapshot.oldestPendingEventSeconds >= 900) alerts.push('OFFLINE_SYNC_BACKLOG');
  if (snapshot.conflictCount > 0) alerts.push('OFFLINE_RECONCILIATION_REQUIRED');
  if (snapshot.clockRollbackCount > 0) alerts.push('OFFLINE_CLOCK_INTEGRITY_FAILURE');
  if (snapshot.revokedBundleContactCount > 0) alerts.push('OFFLINE_REVOKED_BUNDLE_CONTACT');
  return Object.freeze(alerts);
}
