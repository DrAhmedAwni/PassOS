export interface OfflineCredentialProjection {
  readonly lookupDigest: string;
  readonly status: 'active' | 'revoked' | 'expired' | 'fully-used';
  readonly directions: readonly ('entry' | 'exit')[];
}

export interface OfflineBundle {
  readonly id: string;
  readonly tenantId: string;
  readonly organizationId: string;
  readonly siteId: string;
  readonly accessPointId: string;
  readonly deviceId: string;
  readonly direction: 'entry' | 'exit';
  readonly schemaVersion: number;
  readonly bundleVersion: number;
  readonly policyVersionId: string;
  readonly configurationVersionId: string;
  readonly riskTier: 'low';
  readonly issuedAt: string;
  readonly expiresAt: string;
  readonly credentials: readonly OfflineCredentialProjection[];
  readonly reasonTaxonomy: readonly string[];
  readonly signatureProfileId: string;
  readonly encryptionProfileId: 'platform-keystore-aes-256-gcm-v1';
  readonly contentHash: string;
  readonly signature: string;
  readonly status: 'published' | 'revoked' | 'expired';
  readonly revokedAt?: string;
  readonly revocationReason?: string;
}

export interface OfflineSyncEvent {
  readonly localId: string;
  readonly idempotencyKey: string;
  readonly tenantId: string;
  readonly deviceId: string;
  readonly bundleId: string;
  readonly localSequence: number;
  readonly deviceOccurredAt: string;
  readonly monotonicMilliseconds: number;
  readonly eventType: 'attempt' | 'decision' | 'confirmation' | 'incident';
  readonly payloadHash: string;
  readonly payload?: Readonly<Record<string, unknown>>;
}

export interface SyncSession {
  readonly id: string;
  readonly tenantId: string;
  readonly deviceId: string;
  readonly batchId: string;
  readonly firstSequence: number;
  readonly lastSequence: number;
  readonly startedAt: string;
  readonly completedAt: string;
  readonly result: 'accepted' | 'conflict';
}

export interface SyncReceipt {
  readonly id: string;
  readonly tenantId: string;
  readonly deviceId: string;
  readonly localId: string;
  readonly localSequence: number;
  readonly deviceOccurredAt: string;
  readonly serverReceivedAt: string;
  readonly result: 'accepted' | 'conflict';
}

export interface SyncConflict {
  readonly id: string;
  readonly tenantId: string;
  readonly deviceId: string;
  readonly localId: string;
  readonly conflictType: 'server-state-changed';
  readonly severity: 'high';
  readonly reconciliationReference: string;
  readonly detectedAt: string;
  readonly resolution: 'pending';
}

export function freezeOfflineBundle(bundle: OfflineBundle): OfflineBundle {
  return Object.freeze({
    ...bundle,
    credentials: Object.freeze(
      bundle.credentials.map((item) =>
        Object.freeze({ ...item, directions: Object.freeze([...item.directions]) }),
      ),
    ),
    reasonTaxonomy: Object.freeze([...bundle.reasonTaxonomy]),
  });
}
