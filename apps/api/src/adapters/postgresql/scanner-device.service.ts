import { Inject, Injectable } from '@nestjs/common';
import {
  freezeDeviceEnrollment,
  freezeScannerDevice,
  type DeviceAssignment,
  type DeviceEnrollment,
  type ScannerDevice,
} from '@passos/domain';
import { createHash, randomBytes, randomUUID, verify } from 'node:crypto';
import type { Pool, PoolClient, QueryResultRow } from 'pg';

import type { DeviceAdminAuthority } from '@passos/application';

import { POSTGRES_POOL } from '../../platform/authentication/authentication.constants.js';

interface EnrollmentRow extends QueryResultRow {
  id: string;
  tenant_id: string;
  code_digest: string;
  requester_id: string;
  requested_hardware_digest: string | null;
  requested_public_key_pem: string | null;
  requested_encryption_public_key: string | null;
  requested_app_version: string | null;
  status: DeviceEnrollment['status'];
  issued_at: Date;
  expires_at: Date;
  submitted_at: Date | null;
  decided_at: Date | null;
  decided_by: string | null;
  decision_reason: string | null;
  device_id: string | null;
}

interface DeviceRow extends QueryResultRow {
  id: string;
  tenant_id: string;
  hardware_id_digest: string;
  public_key_pem: string;
  encryption_public_key: string | null;
  credential_version: number;
  lifecycle: ScannerDevice['lifecycle'];
  integrity_state: ScannerDevice['integrityState'];
  managed_state: ScannerDevice['managedState'];
  health_state: ScannerDevice['healthState'];
  app_version: string;
  minimum_app_version: string;
  organization_id: string;
  site_id: string;
  access_point_ids: string[];
  directions: ('entry' | 'exit')[];
  offline_eligible: boolean;
  last_seen_at: Date | null;
  approved_at: Date;
  revoked_at: Date | null;
  revocation_reason: string | null;
  version: number;
}

@Injectable()
export class PostgresScannerDeviceService {
  constructor(@Inject(POSTGRES_POOL) private readonly pool: Pool) {}

  async issue(
    authority: DeviceAdminAuthority,
    input: { readonly now: string; readonly lifetimeMinutes?: number },
  ) {
    authorizeAdmin(authority);
    const lifetime = Math.min(Math.max(input.lifetimeMinutes ?? 10, 1), 15);
    const code = randomBytes(24).toString('base64url');
    const enrollment: DeviceEnrollment = {
      id: randomUUID(),
      tenantId: authority.tenantId,
      codeDigest: digest(code),
      requesterId: authority.actorId,
      status: 'issued',
      issuedAt: input.now,
      expiresAt: new Date(Date.parse(input.now) + lifetime * 60_000).toISOString(),
    };
    await this.transaction(async (client) => {
      await client.query(
        `INSERT INTO device_enrollments
          (id,tenant_id,code_digest,requester_id,status,issued_at,expires_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7)`,
        [
          enrollment.id,
          enrollment.tenantId,
          enrollment.codeDigest,
          enrollment.requesterId,
          enrollment.status,
          enrollment.issuedAt,
          enrollment.expiresAt,
        ],
      );
      await evidence(client, {
        tenantId: authority.tenantId,
        actorId: authority.actorId,
        action: 'device.enrollment.issued',
        targetId: enrollment.id,
        occurredAt: input.now,
      });
    });
    return Object.freeze({ enrollment: freezeDeviceEnrollment(enrollment), code });
  }

  async submit(input: {
    readonly code: string;
    readonly hardwareId: string;
    readonly publicKeyPem: string;
    readonly encryptionPublicKey?: string;
    readonly appVersion: string;
    readonly proofSignature: string;
    readonly now: string;
  }): Promise<DeviceEnrollment> {
    return this.transaction(async (client) => {
      const row = await one<EnrollmentRow>(
        client,
        `SELECT * FROM device_enrollments WHERE code_digest=$1 FOR UPDATE`,
        [digest(input.code)],
      );
      if (row === undefined) throw new Error('DEVICE_ENROLLMENT_NOT_AVAILABLE');
      const enrollment = enrollmentFrom(row);
      if (
        enrollment.status !== 'issued' ||
        Date.parse(enrollment.expiresAt) <= Date.parse(input.now)
      ) {
        if (enrollment.status === 'issued') {
          await client.query(`UPDATE device_enrollments SET status='expired' WHERE id=$1`, [
            enrollment.id,
          ]);
        }
        throw new Error('DEVICE_ENROLLMENT_EXPIRED');
      }
      if (
        input.encryptionPublicKey !== undefined &&
        !/^[A-Za-z0-9_-]{43}$/u.test(input.encryptionPublicKey)
      ) {
        throw new Error('DEVICE_ENCRYPTION_KEY_INVALID');
      }
      const enrollmentStatement = [
        'enroll',
        input.code,
        input.hardwareId,
        input.appVersion,
        ...(input.encryptionPublicKey === undefined ? [] : [input.encryptionPublicKey]),
      ].join('\u0000');
      if (!verifyProof(input.publicKeyPem, enrollmentStatement, input.proofSignature)) {
        throw new Error('DEVICE_PROOF_INVALID');
      }
      const hardwareDigest = digest(input.hardwareId);
      const duplicate = await one(
        client,
        `SELECT id FROM scanner_devices WHERE tenant_id=$1 AND hardware_id_digest=$2`,
        [enrollment.tenantId, hardwareDigest],
      );
      if (duplicate !== undefined) throw new Error('DEVICE_ALREADY_ENROLLED');
      const updated = await one<EnrollmentRow>(
        client,
        `UPDATE device_enrollments
         SET requested_hardware_digest=$2, requested_public_key_pem=$3,
             requested_app_version=$4,requested_encryption_public_key=$5,
             status='pending', submitted_at=$6
         WHERE id=$1 RETURNING *`,
        [
          enrollment.id,
          hardwareDigest,
          input.publicKeyPem,
          input.appVersion,
          input.encryptionPublicKey ?? null,
          input.now,
        ],
      );
      if (updated === undefined) throw new Error('DEVICE_ENROLLMENT_NOT_AVAILABLE');
      await evidence(client, {
        tenantId: enrollment.tenantId,
        actorId: enrollment.requesterId,
        action: 'device.enrollment.submitted',
        targetId: enrollment.id,
        occurredAt: input.now,
      });
      return enrollmentFrom(updated);
    });
  }

  async status(input: { readonly code: string; readonly hardwareId: string }): Promise<{
    readonly enrollmentId: string;
    readonly status: DeviceEnrollment['status'];
    readonly device?: ScannerDevice;
  }> {
    const enrollmentRow = await one<EnrollmentRow>(
      this.pool,
      `SELECT * FROM device_enrollments
       WHERE code_digest=$1 AND requested_hardware_digest=$2`,
      [digest(input.code), digest(input.hardwareId)],
    );
    if (enrollmentRow === undefined) throw new Error('DEVICE_ENROLLMENT_NOT_AVAILABLE');
    const enrollment = enrollmentFrom(enrollmentRow);
    const device =
      enrollment.status === 'approved' && enrollment.deviceId !== undefined
        ? await this.device(enrollment.tenantId, enrollment.deviceId)
        : undefined;
    return Object.freeze({
      enrollmentId: enrollment.id,
      status: enrollment.status,
      ...(device === undefined ? {} : { device }),
    });
  }

  async listEnrollments(
    tenantId: string,
    status?: DeviceEnrollment['status'],
  ): Promise<readonly DeviceEnrollment[]> {
    const result = await this.pool.query<EnrollmentRow>(
      `SELECT * FROM device_enrollments
       WHERE tenant_id=$1 AND ($2::text IS NULL OR status=$2)
       ORDER BY issued_at DESC,id DESC
       LIMIT 200`,
      [tenantId, status ?? null],
    );
    return Object.freeze(result.rows.map(enrollmentFrom));
  }

  async listDevices(tenantId: string): Promise<readonly ScannerDevice[]> {
    const result = await this.pool.query<DeviceRow>(
      `SELECT * FROM scanner_devices
       WHERE tenant_id=$1
       ORDER BY approved_at DESC,id DESC
       LIMIT 200`,
      [tenantId],
    );
    return Object.freeze(result.rows.map(deviceFrom));
  }

  async decide(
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
  ): Promise<{ readonly enrollment: DeviceEnrollment; readonly device?: ScannerDevice }> {
    authorizeAdmin(authority, input.assignment.siteId);
    requireReason(input.reason);
    return this.transaction(async (client) => {
      const row = await one<EnrollmentRow>(
        client,
        `SELECT * FROM device_enrollments WHERE tenant_id=$1 AND id=$2 FOR UPDATE`,
        [authority.tenantId, input.enrollmentId],
      );
      if (row === undefined) throw new Error('DEVICE_ENROLLMENT_NOT_AVAILABLE');
      const enrollment = enrollmentFrom(row);
      if (enrollment.status !== 'pending') throw new Error('DEVICE_ENROLLMENT_NOT_PENDING');
      if (input.decision === 'reject') {
        const rejected = await this.updateDecision(client, enrollment, authority, input, undefined);
        await evidence(client, {
          tenantId: authority.tenantId,
          actorId: authority.actorId,
          action: 'device.enrollment.rejected',
          targetId: enrollment.id,
          occurredAt: input.now,
        });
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
      const device: ScannerDevice = {
        id: randomUUID(),
        tenantId: enrollment.tenantId,
        hardwareIdDigest: enrollment.requestedHardwareDigest,
        publicKeyPem: enrollment.requestedPublicKeyPem,
        ...(enrollment.requestedEncryptionPublicKey === undefined
          ? {}
          : { encryptionPublicKey: enrollment.requestedEncryptionPublicKey }),
        credentialVersion: 1,
        lifecycle: updateBlocked ? 'update-blocked' : 'approved',
        integrityState: 'unknown',
        managedState: 'unmanaged',
        healthState: 'healthy',
        appVersion: enrollment.requestedAppVersion,
        minimumAppVersion: input.minimumAppVersion,
        assignment: input.assignment,
        offlineEligible:
          input.offlineEligible &&
          !updateBlocked &&
          enrollment.requestedEncryptionPublicKey !== undefined,
        approvedAt: input.now,
        version: 1,
      };
      await insertDevice(client, device);
      const approved = await this.updateDecision(client, enrollment, authority, input, device.id);
      await evidence(client, {
        tenantId: authority.tenantId,
        actorId: authority.actorId,
        action: 'device.enrollment.approved',
        targetId: device.id,
        occurredAt: input.now,
      });
      return Object.freeze({
        enrollment: approved,
        device: freezeScannerDevice(device),
      });
    });
  }

  async verifyDeviceProof(input: {
    readonly tenantId: string;
    readonly deviceId: string;
    readonly accessPointId: string;
    readonly direction: 'entry' | 'exit';
    readonly nonce: string;
    readonly timestamp: string;
    readonly signature: string;
    readonly now: string;
  }): Promise<ScannerDevice> {
    return this.transaction(async (client) => {
      const row = await one<DeviceRow>(
        client,
        `SELECT * FROM scanner_devices WHERE tenant_id=$1 AND id=$2 FOR UPDATE`,
        [input.tenantId, input.deviceId],
      );
      if (row === undefined) throw new Error('SCANNER_DEVICE_NOT_AVAILABLE');
      const device = deviceFrom(row);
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
      const nonce = await client.query(
        `INSERT INTO device_proof_nonces
          (tenant_id,device_id,nonce_digest,observed_at,expires_at)
         VALUES ($1,$2,$3,$4,$5)
         ON CONFLICT DO NOTHING RETURNING nonce_digest`,
        [
          input.tenantId,
          input.deviceId,
          digest(input.nonce),
          input.now,
          new Date(receivedAt + 5 * 60_000).toISOString(),
        ],
      );
      if (nonce.rowCount !== 1) throw new Error('DEVICE_PROOF_REPLAYED');
      const statement = [
        'scan',
        input.tenantId,
        input.deviceId,
        input.accessPointId,
        input.direction,
        input.nonce,
        input.timestamp,
      ].join('\u0000');
      if (!verifyProof(device.publicKeyPem, statement, input.signature)) {
        throw new Error('DEVICE_PROOF_INVALID');
      }
      const updated = await one<DeviceRow>(
        client,
        `UPDATE scanner_devices
         SET last_seen_at=$3, version=version+1
         WHERE tenant_id=$1 AND id=$2 RETURNING *`,
        [input.tenantId, input.deviceId, input.now],
      );
      if (updated === undefined) throw new Error('SCANNER_DEVICE_NOT_AVAILABLE');
      return deviceFrom(updated);
    });
  }

  async revoke(
    authority: DeviceAdminAuthority,
    input: { readonly deviceId: string; readonly reason: string; readonly now: string },
  ): Promise<ScannerDevice> {
    requireReason(input.reason);
    return this.transaction(async (client) => {
      const row = await one<DeviceRow>(
        client,
        `SELECT * FROM scanner_devices WHERE tenant_id=$1 AND id=$2 FOR UPDATE`,
        [authority.tenantId, input.deviceId],
      );
      if (row === undefined) throw new Error('SCANNER_DEVICE_NOT_AVAILABLE');
      const device = deviceFrom(row);
      authorizeAdmin(authority, device.assignment.siteId);
      const updated = await one<DeviceRow>(
        client,
        `UPDATE scanner_devices
         SET lifecycle='revoked', offline_eligible=false, revoked_at=$3,
             revocation_reason=$4, version=version+1
         WHERE tenant_id=$1 AND id=$2 RETURNING *`,
        [authority.tenantId, input.deviceId, input.now, input.reason.trim()],
      );
      if (updated === undefined) throw new Error('SCANNER_DEVICE_NOT_AVAILABLE');
      await evidence(client, {
        tenantId: authority.tenantId,
        actorId: authority.actorId,
        action: 'device.revoked',
        targetId: input.deviceId,
        occurredAt: input.now,
      });
      return deviceFrom(updated);
    });
  }

  private async device(tenantId: string, deviceId: string): Promise<ScannerDevice> {
    const row = await one<DeviceRow>(
      this.pool,
      `SELECT * FROM scanner_devices WHERE tenant_id=$1 AND id=$2`,
      [tenantId, deviceId],
    );
    if (row === undefined) throw new Error('SCANNER_DEVICE_NOT_AVAILABLE');
    return deviceFrom(row);
  }

  private async updateDecision(
    client: PoolClient,
    enrollment: DeviceEnrollment,
    authority: DeviceAdminAuthority,
    input: {
      readonly decision: 'approve' | 'reject';
      readonly reason: string;
      readonly now: string;
    },
    deviceId: string | undefined,
  ): Promise<DeviceEnrollment> {
    const row = await one<EnrollmentRow>(
      client,
      `UPDATE device_enrollments
       SET status=$3, decided_at=$4, decided_by=$5, decision_reason=$6, device_id=$7
       WHERE tenant_id=$1 AND id=$2 RETURNING *`,
      [
        authority.tenantId,
        enrollment.id,
        input.decision === 'approve' ? 'approved' : 'rejected',
        input.now,
        authority.actorId,
        input.reason.trim(),
        deviceId ?? null,
      ],
    );
    if (row === undefined) throw new Error('DEVICE_ENROLLMENT_NOT_AVAILABLE');
    return enrollmentFrom(row);
  }

  private async transaction<T>(work: (client: PoolClient) => Promise<T>): Promise<T> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const result = await work(client);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
}

async function insertDevice(client: PoolClient, device: ScannerDevice): Promise<void> {
  await client.query(
    `INSERT INTO scanner_devices
      (id,tenant_id,hardware_id_digest,public_key_pem,encryption_public_key,
       credential_version,lifecycle,
       integrity_state,managed_state,health_state,app_version,minimum_app_version,
       organization_id,site_id,access_point_ids,directions,offline_eligible,
       approved_at,version)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19)`,
    [
      device.id,
      device.tenantId,
      device.hardwareIdDigest,
      device.publicKeyPem,
      device.encryptionPublicKey ?? null,
      device.credentialVersion,
      device.lifecycle,
      device.integrityState,
      device.managedState,
      device.healthState,
      device.appVersion,
      device.minimumAppVersion,
      device.assignment.organizationId,
      device.assignment.siteId,
      device.assignment.accessPointIds,
      device.assignment.directions,
      device.offlineEligible,
      device.approvedAt,
      device.version,
    ],
  );
}

async function evidence(
  client: PoolClient,
  input: {
    tenantId: string;
    actorId: string;
    action: string;
    targetId: string;
    occurredAt: string;
  },
): Promise<void> {
  const correlationId = randomUUID();
  await client.query(
    `INSERT INTO audit_events
      (tenant_id,actor_id,effective_authority,scope,source,action,target,reason,
       correlation_id,outcome,occurred_at,recorded_at)
     VALUES ($1,$2,'scanner-devices:manage',$3,'api',$4,$5,$4,$6,'success',$7,$7)`,
    [
      input.tenantId,
      input.actorId,
      input.tenantId,
      input.action,
      `scanner-device:${input.targetId}`,
      correlationId,
      input.occurredAt,
    ],
  );
  await client.query(
    `INSERT INTO outbox_events
      (id,tenant_id,event_name,event_version,correlation_id,idempotency_key,
       occurred_at,payload)
     VALUES ($1,$2,$3,1,$4,$5,$6,$7::jsonb)`,
    [
      randomUUID(),
      input.tenantId,
      input.action,
      correlationId,
      `${input.action}:${input.targetId}:${input.occurredAt}`,
      input.occurredAt,
      JSON.stringify({ targetId: input.targetId }),
    ],
  );
}

async function one<T extends QueryResultRow>(
  queryable: Pick<Pool, 'query'> | Pick<PoolClient, 'query'>,
  sql: string,
  values: readonly unknown[],
): Promise<T | undefined> {
  const result = await queryable.query<T>(sql, [...values]);
  return result.rows[0];
}

function enrollmentFrom(row: EnrollmentRow): DeviceEnrollment {
  return freezeDeviceEnrollment({
    id: row.id,
    tenantId: row.tenant_id,
    codeDigest: row.code_digest,
    requesterId: row.requester_id,
    status: row.status,
    issuedAt: row.issued_at.toISOString(),
    expiresAt: row.expires_at.toISOString(),
    ...(row.requested_hardware_digest === null
      ? {}
      : { requestedHardwareDigest: row.requested_hardware_digest }),
    ...(row.requested_public_key_pem === null
      ? {}
      : { requestedPublicKeyPem: row.requested_public_key_pem }),
    ...(row.requested_encryption_public_key === null
      ? {}
      : { requestedEncryptionPublicKey: row.requested_encryption_public_key }),
    ...(row.requested_app_version === null
      ? {}
      : { requestedAppVersion: row.requested_app_version }),
    ...(row.submitted_at === null ? {} : { submittedAt: row.submitted_at.toISOString() }),
    ...(row.decided_at === null ? {} : { decidedAt: row.decided_at.toISOString() }),
    ...(row.decided_by === null ? {} : { decidedBy: row.decided_by }),
    ...(row.decision_reason === null ? {} : { decisionReason: row.decision_reason }),
    ...(row.device_id === null ? {} : { deviceId: row.device_id }),
  });
}

function deviceFrom(row: DeviceRow): ScannerDevice {
  return freezeScannerDevice({
    id: row.id,
    tenantId: row.tenant_id,
    hardwareIdDigest: row.hardware_id_digest,
    publicKeyPem: row.public_key_pem,
    ...(row.encryption_public_key === null
      ? {}
      : { encryptionPublicKey: row.encryption_public_key }),
    credentialVersion: row.credential_version,
    lifecycle: row.lifecycle,
    integrityState: row.integrity_state,
    managedState: row.managed_state,
    healthState: row.health_state,
    appVersion: row.app_version,
    minimumAppVersion: row.minimum_app_version,
    assignment: {
      organizationId: row.organization_id,
      siteId: row.site_id,
      accessPointIds: row.access_point_ids,
      directions: row.directions,
    },
    offlineEligible: row.offline_eligible,
    approvedAt: row.approved_at.toISOString(),
    version: row.version,
    ...(row.last_seen_at === null ? {} : { lastSeenAt: row.last_seen_at.toISOString() }),
    ...(row.revoked_at === null ? {} : { revokedAt: row.revoked_at.toISOString() }),
    ...(row.revocation_reason === null ? {} : { revocationReason: row.revocation_reason }),
  });
}

function authorizeAdmin(authority: DeviceAdminAuthority, siteId?: string): void {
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
  if (
    !Number.isFinite(Date.parse(authority.stepUpAt)) ||
    Date.now() - Date.parse(authority.stepUpAt) > 10 * 60_000
  ) {
    throw new Error('DEVICE_ADMIN_STEP_UP_REQUIRED');
  }
}

function verifyProof(publicKey: string, value: string, signature: string): boolean {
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
