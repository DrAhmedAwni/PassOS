import { generateKeyPairSync, sign } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import {
  DeviceEnrollmentService,
  enrollmentStatement,
  InMemoryScannerDeviceRepository,
  proofStatement,
} from '@passos/application';

export const deviceAdmin = {
  tenantId: 'tenant-1',
  actorId: 'admin-1',
  permissions: ['scanner-devices:manage'],
  siteIds: ['site-1'],
  stepUpAt: new Date().toISOString(),
};

export function enrolledDevice(appVersion = '1.2.0') {
  const repository = new InMemoryScannerDeviceRepository();
  const service = new DeviceEnrollmentService(repository);
  const keys = generateKeyPairSync('ed25519');
  const now = new Date().toISOString();
  const issued = service.issue(deviceAdmin, { now });
  const publicKeyPem = keys.publicKey.export({ format: 'pem', type: 'spki' }).toString();
  service.submit({
    code: issued.code,
    hardwareId: 'hardware-1',
    publicKeyPem,
    appVersion,
    proofSignature: sign(
      null,
      Buffer.from(enrollmentStatement(issued.code, 'hardware-1', appVersion)),
      keys.privateKey,
    ).toString('base64url'),
    now,
  });
  const approved = service.decide(deviceAdmin, {
    enrollmentId: issued.enrollment.id,
    decision: 'approve',
    reason: 'Approved managed gate scanner.',
    assignment: {
      organizationId: 'org-1',
      siteId: 'site-1',
      accessPointIds: ['access-1'],
      directions: ['entry'],
    },
    minimumAppVersion: '1.1.0',
    offlineEligible: true,
    now,
  });
  return { repository, service, keys, device: approved.device!, now };
}

describe('US10 scanner device enrollment', () => {
  it('enrolls with proof-of-possession, exact scope, and health/update state', () => {
    const { device, service } = enrolledDevice();
    expect(device).toMatchObject({
      lifecycle: 'approved',
      credentialVersion: 1,
      offlineEligible: true,
      assignment: { siteId: 'site-1', accessPointIds: ['access-1'] },
    });
    const blocked = service.reportHealth({
      tenantId: 'tenant-1',
      deviceId: device.id,
      appVersion: '1.0.0',
      integrityState: 'trusted',
      managedState: 'managed',
      healthState: 'healthy',
      now: new Date().toISOString(),
    });
    expect(blocked).toMatchObject({ lifecycle: 'update-blocked', offlineEligible: false });
  });

  it('rejects expired and duplicate enrollment', () => {
    const repository = new InMemoryScannerDeviceRepository();
    const service = new DeviceEnrollmentService(repository);
    const keys = generateKeyPairSync('ed25519');
    const issued = service.issue(deviceAdmin, {
      now: '2026-08-01T10:00:00.000Z',
      lifetimeMinutes: 1,
    });
    const publicKeyPem = keys.publicKey.export({ format: 'pem', type: 'spki' }).toString();
    expect(() =>
      service.submit({
        code: issued.code,
        hardwareId: 'expired-hardware',
        publicKeyPem,
        appVersion: '1.2.0',
        proofSignature: sign(
          null,
          Buffer.from(enrollmentStatement(issued.code, 'expired-hardware', '1.2.0')),
          keys.privateKey,
        ).toString('base64url'),
        now: '2026-08-01T10:02:00.000Z',
      }),
    ).toThrow('DEVICE_ENROLLMENT_EXPIRED');

    const active = enrolledDevice();
    const next = active.service.issue(deviceAdmin, { now: new Date().toISOString() });
    expect(() =>
      active.service.submit({
        code: next.code,
        hardwareId: 'hardware-1',
        publicKeyPem,
        appVersion: '1.2.0',
        proofSignature: sign(
          null,
          Buffer.from(enrollmentStatement(next.code, 'hardware-1', '1.2.0')),
          keys.privateKey,
        ).toString('base64url'),
        now: new Date().toISOString(),
      }),
    ).toThrow('DEVICE_ALREADY_ENROLLED');
  });

  it('verifies a current one-use device proof and blocks after revocation', () => {
    const { service, keys, device } = enrolledDevice();
    const timestamp = new Date().toISOString();
    const input = {
      tenantId: 'tenant-1',
      deviceId: device.id,
      accessPointId: 'access-1',
      direction: 'entry' as const,
      nonce: 'nonce-0001',
      timestamp,
      now: timestamp,
    };
    const signature = sign(null, Buffer.from(proofStatement(input)), keys.privateKey).toString(
      'base64url',
    );
    expect(service.verifyDeviceProof({ ...input, signature })).toMatchObject({
      id: device.id,
    });
    service.revoke(deviceAdmin, {
      deviceId: device.id,
      reason: 'Device reported lost by site.',
      now: new Date().toISOString(),
    });
    expect(() =>
      service.verifyDeviceProof({
        ...input,
        nonce: 'nonce-0002',
        signature,
      }),
    ).toThrow('DEVICE_REVOKED');
  });
});
