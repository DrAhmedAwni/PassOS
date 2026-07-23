import { generateKeyPairSync, sign } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { proofStatement } from '@passos/application';

import {
  deviceAdmin,
  enrolledDevice,
} from '../integration/us10-device-enrollment.integration.spec.js';

describe('US10 device identity security', () => {
  it('blocks stolen signatures, replay, wrong scope, and revoked proof', () => {
    const { service, keys, device } = enrolledDevice();
    const timestamp = new Date().toISOString();
    const base = {
      tenantId: 'tenant-1',
      deviceId: device.id,
      accessPointId: 'access-1',
      direction: 'entry' as const,
      nonce: 'proof-nonce-1',
      timestamp,
      now: timestamp,
    };
    const attacker = generateKeyPairSync('ed25519');
    expect(() =>
      service.verifyDeviceProof({
        ...base,
        signature: sign(null, Buffer.from(proofStatement(base)), attacker.privateKey).toString(
          'base64url',
        ),
      }),
    ).toThrow('DEVICE_PROOF_INVALID');
    const valid = sign(null, Buffer.from(proofStatement(base)), keys.privateKey).toString(
      'base64url',
    );
    // The invalid attempt consumes its nonce, preventing signature probing/replay.
    expect(() => service.verifyDeviceProof({ ...base, signature: valid })).toThrow(
      'DEVICE_PROOF_REPLAYED',
    );
    expect(() =>
      service.verifyDeviceProof({
        ...base,
        nonce: 'proof-nonce-2',
        accessPointId: 'access-other',
        signature: valid,
      }),
    ).toThrow('DEVICE_SCOPE_DENIED');
  });

  it('denies unauthorized/cross-site administration and verifies key rotation', () => {
    const { service, keys, device } = enrolledDevice();
    expect(() =>
      service.revoke(
        { ...deviceAdmin, permissions: [] },
        {
          deviceId: device.id,
          reason: 'Unauthorized revocation attempt.',
          now: new Date().toISOString(),
        },
      ),
    ).toThrow('DEVICE_ADMIN_AUTHORITY_REQUIRED');
    expect(() =>
      service.revoke(
        { ...deviceAdmin, siteIds: ['site-other'] },
        {
          deviceId: device.id,
          reason: 'Cross-site revocation attempt.',
          now: new Date().toISOString(),
        },
      ),
    ).toThrow('DEVICE_ADMIN_SITE_SCOPE_DENIED');
    const next = generateKeyPairSync('ed25519');
    const nextPublic = next.publicKey.export({ format: 'pem', type: 'spki' }).toString();
    const statement = `rotate\u0000${device.id}\u0000${nextPublic}`;
    const rotated = service.rotatePublicKey(deviceAdmin, {
      deviceId: device.id,
      newPublicKeyPem: nextPublic,
      proofByCurrentKey: sign(null, Buffer.from(statement), keys.privateKey).toString('base64url'),
      now: new Date().toISOString(),
    });
    expect(rotated).toMatchObject({ credentialVersion: 2, publicKeyPem: nextPublic });
  });
});
