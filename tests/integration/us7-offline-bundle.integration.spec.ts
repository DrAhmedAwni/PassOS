import { generateKeyPairSync } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import {
  InMemoryOfflineRepository,
  OfflineBundleService,
  OfflineSyncService,
} from '@passos/application';

const scope = {
  tenantId: '11111111-1111-4111-8111-111111111111',
  organizationId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  siteId: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
  accessPointId: 'abababab-abab-4bab-8bab-abababababab',
  deviceId: '12121212-1212-4212-8212-121212121212',
  direction: 'entry' as const,
};

function fixture() {
  const keys = generateKeyPairSync('ed25519');
  const repository = new InMemoryOfflineRepository();
  const bundles = new OfflineBundleService(
    [{ id: 'offline-signing-v1', privateKey: keys.privateKey, publicKey: keys.publicKey }],
    'offline-signing-v1',
    repository,
  );
  return { bundles, keys, repository };
}

describe('US7 offline bundle and synchronization', () => {
  it('generates a signed, device-scoped, expiring, minimum-data bundle', () => {
    const { bundles, keys } = fixture();
    const bundle = bundles.generate({
      ...scope,
      offlineEnabled: true,
      deviceApproved: true,
      riskTier: 'low',
      policyVersionId: 'policy-v1',
      configurationVersionId: 'configuration-v1',
      credentials: [
        {
          lookupDigest: 'D'.repeat(43),
          status: 'active',
          directions: ['entry'],
        },
      ],
      issuedAt: '2026-08-01T09:00:00.000Z',
      expiresAt: '2026-08-01T17:00:00.000Z',
    });
    expect(bundle).toMatchObject({
      ...scope,
      schemaVersion: 1,
      signatureProfileId: 'offline-signing-v1',
      encryptionProfileId: 'platform-keystore-aes-256-gcm-v1',
      status: 'published',
    });
    expect(
      bundles.verify(bundle, keys.publicKey, scope, new Date('2026-08-01T10:00:00Z')),
    ).toMatchObject({ valid: true });
    expect(JSON.stringify(bundle)).not.toContain('visitor');
    expect(JSON.stringify(bundle)).not.toContain('presentation');
  });

  it('preserves ordered device time, server receipt time, duplicates, and conflicts', () => {
    const { repository } = fixture();
    const sync = new OfflineSyncService(repository);
    const events = [
      {
        localId: 'local-event-0001',
        idempotencyKey: 'offline-idempotency-0001',
        tenantId: scope.tenantId,
        deviceId: scope.deviceId,
        bundleId: 'bundle-1',
        localSequence: 1,
        deviceOccurredAt: '2026-08-01T10:00:00.000Z',
        monotonicMilliseconds: 100,
        eventType: 'decision' as const,
        payloadHash: 'a'.repeat(64),
      },
      {
        localId: 'local-event-0002',
        idempotencyKey: 'offline-idempotency-0002',
        tenantId: scope.tenantId,
        deviceId: scope.deviceId,
        bundleId: 'bundle-1',
        localSequence: 2,
        deviceOccurredAt: '2026-08-01T10:00:01.000Z',
        monotonicMilliseconds: 110,
        eventType: 'confirmation' as const,
        payloadHash: 'b'.repeat(64),
      },
    ];
    const first = sync.submit({
      tenantId: scope.tenantId,
      deviceId: scope.deviceId,
      batchId: 'offline-batch-0001',
      events,
      receivedAt: '2026-08-01T10:00:10.000Z',
      serverConflicts: new Set(['local-event-0002']),
    });
    const duplicate = sync.submit({
      tenantId: scope.tenantId,
      deviceId: scope.deviceId,
      batchId: 'offline-batch-0001',
      events,
      receivedAt: '2026-08-01T10:00:11.000Z',
      serverConflicts: new Set(),
    });
    expect(duplicate).toEqual(first);
    expect(first.receipts).toHaveLength(2);
    expect(first.conflicts).toHaveLength(1);
    expect(first.receipts[0]).toMatchObject({
      deviceOccurredAt: events[0]?.deviceOccurredAt,
      serverReceivedAt: '2026-08-01T10:00:10.000Z',
    });
  });
});
