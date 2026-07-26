import * as ed from '@noble/ed25519';
import { sha256, sha512 } from '@noble/hashes/sha2.js';

import {
  verifyOfflineBundle,
  type MobileOfflineBundle,
} from '../offline/signed-bundle';

ed.hashes.sha512 = sha512;
ed.hashes.sha512Async = message => Promise.resolve(sha512(message));

const encoder = new TextEncoder();

describe('cross-platform signed offline bundle', () => {
  const secretKey = Uint8Array.from({ length: 32 }, (_, index) => index + 1);
  const publicKey = ed.getPublicKey(secretKey);
  const scope = {
    tenantId: 'tenant-1',
    organizationId: 'organization-1',
    siteId: 'site-1',
    accessPointId: 'gate-1',
    deviceId: 'device-1',
    direction: 'entry' as const,
  };

  async function bundle(): Promise<MobileOfflineBundle> {
    const payload = {
      id: 'bundle-1',
      ...scope,
      schemaVersion: 1,
      bundleVersion: 1,
      policyVersionId: 'policy-v1',
      configurationVersionId: 'configuration-v1',
      riskTier: 'low' as const,
      issuedAt: '2026-07-24T10:00:00.000Z',
      expiresAt: '2026-07-24T18:00:00.000Z',
      encryptionProfileId: 'platform-keystore-aes-256-gcm-v1' as const,
      encryptedProjection: base64Url(encoder.encode('encrypted')),
    };
    const signedBytes = encoder.encode(JSON.stringify(payload));
    return {
      ...payload,
      contentHash: hex(sha256(signedBytes)),
      signatureProfileId: 'offline-v1',
      signature: base64Url(await ed.signAsync(signedBytes, secretKey)),
      signedPayload: base64Url(signedBytes),
      status: 'published',
    };
  }

  it('verifies signature, digest, expiry, and exact device scope', async () => {
    const value = await bundle();
    await expect(
      verifyOfflineBundle(
        value,
        { 'offline-v1': base64Url(publicKey) },
        scope,
        new Date('2026-07-24T12:00:00.000Z'),
      ),
    ).resolves.toMatchObject({ id: 'bundle-1', deviceId: 'device-1' });
  });

  it('fails closed on tampering or a different phone', async () => {
    const value = await bundle();
    await expect(
      verifyOfflineBundle(
        { ...value, encryptedProjection: base64Url(encoder.encode('changed')) },
        { 'offline-v1': base64Url(publicKey) },
        scope,
        new Date('2026-07-24T12:00:00.000Z'),
      ),
    ).rejects.toThrow('MOBILE_OFFLINE_BUNDLE_TAMPERED');
    await expect(
      verifyOfflineBundle(
        value,
        { 'offline-v1': base64Url(publicKey) },
        { ...scope, deviceId: 'other-device' },
        new Date('2026-07-24T12:00:00.000Z'),
      ),
    ).rejects.toThrow('MOBILE_OFFLINE_BUNDLE_SCOPE_MISMATCH');
  });
});

function base64Url(bytes: Uint8Array): string {
  const alphabet =
    'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  let result = '';
  for (let index = 0; index < bytes.length; index += 3) {
    const first = bytes[index] ?? 0;
    const second = bytes[index + 1] ?? 0;
    const third = bytes[index + 2] ?? 0;
    const value = (first << 16) | (second << 8) | third;
    result += alphabet[(value >>> 18) & 63];
    result += alphabet[(value >>> 12) & 63];
    if (index + 1 < bytes.length) result += alphabet[(value >>> 6) & 63];
    if (index + 2 < bytes.length) result += alphabet[value & 63];
  }
  return result;
}

function hex(bytes: Uint8Array): string {
  return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
}
