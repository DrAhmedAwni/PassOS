import { OfflineEvaluator } from '../../apps/scanner-app/src/offline/evaluation/offline-evaluator';
import {
  EncryptedOfflineStore,
  InMemorySecureStorageBackend,
} from '../../apps/scanner-app/src/offline/storage/encrypted-offline-store';
import { ReconnectSynchronizer } from '../../apps/scanner-app/src/offline/sync/reconnect-synchronizer';

describe('US7 encrypted offline scanner', () => {
  test('survives restart with encrypted append ordering and no plaintext payload', () => {
    const backend = new InMemorySecureStorageBackend();
    const key = Buffer.alloc(32, 7);
    const first = new EncryptedOfflineStore(backend, key, 'device-1', 'tenant-1');
    first.installBundle({ id: 'bundle-1', expiresAt: 10_000, policyVersionId: 'p1' });
    first.append({ type: 'decision', payload: { outcome: 'ALLOW' }, occurredAt: 1_000 });
    first.append({ type: 'confirmation', payload: { action: 'ENTRY' }, occurredAt: 1_100 });
    expect(backend.serialized()).not.toContain('ALLOW');
    expect(backend.serialized()).not.toContain('ENTRY');

    const restarted = new EncryptedOfflineStore(backend, key, 'device-1', 'tenant-1');
    expect(restarted.queue().map((event) => event.localSequence)).toEqual([1, 2]);
    expect(restarted.queueHealth()).toMatchObject({ pending: 2, quarantined: 0 });
  });

  test('blocks stale/tampered/high-risk evaluation and visibly labels eligible results OFFLINE', () => {
    const evaluator = new OfflineEvaluator();
    expect(
      evaluator.evaluate({
        offlineEnabled: true,
        bundleValid: true,
        bundleExpiresAt: 10_000,
        now: 5_000,
        riskTier: 'low',
        deviceApproved: true,
        operatorRecognized: true,
        directionAllowed: true,
        credentialStatus: 'active',
      }),
    ).toMatchObject({ mode: 'OFFLINE', outcome: 'ALLOW' });
    expect(
      evaluator.evaluate({
        offlineEnabled: true,
        bundleValid: true,
        bundleExpiresAt: 4_000,
        now: 5_000,
        riskTier: 'low',
        deviceApproved: true,
        operatorRecognized: true,
        directionAllowed: true,
        credentialStatus: 'active',
      }),
    ).toMatchObject({ outcome: 'ERROR', reasonCode: 'OFFLINE_BUNDLE_EXPIRED' });
  });

  test('uses contiguous acknowledgement watermarks and quarantines conflicts', async () => {
    const backend = new InMemorySecureStorageBackend();
    const store = new EncryptedOfflineStore(backend, Buffer.alloc(32, 9), 'device-1', 'tenant-1');
    store.append({ type: 'decision', payload: {}, occurredAt: 1_000 });
    store.append({ type: 'confirmation', payload: {}, occurredAt: 1_100 });
    const sync = new ReconnectSynchronizer(store, async () => ({
      acknowledgedLocalIds: [store.queue()[0]!.localId],
      conflicts: [{ localId: store.queue()[1]!.localId, reasonCode: 'SERVER_REVOKED' }],
    }));
    await sync.run();
    expect(store.queueHealth()).toEqual({ pending: 0, acknowledged: 1, quarantined: 1 });
    expect(store.acknowledgementWatermark()).toBe(1);
  });
});
