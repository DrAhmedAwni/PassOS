export type OfflineLocalEventType = 'attempt' | 'decision' | 'confirmation' | 'incident';
export type OfflineQueueStatus = 'pending' | 'sending' | 'acknowledged' | 'quarantined';

export interface OfflineBundleMetadata {
  readonly id: string;
  readonly expiresAt: number;
  readonly policyVersionId: string;
}

export interface OfflineLocalEvent {
  readonly localId: string;
  readonly idempotencyKey: string;
  readonly tenantId: string;
  readonly deviceId: string;
  readonly type: OfflineLocalEventType;
  readonly localSequence: number;
  readonly occurredAt: number;
  readonly monotonicMilliseconds: number;
  readonly checksum: string;
  readonly status: OfflineQueueStatus;
  readonly encryptedPayload: string;
  readonly conflictReasonCode?: string;
}
