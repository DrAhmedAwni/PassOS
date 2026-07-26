import { generateKeyPairSync, randomUUID, sign } from 'node:crypto';

import { CredentialTokenService, enrollmentStatement, proofStatement } from '@passos/application';

import { createPostgresPool } from '../../apps/api/src/adapters/postgresql/database.js';
import { PostgresScannerDeviceService } from '../../apps/api/src/adapters/postgresql/scanner-device.service.js';
import { PostgresOperatorShiftService } from '../../apps/api/src/adapters/postgresql/operator-shift.service.js';
import { PostgresScanConfirmationService } from '../../apps/api/src/adapters/postgresql/scan-confirmation.service.js';

const tenantId = '00000000-0000-4000-8000-000000000001';
const organizationId = '11000000-0000-4000-8000-000000000001';
const siteId = '12000000-0000-4000-8000-000000000001';
const accessPointId = '13000000-0000-4000-8000-000000000001';

async function main(): Promise<void> {
  const pool = createPostgresPool({
    connectionString:
      process.env.PASSOS_DATABASE_URL ??
      'postgresql://passos_local:local_only_change_me@localhost:5432/passos',
  });
  const service = new PostgresScannerDeviceService(pool);
  const shifts = new PostgresOperatorShiftService(pool);
  const scans = new PostgresScanConfirmationService(pool);
  const tokens = new CredentialTokenService(
    [{ id: 'qualification-v1', secret: new Uint8Array(32).fill(7), state: 'active' }],
    'qualification-v1',
  );
  const actorId = randomUUID();
  const hardwareId = Buffer.from(randomUUID()).toString('base64url').padEnd(43, 'a').slice(0, 43);
  let enrollmentId: string | undefined;
  let deviceId: string | undefined;
  let assignmentId: string | undefined;
  let shiftId: string | undefined;
  let receivingAssignmentId: string | undefined;
  let receivingShiftId: string | undefined;
  try {
    const now = new Date().toISOString();
    const authority = {
      tenantId,
      actorId,
      permissions: ['*'],
      siteIds: ['*'],
      stepUpAt: now,
    };
    const issued = await service.issue(authority, { now });
    enrollmentId = issued.enrollment.id;
    const keys = generateKeyPairSync('ed25519');
    const publicKeyPem = keys.publicKey.export({ format: 'pem', type: 'spki' }).toString();
    await service.submit({
      code: issued.code,
      hardwareId,
      publicKeyPem,
      appVersion: '0.1.0',
      proofSignature: sign(
        null,
        Buffer.from(enrollmentStatement(issued.code, hardwareId, '0.1.0')),
        keys.privateKey,
      ).toString('base64url'),
      now,
    });
    const pending = await service.status({ code: issued.code, hardwareId });
    if (pending.status !== 'pending') throw new Error('PERSISTENCE_PENDING_STATUS_FAILED');
    const approved = await service.decide(authority, {
      enrollmentId,
      decision: 'approve',
      reason: 'Approved by persistence qualification.',
      assignment: {
        organizationId,
        siteId,
        accessPointIds: [accessPointId],
        directions: ['entry'],
      },
      minimumAppVersion: '0.1.0',
      offlineEligible: false,
      now,
    });
    if (approved.device === undefined) throw new Error('PERSISTENCE_APPROVAL_FAILED');
    deviceId = approved.device.id;
    const timestamp = new Date().toISOString();
    const proof = {
      tenantId,
      deviceId,
      accessPointId,
      direction: 'entry' as const,
      nonce: Buffer.from(randomUUID()).toString('base64url').slice(0, 32),
      timestamp,
      now: timestamp,
    };
    const signature = sign(null, Buffer.from(proofStatement(proof)), keys.privateKey).toString(
      'base64url',
    );
    await service.verifyDeviceProof({ ...proof, signature });
    let replayBlocked = false;
    try {
      await service.verifyDeviceProof({ ...proof, signature });
    } catch (error) {
      replayBlocked = error instanceof Error && error.message === 'DEVICE_PROOF_REPLAYED';
    }
    if (!replayBlocked) throw new Error('PERSISTENCE_REPLAY_GUARD_FAILED');
    const assignment = await shifts.createAssignment(authority, {
      operatorId: actorId,
      deviceIds: [deviceId],
      organizationId,
      siteId,
      accessPointIds: [accessPointId],
      directions: ['entry'],
      effectiveAt: new Date(Date.now() - 60_000).toISOString(),
      expiresAt: new Date(Date.now() + 60 * 60_000).toISOString(),
    });
    assignmentId = assignment.id;
    const shift = await shifts.start({
      session: {
        tenantId,
        operatorId: actorId,
        authenticatedAt: new Date(Date.now() - 5_000).toISOString(),
        expiresAt: new Date(Date.now() + 30 * 60_000).toISOString(),
        permissions: ['*'],
      },
      assignmentId,
      deviceId,
      context: {
        organizationId,
        siteId,
        accessPointId,
        direction: 'entry',
        networkState: 'online',
        queueDepth: 0,
      },
      now: new Date().toISOString(),
    });
    shiftId = shift.id;
    await shifts.assertActiveContext({
      tenantId,
      shiftId,
      deviceId,
      operatorId: actorId,
      accessPointId,
      direction: 'entry',
      now: new Date().toISOString(),
    });
    const receivingOperatorId = randomUUID();
    const receivingAssignment = await shifts.createAssignment(authority, {
      operatorId: receivingOperatorId,
      deviceIds: [deviceId],
      organizationId,
      siteId,
      accessPointIds: [accessPointId],
      directions: ['entry'],
      effectiveAt: new Date(Date.now() - 60_000).toISOString(),
      expiresAt: new Date(Date.now() + 60 * 60_000).toISOString(),
    });
    receivingAssignmentId = receivingAssignment.id;
    const handoff = await shifts.handoff({
      session: {
        tenantId,
        operatorId: receivingOperatorId,
        authenticatedAt: new Date(Date.now() - 5_000).toISOString(),
        expiresAt: new Date(Date.now() + 30 * 60_000).toISOString(),
        permissions: ['*'],
      },
      outgoingShiftId: shiftId,
      receivingAssignmentId,
      deviceId,
      context: {
        organizationId,
        siteId,
        accessPointId,
        direction: 'entry',
        networkState: 'online',
        queueDepth: 0,
      },
      now: new Date().toISOString(),
    });
    if (
      handoff.outgoing.status !== 'handed-off' ||
      handoff.receiving.priorShiftId !== shiftId ||
      handoff.outgoing.receivingShiftId !== handoff.receiving.id
    ) {
      throw new Error('PERSISTENCE_SHIFT_HANDOFF_FAILED');
    }
    receivingShiftId = handoff.receiving.id;
    const invitationId = randomUUID();
    const passId = randomUUID();
    const credentialId = randomUUID();
    const credential = tokens.generate(tenantId, 'credential');
    const validFrom = new Date(Date.now() - 60_000).toISOString();
    const validUntil = new Date(Date.now() + 60 * 60_000).toISOString();
    await pool.query(
      `INSERT INTO invitations
        (id,tenant_id,organization_id,host_identity_id,visitor_identity_id,site_id,
         access_point_id,valid_from,valid_until,purpose,status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'qualification','authorized')`,
      [
        invitationId,
        tenantId,
        organizationId,
        '14000000-0000-4000-8000-000000000004',
        '14000000-0000-4000-8000-000000000008',
        siteId,
        accessPointId,
        validFrom,
        validUntil,
      ],
    );
    const passClient = await pool.connect();
    try {
      await passClient.query('BEGIN');
      await passClient.query(
        `INSERT INTO passes
          (id,tenant_id,organization_id,invitation_id,visitor_identity_id,site_id,
           access_point_id,template_version,valid_from,valid_until,directions,status,
           usage_limit,usage_count,active_credential_id,created_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,'visitor-pass-v1',$8,$9,
                 ARRAY['entry','exit'],'active',2,0,$10,now())`,
        [
          passId,
          tenantId,
          organizationId,
          invitationId,
          '14000000-0000-4000-8000-000000000008',
          siteId,
          accessPointId,
          validFrom,
          validUntil,
          credentialId,
        ],
      );
      await passClient.query(
        `INSERT INTO qr_credentials
          (id,tenant_id,pass_id,credential_version,lookup_digest,key_profile_id,
           valid_from,valid_until,status,usage_limit,usage_count,issued_at)
         VALUES ($1,$2,$3,1,$4,$5,$6,$7,'active',2,0,now())`,
        [
          credentialId,
          tenantId,
          passId,
          credential.lookupDigest,
          credential.keyProfileId,
          validFrom,
          validUntil,
        ],
      );
      await passClient.query('COMMIT');
    } catch (error) {
      await passClient.query('ROLLBACK');
      throw error;
    } finally {
      passClient.release();
    }
    const scannerContext = {
      tenantId,
      organizationId,
      siteId,
      accessPointId,
      direction: 'entry' as const,
      deviceId,
      operatorId: receivingOperatorId,
      operatorShiftId: receivingShiftId,
    };
    const scan = await scans.validate(tokens, scannerContext, {
      presentation: credential.token,
      clientAttemptId: randomUUID(),
      capturedAt: new Date().toISOString(),
      correlationId: randomUUID(),
    });
    if (scan.outcome !== 'ALLOW' || !scan.confirmationRequired) {
      throw new Error('PERSISTENCE_SCAN_DECISION_FAILED');
    }
    const confirmation = await scans.confirm(scannerContext, {
      decisionId: scan.decisionId,
      action: 'ENTRY',
      clientConfirmationId: randomUUID(),
      confirmedAt: new Date().toISOString(),
      correlationId: randomUUID(),
    });
    if (confirmation.result !== 'MOVEMENT_RECORDED') {
      throw new Error('PERSISTENCE_CONFIRMATION_FAILED');
    }
    await shifts.end({
      tenantId,
      shiftId: receivingShiftId,
      actorId: receivingOperatorId,
      permissions: ['*'],
      force: false,
      reason: 'Qualification complete.',
      scanCount: 0,
      movementCount: 0,
      now: new Date().toISOString(),
    });
    await service.revoke(authority, {
      deviceId,
      reason: 'Qualification cleanup revocation.',
      now: new Date().toISOString(),
    });
    process.stdout.write(
      `${JSON.stringify({
        persisted: true,
        proofVerified: true,
        replayBlocked: true,
        assignmentPersisted: true,
        shiftPersisted: true,
        handoffPersisted: true,
        scanPersisted: true,
        confirmationPersisted: true,
      })}\n`,
    );
  } finally {
    if (enrollmentId !== undefined) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        if (shiftId !== undefined) {
          await client.query(`DELETE FROM operator_shifts WHERE id=$1`, [shiftId]);
        }
        if (receivingShiftId !== undefined) {
          await client.query(`DELETE FROM operator_shifts WHERE id=$1`, [receivingShiftId]);
        }
        if (assignmentId !== undefined) {
          await client.query(`DELETE FROM scanner_operator_assignments WHERE id=$1`, [
            assignmentId,
          ]);
        }
        if (receivingAssignmentId !== undefined) {
          await client.query(`DELETE FROM scanner_operator_assignments WHERE id=$1`, [
            receivingAssignmentId,
          ]);
        }
        if (deviceId !== undefined) {
          await client.query(`DELETE FROM device_proof_nonces WHERE device_id=$1`, [deviceId]);
        }
        await client.query(`DELETE FROM device_enrollments WHERE id=$1`, [enrollmentId]);
        if (deviceId !== undefined) {
          await client.query(`DELETE FROM scanner_devices WHERE id=$1`, [deviceId]);
        }
        await client.query(
          `DELETE FROM outbox_events
           WHERE payload->>'targetId' = ANY($1::text[])`,
          [
            [
              enrollmentId,
              deviceId,
              assignmentId,
              receivingAssignmentId,
              shiftId,
              receivingShiftId,
            ].filter((value): value is string => value !== undefined),
          ],
        );
        await client.query(
          `DELETE FROM audit_events
           WHERE target = ANY($1::text[])`,
          [
            [enrollmentId, deviceId, assignmentId, receivingAssignmentId, shiftId, receivingShiftId]
              .filter((value): value is string => value !== undefined)
              .map((value) => `scanner-device:${value}`),
          ],
        );
        await client.query('COMMIT');
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      } finally {
        client.release();
      }
    }
    await pool.end();
  }
}

void main();
