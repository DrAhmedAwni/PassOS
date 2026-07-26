import { createHash, randomUUID, sign, verify, type KeyObject } from 'node:crypto';

import {
  freezeOfflineBundle,
  type OfflineBundle,
  type OfflineCredentialProjection,
  type OfflineSyncEvent,
  type SyncConflict,
  type SyncReceipt,
  type SyncSession,
} from '@passos/domain';

interface SigningProfile {
  readonly id: string;
  readonly privateKey: KeyObject;
  readonly publicKey: KeyObject;
}

interface SyncResult {
  readonly session: SyncSession;
  readonly receipts: readonly SyncReceipt[];
  readonly conflicts: readonly SyncConflict[];
}

export class InMemoryOfflineRepository {
  readonly #bundles = new Map<string, OfflineBundle>();
  readonly #syncResults = new Map<string, SyncResult>();

  saveBundle(bundle: OfflineBundle): OfflineBundle {
    const frozen = freezeOfflineBundle(bundle);
    this.#bundles.set(frozen.id, frozen);
    return frozen;
  }

  bundle(tenantId: string, bundleId: string): OfflineBundle {
    const bundle = this.#bundles.get(bundleId);
    if (bundle?.tenantId !== tenantId) throw new Error('OFFLINE_BUNDLE_NOT_AVAILABLE');
    return bundle;
  }

  current(tenantId: string, deviceId: string): OfflineBundle | undefined {
    return [...this.#bundles.values()]
      .filter(
        (bundle) =>
          bundle.tenantId === tenantId &&
          bundle.deviceId === deviceId &&
          bundle.status === 'published',
      )
      .sort((left, right) => right.bundleVersion - left.bundleVersion)[0];
  }

  saveSyncResult(tenantId: string, batchId: string, result: SyncResult): SyncResult {
    const frozen = Object.freeze({
      session: Object.freeze({ ...result.session }),
      receipts: Object.freeze(result.receipts.map((item) => Object.freeze({ ...item }))),
      conflicts: Object.freeze(result.conflicts.map((item) => Object.freeze({ ...item }))),
    });
    this.#syncResults.set(key(tenantId, batchId), frozen);
    return frozen;
  }

  syncResult(tenantId: string, batchId: string): SyncResult | undefined {
    return this.#syncResults.get(key(tenantId, batchId));
  }
}

export class OfflineBundleService {
  readonly #profiles = new Map<string, SigningProfile>();

  constructor(
    profiles: readonly SigningProfile[],
    private readonly activeProfileId: string,
    private readonly repository: InMemoryOfflineRepository,
  ) {
    profiles.forEach((profile) => this.#profiles.set(profile.id, profile));
    if (!this.#profiles.has(activeProfileId)) throw new Error('OFFLINE_SIGNING_PROFILE_REQUIRED');
  }

  generate(input: {
    readonly tenantId: string;
    readonly organizationId: string;
    readonly siteId: string;
    readonly accessPointId: string;
    readonly deviceId: string;
    readonly direction: 'entry' | 'exit';
    readonly offlineEnabled: boolean;
    readonly deviceApproved: boolean;
    readonly riskTier: 'low' | 'high';
    readonly policyVersionId: string;
    readonly configurationVersionId: string;
    readonly credentials: readonly OfflineCredentialProjection[];
    readonly issuedAt: string;
    readonly expiresAt: string;
  }): OfflineBundle {
    if (!input.offlineEnabled) throw new Error('OFFLINE_DISABLED');
    if (!input.deviceApproved) throw new Error('DEVICE_NOT_AUTHORIZED');
    if (input.riskTier !== 'low') throw new Error('OFFLINE_HIGH_RISK_BLOCKED');
    const lifetime = Date.parse(input.expiresAt) - Date.parse(input.issuedAt);
    if (lifetime <= 0 || lifetime > 8 * 60 * 60 * 1_000) {
      throw new Error('BUNDLE_LIFETIME_EXCEEDED');
    }
    for (const credential of input.credentials) {
      if (!/^[A-Za-z0-9_-]{43}$/.test(credential.lookupDigest)) {
        throw new Error('OFFLINE_CREDENTIAL_DIGEST_INVALID');
      }
    }
    const profile = this.#profiles.get(this.activeProfileId);
    if (profile === undefined) throw new Error('OFFLINE_SIGNING_PROFILE_REQUIRED');
    const unsigned = {
      id: randomUUID(),
      tenantId: input.tenantId,
      organizationId: input.organizationId,
      siteId: input.siteId,
      accessPointId: input.accessPointId,
      deviceId: input.deviceId,
      direction: input.direction,
      schemaVersion: 1,
      bundleVersion:
        (this.repository.current(input.tenantId, input.deviceId)?.bundleVersion ?? 0) + 1,
      policyVersionId: input.policyVersionId,
      configurationVersionId: input.configurationVersionId,
      riskTier: input.riskTier,
      issuedAt: input.issuedAt,
      expiresAt: input.expiresAt,
      credentials: input.credentials,
      reasonTaxonomy: [
        'OFFLINE_ACCESS_ALLOWED',
        'OFFLINE_CREDENTIAL_UNAVAILABLE',
        'OFFLINE_DIRECTION_NOT_ALLOWED',
        'OFFLINE_BUNDLE_EXPIRED',
      ],
      signatureProfileId: profile.id,
      encryptionProfileId: 'platform-keystore-aes-256-gcm-v1' as const,
      status: 'published' as const,
    };
    const content = canonical(unsigned);
    return this.repository.saveBundle({
      ...unsigned,
      contentHash: createHash('sha256').update(content).digest('hex'),
      signature: sign(null, Buffer.from(content), profile.privateKey).toString('base64url'),
    });
  }

  verify(
    bundle: OfflineBundle,
    publicKey: KeyObject,
    scope: {
      readonly tenantId: string;
      readonly organizationId: string;
      readonly siteId: string;
      readonly accessPointId: string;
      readonly deviceId: string;
      readonly direction: 'entry' | 'exit';
    },
    now: Date,
  ): { readonly valid: boolean; readonly reasonCode: string } {
    const stored = this.repository.bundle(bundle.tenantId, bundle.id);
    if (stored.status === 'revoked') return invalid('BUNDLE_REVOKED');
    if (bundle.schemaVersion !== 1) return invalid('BUNDLE_SCHEMA_UNSUPPORTED');
    if (Date.parse(bundle.expiresAt) <= now.getTime()) return invalid('BUNDLE_EXPIRED');
    if (
      bundle.tenantId !== scope.tenantId ||
      bundle.organizationId !== scope.organizationId ||
      bundle.siteId !== scope.siteId ||
      bundle.accessPointId !== scope.accessPointId ||
      bundle.deviceId !== scope.deviceId ||
      bundle.direction !== scope.direction
    ) {
      return invalid('BUNDLE_SCOPE_MISMATCH');
    }
    const unsigned = unsignedBundle(bundle);
    const content = canonical(unsigned);
    if (createHash('sha256').update(content).digest('hex') !== bundle.contentHash) {
      return invalid('BUNDLE_TAMPERED');
    }
    if (
      !verify(null, Buffer.from(content), publicKey, Buffer.from(bundle.signature, 'base64url'))
    ) {
      return invalid('BUNDLE_TAMPERED');
    }
    return { valid: true, reasonCode: 'BUNDLE_VALID' };
  }

  revoke(tenantId: string, bundleId: string, reason: string, now = new Date()): OfflineBundle {
    const bundle = this.repository.bundle(tenantId, bundleId);
    return this.repository.saveBundle({
      ...bundle,
      status: 'revoked',
      revokedAt: now.toISOString(),
      revocationReason: reason,
    });
  }

  assessClock(input: {
    readonly lastWallClock: string;
    readonly currentWallClock: string;
    readonly lastMonotonicMilliseconds: number;
    readonly currentMonotonicMilliseconds: number;
  }): { readonly valid: boolean; readonly reasonCode: string } {
    if (
      Date.parse(input.currentWallClock) < Date.parse(input.lastWallClock) - 30_000 ||
      input.currentMonotonicMilliseconds < input.lastMonotonicMilliseconds
    ) {
      return invalid('CLOCK_ROLLBACK_DETECTED');
    }
    return { valid: true, reasonCode: 'CLOCK_VALID' };
  }
}

export class OfflineSyncService {
  constructor(private readonly repository: InMemoryOfflineRepository) {}

  submit(input: {
    readonly tenantId: string;
    readonly deviceId: string;
    readonly batchId: string;
    readonly events: readonly OfflineSyncEvent[];
    readonly receivedAt: string;
    readonly serverConflicts: ReadonlySet<string>;
  }): SyncResult {
    const duplicate = this.repository.syncResult(input.tenantId, input.batchId);
    if (duplicate !== undefined) return duplicate;
    if (input.events.length === 0 || input.events.length > 100) {
      throw new Error('OFFLINE_SYNC_BATCH_SIZE_INVALID');
    }
    input.events.forEach((event, index) => {
      if (
        event.tenantId !== input.tenantId ||
        event.deviceId !== input.deviceId ||
        event.localSequence !== input.events[0]!.localSequence + index
      ) {
        throw new Error('OFFLINE_SYNC_ORDER_OR_SCOPE_INVALID');
      }
    });
    const conflicts: SyncConflict[] = [];
    const receipts = input.events.map((event): SyncReceipt => {
      const conflict = input.serverConflicts.has(event.localId);
      if (conflict) {
        conflicts.push({
          id: randomUUID(),
          tenantId: input.tenantId,
          deviceId: input.deviceId,
          localId: event.localId,
          conflictType: 'server-state-changed',
          severity: 'high',
          reconciliationReference: `reconciliation:${randomUUID()}`,
          detectedAt: input.receivedAt,
          resolution: 'pending',
        });
      }
      return {
        id: randomUUID(),
        tenantId: input.tenantId,
        deviceId: input.deviceId,
        localId: event.localId,
        localSequence: event.localSequence,
        deviceOccurredAt: event.deviceOccurredAt,
        serverReceivedAt: input.receivedAt,
        result: conflict ? 'conflict' : 'accepted',
      };
    });
    return this.repository.saveSyncResult(input.tenantId, input.batchId, {
      session: {
        id: randomUUID(),
        tenantId: input.tenantId,
        deviceId: input.deviceId,
        batchId: input.batchId,
        firstSequence: input.events[0]!.localSequence,
        lastSequence: input.events.at(-1)!.localSequence,
        startedAt: input.receivedAt,
        completedAt: input.receivedAt,
        result: conflicts.length === 0 ? 'accepted' : 'conflict',
      },
      receipts,
      conflicts,
    });
  }
}

function unsignedBundle(bundle: OfflineBundle): Record<string, unknown> {
  const excluded = new Set(['contentHash', 'signature', 'revokedAt', 'revocationReason']);
  return Object.fromEntries(Object.entries(bundle).filter(([name]) => !excluded.has(name)));
}

function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (value !== null && typeof value === 'object') {
    return `{${Object.entries(value)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([name, child]) => `${JSON.stringify(name)}:${canonical(child)}`)
      .join(',')}}`;
  }
  return JSON.stringify(value) ?? 'null';
}

function invalid(reasonCode: string): { readonly valid: false; readonly reasonCode: string } {
  return { valid: false, reasonCode };
}

function key(...parts: readonly string[]): string {
  return parts.map(encodeURIComponent).join(':');
}
