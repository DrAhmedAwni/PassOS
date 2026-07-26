import { createHash, randomBytes, randomUUID, verify, type KeyObject } from 'node:crypto';

import {
  freezeDeviceEnrollment,
  freezeScannerDevice,
  type DeviceAssignment,
  type DeviceEnrollment,
  type ScannerDevice,
} from '@passos/domain';

export interface DeviceAdminAuthority {
  readonly tenantId: string;
  readonly actorId: string;
  readonly permissions: readonly string[];
  readonly siteIds: readonly string[];
  readonly stepUpAt: string;
}

export class InMemoryScannerDeviceRepository {
  readonly #enrollments = new Map<string, DeviceEnrollment>();
  readonly #devices = new Map<string, ScannerDevice>();
  readonly #nonces = new Set<string>();
  readonly #audit: Readonly<Record<string, unknown>>[] = [];

  saveEnrollment(value: DeviceEnrollment): DeviceEnrollment {
    const frozen = freezeDeviceEnrollment(value);
    this.#enrollments.set(frozen.id, frozen);
    return frozen;
  }

  enrollment(tenantId: string, enrollmentId: string): DeviceEnrollment {
    const item = this.#enrollments.get(enrollmentId);
    if (item?.tenantId !== tenantId) throw new Error('DEVICE_ENROLLMENT_NOT_AVAILABLE');
    return item;
  }

  findByCodeDigest(digest: string): DeviceEnrollment | undefined {
    return [...this.#enrollments.values()].find((item) => item.codeDigest === digest);
  }

  saveDevice(value: ScannerDevice): ScannerDevice {
    const frozen = freezeScannerDevice(value);
    this.#devices.set(frozen.id, frozen);
    return frozen;
  }

  device(tenantId: string, deviceId: string): ScannerDevice {
    const item = this.#devices.get(deviceId);
    if (item?.tenantId !== tenantId) throw new Error('SCANNER_DEVICE_NOT_AVAILABLE');
    return item;
  }

  deviceByHardwareDigest(tenantId: string, digest: string): ScannerDevice | undefined {
    return [...this.#devices.values()].find(
      (item) => item.tenantId === tenantId && item.hardwareIdDigest === digest,
    );
  }

  consumeNonce(tenantId: string, deviceId: string, nonce: string): void {
    const key = scopeKey(tenantId, deviceId, nonce);
    if (this.#nonces.has(key)) throw new Error('DEVICE_PROOF_REPLAYED');
    this.#nonces.add(key);
  }

  appendAudit(value: Readonly<Record<string, unknown>>): void {
    this.#audit.push(Object.freeze({ ...value }));
  }

  auditEvents(): readonly Readonly<Record<string, unknown>>[] {
    return Object.freeze([...this.#audit]);
  }
}

export class DeviceEnrollmentService {
  constructor(private readonly repository: InMemoryScannerDeviceRepository) {}

  issue(
    authority: DeviceAdminAuthority,
    input: { readonly now: string; readonly lifetimeMinutes?: number },
  ) {
    this.authorizeAdmin(authority);
    const lifetime = Math.min(Math.max(input.lifetimeMinutes ?? 10, 1), 15);
    const code = randomBytes(24).toString('base64url');
    const enrollment = this.repository.saveEnrollment({
      id: randomUUID(),
      tenantId: authority.tenantId,
      codeDigest: digest(code),
      requesterId: authority.actorId,
      status: 'issued',
      issuedAt: input.now,
      expiresAt: new Date(Date.parse(input.now) + lifetime * 60_000).toISOString(),
    });
    this.audit('device.enrollment.issued', authority, enrollment.id, input.now);
    return Object.freeze({ enrollment, code });
  }

  submit(input: {
    readonly code: string;
    readonly hardwareId: string;
    readonly publicKeyPem: string;
    readonly appVersion: string;
    readonly proofSignature: string;
    readonly now: string;
  }): DeviceEnrollment {
    const enrollment = this.repository.findByCodeDigest(digest(input.code));
    if (enrollment === undefined) throw new Error('DEVICE_ENROLLMENT_NOT_AVAILABLE');
    if (
      enrollment.status !== 'issued' ||
      Date.parse(enrollment.expiresAt) <= Date.parse(input.now)
    ) {
      if (enrollment.status === 'issued') {
        this.repository.saveEnrollment({ ...enrollment, status: 'expired' });
      }
      throw new Error('DEVICE_ENROLLMENT_EXPIRED');
    }
    const statement = enrollmentStatement(input.code, input.hardwareId, input.appVersion);
    if (!verifyProof(input.publicKeyPem, statement, input.proofSignature)) {
      throw new Error('DEVICE_PROOF_INVALID');
    }
    const hardwareDigest = digest(input.hardwareId);
    if (this.repository.deviceByHardwareDigest(enrollment.tenantId, hardwareDigest) !== undefined) {
      throw new Error('DEVICE_ALREADY_ENROLLED');
    }
    return this.repository.saveEnrollment({
      ...enrollment,
      requestedHardwareDigest: hardwareDigest,
      requestedPublicKeyPem: input.publicKeyPem,
      requestedAppVersion: input.appVersion,
      status: 'pending',
      submittedAt: input.now,
    });
  }

  status(input: { readonly code: string; readonly hardwareId: string }): {
    readonly enrollmentId: string;
    readonly status: DeviceEnrollment['status'];
    readonly device?: ScannerDevice;
  } {
    const enrollment = this.repository.findByCodeDigest(digest(input.code));
    if (
      enrollment === undefined ||
      enrollment.requestedHardwareDigest !== digest(input.hardwareId)
    ) {
      throw new Error('DEVICE_ENROLLMENT_NOT_AVAILABLE');
    }
    const device =
      enrollment.status === 'approved' && enrollment.deviceId !== undefined
        ? this.repository.device(enrollment.tenantId, enrollment.deviceId)
        : undefined;
    return Object.freeze({
      enrollmentId: enrollment.id,
      status: enrollment.status,
      ...(device === undefined ? {} : { device }),
    });
  }

  decide(
    authority: DeviceAdminAuthority,
    input: {
      readonly enrollmentId: string;
      readonly decision: 'approve' | 'reject';
      readonly reason: string;
      readonly assignment: DeviceAssignment;
      readonly minimumAppVersion: string;
      readonly offlineEligible: boolean;
      readonly now: string;
    },
  ): { readonly enrollment: DeviceEnrollment; readonly device?: ScannerDevice } {
    this.authorizeAdmin(authority, input.assignment.siteId);
    const enrollment = this.repository.enrollment(authority.tenantId, input.enrollmentId);
    if (enrollment.status !== 'pending') throw new Error('DEVICE_ENROLLMENT_NOT_PENDING');
    requireReason(input.reason);
    if (input.decision === 'reject') {
      const rejected = this.repository.saveEnrollment({
        ...enrollment,
        status: 'rejected',
        decidedAt: input.now,
        decidedBy: authority.actorId,
        decisionReason: input.reason.trim(),
      });
      this.audit('device.enrollment.rejected', authority, enrollment.id, input.now);
      return Object.freeze({ enrollment: rejected });
    }
    if (
      enrollment.requestedHardwareDigest === undefined ||
      enrollment.requestedPublicKeyPem === undefined ||
      enrollment.requestedAppVersion === undefined
    ) {
      throw new Error('DEVICE_ENROLLMENT_INCOMPLETE');
    }
    const updateBlocked =
      compareVersion(enrollment.requestedAppVersion, input.minimumAppVersion) < 0;
    const device = this.repository.saveDevice({
      id: randomUUID(),
      tenantId: enrollment.tenantId,
      hardwareIdDigest: enrollment.requestedHardwareDigest,
      publicKeyPem: enrollment.requestedPublicKeyPem,
      credentialVersion: 1,
      lifecycle: updateBlocked ? 'update-blocked' : 'approved',
      integrityState: 'unknown',
      managedState: 'unmanaged',
      healthState: 'healthy',
      appVersion: enrollment.requestedAppVersion,
      minimumAppVersion: input.minimumAppVersion,
      assignment: input.assignment,
      offlineEligible: input.offlineEligible && !updateBlocked,
      approvedAt: input.now,
      version: 1,
    });
    const approved = this.repository.saveEnrollment({
      ...enrollment,
      status: 'approved',
      decidedAt: input.now,
      decidedBy: authority.actorId,
      decisionReason: input.reason.trim(),
      deviceId: device.id,
    });
    this.audit('device.enrollment.approved', authority, device.id, input.now);
    return Object.freeze({ enrollment: approved, device });
  }

  verifyDeviceProof(input: {
    readonly tenantId: string;
    readonly deviceId: string;
    readonly accessPointId: string;
    readonly direction: 'entry' | 'exit';
    readonly nonce: string;
    readonly timestamp: string;
    readonly signature: string;
    readonly now: string;
  }): ScannerDevice {
    const device = this.repository.device(input.tenantId, input.deviceId);
    if (device.lifecycle === 'revoked') throw new Error('DEVICE_REVOKED');
    if (device.lifecycle !== 'approved') throw new Error('DEVICE_NOT_APPROVED');
    if (
      !device.assignment.accessPointIds.includes(input.accessPointId) ||
      !device.assignment.directions.includes(input.direction)
    ) {
      throw new Error('DEVICE_SCOPE_DENIED');
    }
    const receivedAt = Date.parse(input.now);
    const signedAt = Date.parse(input.timestamp);
    if (
      !Number.isFinite(receivedAt) ||
      !Number.isFinite(signedAt) ||
      Math.abs(receivedAt - signedAt) > 2 * 60_000
    ) {
      throw new Error('DEVICE_PROOF_STALE');
    }
    // Consume before verification so the same signed challenge cannot be used
    // as a repeated signature-probing oracle.
    this.repository.consumeNonce(input.tenantId, input.deviceId, input.nonce);
    const statement = proofStatement(input);
    if (!verifyProof(device.publicKeyPem, statement, input.signature)) {
      throw new Error('DEVICE_PROOF_INVALID');
    }
    return this.repository.saveDevice({
      ...device,
      lastSeenAt: input.now,
      version: device.version + 1,
    });
  }

  reportHealth(input: {
    readonly tenantId: string;
    readonly deviceId: string;
    readonly appVersion: string;
    readonly integrityState: ScannerDevice['integrityState'];
    readonly managedState: ScannerDevice['managedState'];
    readonly healthState: ScannerDevice['healthState'];
    readonly now: string;
  }): ScannerDevice {
    const device = this.repository.device(input.tenantId, input.deviceId);
    const blocked =
      compareVersion(input.appVersion, device.minimumAppVersion) < 0 ||
      input.integrityState === 'failed';
    return this.repository.saveDevice({
      ...device,
      appVersion: input.appVersion,
      integrityState: input.integrityState,
      managedState: input.managedState,
      healthState: input.healthState,
      lifecycle:
        device.lifecycle === 'revoked' ? 'revoked' : blocked ? 'update-blocked' : 'approved',
      offlineEligible: device.offlineEligible && !blocked,
      lastSeenAt: input.now,
      version: device.version + 1,
    });
  }

  revoke(
    authority: DeviceAdminAuthority,
    input: { readonly deviceId: string; readonly reason: string; readonly now: string },
  ): ScannerDevice {
    const device = this.repository.device(authority.tenantId, input.deviceId);
    this.authorizeAdmin(authority, device.assignment.siteId);
    requireReason(input.reason);
    const revoked = this.repository.saveDevice({
      ...device,
      lifecycle: 'revoked',
      offlineEligible: false,
      revokedAt: input.now,
      revocationReason: input.reason.trim(),
      version: device.version + 1,
    });
    this.audit('device.revoked', authority, device.id, input.now);
    return revoked;
  }

  rotatePublicKey(
    authority: DeviceAdminAuthority,
    input: {
      readonly deviceId: string;
      readonly newPublicKeyPem: string;
      readonly proofByCurrentKey: string;
      readonly now: string;
    },
  ): ScannerDevice {
    const device = this.repository.device(authority.tenantId, input.deviceId);
    this.authorizeAdmin(authority, device.assignment.siteId);
    if (
      !verifyProof(
        device.publicKeyPem,
        `rotate\u0000${input.deviceId}\u0000${input.newPublicKeyPem}`,
        input.proofByCurrentKey,
      )
    ) {
      throw new Error('DEVICE_ROTATION_PROOF_INVALID');
    }
    const rotated = this.repository.saveDevice({
      ...device,
      publicKeyPem: input.newPublicKeyPem,
      credentialVersion: device.credentialVersion + 1,
      lastSeenAt: input.now,
      version: device.version + 1,
    });
    this.audit('device.credential.rotated', authority, device.id, input.now);
    return rotated;
  }

  private authorizeAdmin(authority: DeviceAdminAuthority, siteId?: string): void {
    if (
      !authority.permissions.includes('*') &&
      !authority.permissions.includes('scanner-devices:manage')
    ) {
      throw new Error('DEVICE_ADMIN_AUTHORITY_REQUIRED');
    }
    if (
      siteId !== undefined &&
      !authority.siteIds.includes('*') &&
      !authority.siteIds.includes(siteId)
    ) {
      throw new Error('DEVICE_ADMIN_SITE_SCOPE_DENIED');
    }
    if (Date.now() - Date.parse(authority.stepUpAt) > 10 * 60_000) {
      throw new Error('DEVICE_ADMIN_STEP_UP_REQUIRED');
    }
  }

  private audit(
    action: string,
    authority: DeviceAdminAuthority,
    targetId: string,
    occurredAt: string,
  ): void {
    this.repository.appendAudit({
      action,
      tenantId: authority.tenantId,
      actorId: authority.actorId,
      targetId,
      occurredAt,
    });
  }
}

export function enrollmentStatement(code: string, hardwareId: string, appVersion: string) {
  return `enroll\u0000${code}\u0000${hardwareId}\u0000${appVersion}`;
}

export function proofStatement(input: {
  readonly tenantId: string;
  readonly deviceId: string;
  readonly accessPointId: string;
  readonly direction: string;
  readonly nonce: string;
  readonly timestamp: string;
}) {
  return [
    'scan',
    input.tenantId,
    input.deviceId,
    input.accessPointId,
    input.direction,
    input.nonce,
    input.timestamp,
  ].join('\u0000');
}

function verifyProof(publicKey: string | KeyObject, value: string, signature: string): boolean {
  try {
    return verify(null, Buffer.from(value), publicKey, Buffer.from(signature, 'base64url'));
  } catch {
    return false;
  }
}

function digest(value: string): string {
  return createHash('sha256').update(value).digest('base64url');
}

function requireReason(reason: string): void {
  if (reason.trim().length < 8) throw new Error('DEVICE_DECISION_REASON_REQUIRED');
}

function compareVersion(left: string, right: string): number {
  const a = left.split('.').map(Number);
  const b = right.split('.').map(Number);
  for (let index = 0; index < Math.max(a.length, b.length); index += 1) {
    const difference = (a[index] ?? 0) - (b[index] ?? 0);
    if (difference !== 0) return difference;
  }
  return 0;
}

function scopeKey(...parts: readonly string[]): string {
  return parts.map(encodeURIComponent).join(':');
}
