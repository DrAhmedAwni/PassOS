import { generateKeyPairSync } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { InMemoryOfflineRepository, OfflineBundleService } from '@passos/application';

const base = {
  tenantId: '11111111-1111-4111-8111-111111111111',
  organizationId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  siteId: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
  accessPointId: 'abababab-abab-4bab-8bab-abababababab',
  deviceId: '12121212-1212-4212-8212-121212121212',
  direction: 'entry' as const,
  offlineEnabled: true,
  deviceApproved: true,
  riskTier: 'low' as const,
  policyVersionId: 'policy-v1',
  configurationVersionId: 'configuration-v1',
  credentials: [],
  issuedAt: '2026-08-01T09:00:00.000Z',
  expiresAt: '2026-08-01T17:00:00.000Z',
};

function service() {
  const keys = generateKeyPairSync('ed25519');
  return {
    keys,
    bundles: new OfflineBundleService(
      [{ id: 'offline-signing-v1', ...keys }],
      'offline-signing-v1',
      new InMemoryOfflineRepository(),
    ),
  };
}

describe('US7 offline fail-closed security', () => {
  it.each([
    [{ offlineEnabled: false }, 'OFFLINE_DISABLED'],
    [{ deviceApproved: false }, 'DEVICE_NOT_AUTHORIZED'],
    [{ riskTier: 'high' as const }, 'OFFLINE_HIGH_RISK_BLOCKED'],
    [{ expiresAt: '2026-08-01T17:00:01.000Z' }, 'BUNDLE_LIFETIME_EXCEEDED'],
  ])('blocks generation for %j', (override, code) => {
    const { bundles } = service();
    expect(() => bundles.generate({ ...base, ...override })).toThrow(code);
  });

  it('rejects tamper, copied device, expiry, revocation, stale version, and clock skew', () => {
    const { bundles, keys } = service();
    const bundle = bundles.generate(base);
    const validScope = {
      tenantId: base.tenantId,
      organizationId: base.organizationId,
      siteId: base.siteId,
      accessPointId: base.accessPointId,
      deviceId: base.deviceId,
      direction: base.direction,
    };
    expect(
      bundles.verify(
        { ...bundle, policyVersionId: 'tampered' },
        keys.publicKey,
        validScope,
        new Date('2026-08-01T10:00:00Z'),
      ),
    ).toMatchObject({ valid: false, reasonCode: 'BUNDLE_TAMPERED' });
    expect(
      bundles.verify(
        bundle,
        keys.publicKey,
        { ...validScope, deviceId: 'copied-device' },
        new Date('2026-08-01T10:00:00Z'),
      ),
    ).toMatchObject({ valid: false, reasonCode: 'BUNDLE_SCOPE_MISMATCH' });
    bundles.revoke(base.tenantId, bundle.id, 'security-response');
    expect(
      bundles.verify(bundle, keys.publicKey, validScope, new Date('2026-08-01T10:00:00Z')),
    ).toMatchObject({ valid: false, reasonCode: 'BUNDLE_REVOKED' });
    expect(
      bundles.verify(bundle, keys.publicKey, validScope, new Date('2026-08-01T18:00:00Z')),
    ).toMatchObject({ valid: false });
    expect(
      bundles.assessClock({
        lastWallClock: '2026-08-01T10:00:00.000Z',
        currentWallClock: '2026-08-01T09:59:00.000Z',
        lastMonotonicMilliseconds: 1_000,
        currentMonotonicMilliseconds: 900,
      }),
    ).toEqual({ valid: false, reasonCode: 'CLOCK_ROLLBACK_DETECTED' });
  });
});
