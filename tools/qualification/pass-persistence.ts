import {
  createDecipheriv,
  createHash,
  createPublicKey,
  diffieHellman,
  generateKeyPairSync,
  hkdfSync,
  randomUUID,
  sign,
  type KeyObject,
} from 'node:crypto';

import { Pool } from 'pg';

import { PostgresInvitationService } from '../../apps/api/src/adapters/postgresql/invitation.service.js';
import { PostgresDirectoryService } from '../../apps/api/src/adapters/postgresql/directory.service.js';
import { PostgresNotificationService } from '../../apps/api/src/adapters/postgresql/notification.service.js';
import { PostgresOperationalReadService } from '../../apps/api/src/adapters/postgresql/operational-read.service.js';
import { PostgresPassService } from '../../apps/api/src/adapters/postgresql/pass.service.js';
import { PostgresReportingService } from '../../apps/api/src/adapters/postgresql/reporting.service.js';
import { PostgresConfigurationService } from '../../apps/api/src/adapters/postgresql/configuration.service.js';
import { PostgresOfflineService } from '../../apps/api/src/adapters/postgresql/offline.service.js';
import { PostgresOperatorShiftService } from '../../apps/api/src/adapters/postgresql/operator-shift.service.js';
import { PostgresScannerDeviceService } from '../../apps/api/src/adapters/postgresql/scanner-device.service.js';
import { OfflineSigningProvider } from '../../apps/api/src/adapters/credentials/offline-signing.provider.js';
import { runMigrations } from '../../apps/api/src/migrations/run-migrations.js';
import {
  PostgresPassDeliveryWorker,
  type DurableNotificationProvider,
} from '../../apps/workers/src/notifications/postgres-pass-delivery.worker.js';
import { CredentialTokenService } from '../../packages/application/src/credentials/credential-token.service.js';

const baseUrl =
  process.env.PASSOS_DATABASE_URL ??
  'postgresql://passos_local:local_only_change_me@localhost:5432/passos';
const parsed = new URL(baseUrl);
const databaseName = `passos_qualification_${randomUUID().replaceAll('-', '')}`;
if (!/^passos_qualification_[a-f0-9]{32}$/u.test(databaseName)) {
  throw new Error('QUALIFICATION_DATABASE_NAME_INVALID');
}
const adminUrl = new URL(parsed);
adminUrl.pathname = '/postgres';
const qualificationUrl = new URL(parsed);
qualificationUrl.pathname = `/${databaseName}`;

const tenantId = '00000000-0000-4000-8000-000000000001';
const organizationId = '11000000-0000-4000-8000-000000000001';
const siteId = '12000000-0000-4000-8000-000000000001';
const accessPointId = '13000000-0000-4000-8000-000000000001';
const hostIdentityId = '14000000-0000-4000-8000-000000000001';

async function main(): Promise<void> {
  const admin = new Pool({ connectionString: adminUrl.toString(), max: 1 });
  let pool: Pool | undefined;
  try {
    await admin.query(`CREATE DATABASE "${databaseName}"`);
    pool = new Pool({ connectionString: qualificationUrl.toString(), max: 4 });
    await runMigrations(pool, 'pass-persistence-qualification', 'qualification');
    await seedInvitationScope(pool);

    const profileId = 'qualification-online-v1';
    const tokens = new CredentialTokenService(
      [
        {
          id: profileId,
          secret: createHash('sha256').update('qualification-credential-key').digest(),
          state: 'active',
        },
      ],
      profileId,
    );
    const invitations = new PostgresInvitationService(pool);
    const authority = {
      tenantId,
      actorId: '16000000-0000-4000-8000-000000000001',
      permissions: ['*'],
      organizationIds: [],
    };
    const directory = new PostgresDirectoryService(pool);
    const clientSetup = await directory.setupClient(authority, {
      clientReference: 'qualification-client',
      clientName: 'Qualification Client',
      siteReference: 'main-site',
      siteName: 'Main Site',
      gateReference: 'main-gate',
      gateName: 'Main Gate',
      hostName: 'Qualification Client Host',
      hostEmail: 'host@example.invalid',
      timezone: 'Africa/Cairo',
    });
    const clientSetupEvidence = await pool.query<{ complete: boolean }>(
      `SELECT (
         EXISTS(SELECT 1 FROM organizations WHERE tenant_id=$1 AND id=$2)
         AND EXISTS(SELECT 1 FROM sites WHERE tenant_id=$1 AND id=$3)
         AND EXISTS(SELECT 1 FROM access_points WHERE tenant_id=$1 AND id=$4)
         AND EXISTS(SELECT 1 FROM relationships
           WHERE tenant_id=$1 AND identity_id=$5 AND type_code='AUTHORIZED_HOST')
       ) complete`,
      [
        tenantId,
        clientSetup.organizationId,
        clientSetup.siteId,
        clientSetup.accessPointId,
        clientSetup.hostIdentityId,
      ],
    );
    if (clientSetupEvidence.rows[0]?.complete !== true) {
      throw new Error('CLIENT_SETUP_PERSISTENCE_FAILED');
    }
    const draftInput = {
      organizationId,
      hostIdentityId,
      visitor: {
        displayName: 'Qualification Visitor',
        email: 'visitor@example.invalid',
      },
      siteId,
      accessPointId,
      validFrom: new Date(Date.now() - 60_000).toISOString(),
      validUntil: new Date(Date.now() + 3_600_000).toISOString(),
      purpose: 'Qualification visit',
      details: {},
      idempotencyKey: 'qualification-invitation-create-0001',
      correlationId: 'qualification-invitation-create',
    };
    const draft = await invitations.createDraft(authority, draftInput);
    const repeatedDraft = await invitations.createDraft(authority, draftInput);
    if (draft.id !== repeatedDraft.id || draft.status !== 'draft') {
      throw new Error('INVITATION_CREATE_NOT_IDEMPOTENT');
    }
    const submitted = await invitations.submit(authority, {
      invitationId: draft.id,
      expectedVersion: draft.version,
      idempotencyKey: 'qualification-invitation-submit-0001',
      correlationId: 'qualification-invitation-submit',
    });
    if (submitted.status !== 'authorized') {
      throw new Error('INVITATION_AUTHORIZATION_FAILED');
    }
    const passes = new PostgresPassService(pool);
    const input = {
      tenantId,
      invitationId: submitted.id,
      idempotencyKey: 'qualification-pass-issue-0001',
      actorId: 'qualification-owner',
      correlationId: 'qualification-pass-correlation',
    };
    const first = await passes.issue(tokens, input);
    const repeated = await passes.issue(tokens, input);
    if (
      first.pass.id !== repeated.pass.id ||
      first.publicLinkToken !== repeated.publicLinkToken ||
      first.credentialPresentation !== repeated.credentialPresentation
    ) {
      throw new Error('PASS_ISSUE_NOT_IDEMPOTENT');
    }
    const opened = await passes.openPublicPass({
      linkToken: first.publicLinkToken,
      clientKey: 'qualification-client',
      locale: 'en',
    });
    if (opened.passId !== first.pass.id || opened.qrUsable !== true) {
      throw new Error('PUBLIC_PASS_OPEN_FAILED');
    }
    const acknowledgment = await passes.acknowledge({
      linkToken: first.publicLinkToken,
      acknowledgmentVersion: opened.acknowledgmentVersion,
      locale: 'en',
    });
    if (acknowledgment.passId !== first.pass.id) {
      throw new Error('PUBLIC_PASS_ACKNOWLEDGMENT_FAILED');
    }
    const offline = await qualifyOffline(
      pool,
      authority,
      first.credentialPresentation,
      first.pass.id,
    );
    const failingProvider: DurableNotificationProvider = {
      send: () => Promise.reject(new Error('QUALIFICATION_PROVIDER_FAILURE')),
    };
    const failingWorker = new PostgresPassDeliveryWorker(pool, failingProvider, 'passos:');
    if (!(await failingWorker.processNext())) {
      throw new Error('PASS_DELIVERY_FAILURE_PATH_NOT_EXECUTED');
    }
    const notificationService = new PostgresNotificationService(pool);
    const failed = await notificationService.list(authority, first.pass.id);
    if (failed[0]?.status !== 'failed' || failed[0].attempts !== 1) {
      throw new Error('PASS_DELIVERY_FAILURE_NOT_PERSISTED');
    }
    const retried = await notificationService.retry(authority, {
      notificationId: failed[0].id,
      idempotencyKey: 'qualification-notification-retry-0001',
      correlationId: 'qualification-notification-retry',
    });
    if (retried.status !== 'pending' || retried.attempts !== 1) {
      throw new Error('PASS_DELIVERY_RETRY_NOT_QUEUED');
    }
    let deliveredUrl = '';
    const provider: DurableNotificationProvider = {
      send: (delivery) => {
        deliveredUrl = delivery.secureUrl;
        return Promise.resolve({ providerReference: 'qualification-provider-reference' });
      },
    };
    const deliveryWorker = new PostgresPassDeliveryWorker(pool, provider, 'passos:');
    if (!(await deliveryWorker.processNext()) || !deliveredUrl.includes(first.publicLinkToken)) {
      throw new Error('PASS_DELIVERY_WORKER_FAILED');
    }
    const reissued = await passes.replaceCredential(tokens, authority, {
      passId: first.pass.id,
      idempotencyKey: 'qualification-pass-reissue-0001',
      correlationId: 'qualification-pass-reissue',
    });
    const repeatedReissue = await passes.replaceCredential(tokens, authority, {
      passId: first.pass.id,
      idempotencyKey: 'qualification-pass-reissue-0001',
      correlationId: 'qualification-pass-reissue',
    });
    if (
      reissued.pass.version < 2 ||
      reissued.credential.credentialVersion !== 2 ||
      repeatedReissue.pass.version !== reissued.pass.version ||
      repeatedReissue.credentialPresentation !== reissued.credentialPresentation ||
      !(await deliveryWorker.processNext())
    ) {
      throw new Error('PASS_CREDENTIAL_REISSUE_FAILED');
    }
    const rescheduled = await passes.reschedule(authority, {
      passId: first.pass.id,
      expectedVersion: reissued.pass.version,
      validFrom: new Date(Date.now() - 30_000).toISOString(),
      validUntil: new Date(Date.now() + 7_200_000).toISOString(),
      siteId,
      accessPointId,
      reason: 'Qualification reschedule',
      idempotencyKey: 'qualification-pass-reschedule-0001',
      correlationId: 'qualification-pass-reschedule',
    });
    const repeatedReschedule = await passes.reschedule(authority, {
      passId: first.pass.id,
      expectedVersion: reissued.pass.version,
      validFrom: new Date(Date.now() - 30_000).toISOString(),
      validUntil: new Date(Date.now() + 7_200_000).toISOString(),
      siteId,
      accessPointId,
      reason: 'Qualification reschedule',
      idempotencyKey: 'qualification-pass-reschedule-0001',
      correlationId: 'qualification-pass-reschedule',
    });
    if (
      rescheduled.version !== reissued.pass.version + 1 ||
      repeatedReschedule.version !== rescheduled.version
    ) {
      throw new Error('PASS_RESCHEDULE_NOT_IDEMPOTENT');
    }
    const revoked = await passes.revoke(authority, {
      passId: first.pass.id,
      expectedVersion: rescheduled.version,
      reason: 'Qualification revocation',
      idempotencyKey: 'qualification-pass-revoke-0001',
      correlationId: 'qualification-pass-revoke',
    });
    const repeatedRevoke = await passes.revoke(authority, {
      passId: first.pass.id,
      expectedVersion: rescheduled.version,
      reason: 'Qualification revocation',
      idempotencyKey: 'qualification-pass-revoke-0001',
      correlationId: 'qualification-pass-revoke',
    });
    const history = await passes.history(authority, first.pass.id);
    if (
      revoked.status !== 'revoked' ||
      repeatedRevoke.version !== rescheduled.version + 1 ||
      !history.some((entry) => entry.action === 'pass.rescheduled') ||
      !history.some((entry) => entry.action === 'pass.revoked')
    ) {
      throw new Error('PASS_LIFECYCLE_CHANGE_FAILED');
    }
    const operations = new PostgresOperationalReadService(pool);
    const persistentAudit = await operations.audit(
      { tenantId, permissions: ['*'], organizationIds: ['*'] },
      { from: draftInput.validFrom, to: new Date(Date.now() + 60_000).toISOString() },
    );
    const persistentMovements = await operations.movements(
      { tenantId, permissions: ['*'], organizationIds: ['*'] },
      { from: draftInput.validFrom, to: new Date(Date.now() + 60_000).toISOString() },
    );
    if (persistentAudit.items.length === 0 || persistentMovements.items.length !== 1) {
      throw new Error('OPERATIONAL_READ_PERSISTENCE_FAILED');
    }
    const reporting = new PostgresReportingService(pool);
    const reportAuthority = {
      tenantId,
      actorId: authority.actorId,
      permissions: ['*'],
      organizationIds: ['*'],
      stepUpAt: new Date().toISOString(),
    };
    const reportFilter = {
      reportType: 'access-operations',
      siteIds: [siteId],
      from: draftInput.validFrom,
      to: new Date(Date.now() + 60_000).toISOString(),
      timezone: 'Africa/Cairo',
    };
    const report = await reporting.report(reportAuthority, reportFilter);
    const exportJob = await reporting.requestExport(reportAuthority, {
      ...reportFilter,
      correlationId: 'qualification-report-export',
    });
    if (report.metrics.length !== 6 || report.items.length !== 4 || exportJob.status !== 'queued') {
      throw new Error('REPORTING_PERSISTENCE_FAILED');
    }

    const evidence = await pool.query<{
      pass_count: string;
      operation_count: string;
      acknowledgment_count: string;
      notification_count: string;
      audit_count: string;
      outbox_count: string;
      plaintext_count: string;
      consumed_count: string;
    }>(
      `SELECT
        (SELECT count(*)::text FROM passes WHERE tenant_id=$1) pass_count,
        (SELECT count(*)::text FROM pass_issue_operations WHERE tenant_id=$1) operation_count,
        (SELECT count(*)::text FROM pass_acknowledgments WHERE tenant_id=$1)
          acknowledgment_count,
        (SELECT count(*)::text FROM notification_intents WHERE tenant_id=$1
          AND status='delivered') notification_count,
        (SELECT count(*)::text FROM audit_events WHERE tenant_id=$1
          AND action='pass.issued') audit_count,
        (SELECT count(*)::text FROM outbox_events WHERE tenant_id=$1
          AND event_name='pass.issued') outbox_count,
        (SELECT count(*)::text FROM delivery_secrets
          WHERE ciphertext LIKE '%' || $2 || '%'
             OR ciphertext LIKE '%' || $3 || '%') plaintext_count,
        (SELECT count(*)::text FROM delivery_secrets
          WHERE tenant_id=$1 AND consumed_at IS NOT NULL) consumed_count`,
      [tenantId, first.publicLinkToken, first.credentialPresentation],
    );
    const row = evidence.rows[0];
    if (
      row?.pass_count !== '1' ||
      row.operation_count !== '2' ||
      row.acknowledgment_count !== '1' ||
      row.notification_count !== '2' ||
      row.audit_count !== '1' ||
      row.outbox_count !== '1' ||
      row.plaintext_count !== '0' ||
      row.consumed_count !== '2'
    ) {
      throw new Error('PASS_PERSISTENCE_EVIDENCE_INCOMPLETE');
    }
    process.stdout.write(
      `${JSON.stringify({
        result: 'PASS',
        issued: true,
        clientSetupPersisted: true,
        invitationPersisted: true,
        invitationIdempotent: true,
        idempotent: true,
        publicOpen: true,
        acknowledged: true,
        notificationQueued: true,
        notificationDelivered: true,
        providerFailureRecovered: true,
        credentialReissuePersisted: true,
        reschedulePersisted: true,
        revokePersisted: true,
        lifecycleHistoryPersisted: true,
        deliverySecretsEncrypted: true,
        auditPersisted: true,
        outboxPersisted: true,
        operationalReadsPersisted: true,
        reportingPersisted: true,
        offlineBundlePublished: offline.bundlePublished,
        offlineProjectionEncrypted: offline.projectionEncrypted,
        offlineDecisionSynchronized: offline.decisionSynchronized,
        offlineMovementPersisted: offline.movementPersisted,
        offlineIncidentPersisted: offline.incidentPersisted,
      })}\n`,
    );
  } finally {
    if (pool !== undefined) await pool.end();
    await admin.query(
      `SELECT pg_terminate_backend(pid) FROM pg_stat_activity
       WHERE datname=$1 AND pid<>pg_backend_pid()`,
      [databaseName],
    );
    await admin.query(`DROP DATABASE IF EXISTS "${databaseName}"`);
    await admin.end();
  }
}

async function qualifyOffline(
  pool: Pool,
  ownerAuthority: {
    tenantId: string;
    actorId: string;
    permissions: string[];
    organizationIds: string[];
  },
  presentation: string,
  passId: string,
) {
  const actorId = '16000000-0000-4000-8000-000000000002';
  const devices = new PostgresScannerDeviceService(pool);
  const shifts = new PostgresOperatorShiftService(pool);
  const configuration = new PostgresConfigurationService(pool);
  const now = new Date().toISOString();
  const deviceAuthority = {
    tenantId,
    actorId: ownerAuthority.actorId,
    permissions: ['*'],
    siteIds: ['*'],
    stepUpAt: now,
  };
  const enrollment = await devices.issue(deviceAuthority, { now });
  const signingKeys = generateKeyPairSync('ed25519');
  const encryptionKeys = generateKeyPairSync('x25519');
  const publicKeyPem = signingKeys.publicKey.export({ format: 'pem', type: 'spki' }).toString();
  const encryptionPublicDer = encryptionKeys.publicKey.export({
    format: 'der',
    type: 'spki',
  });
  const encryptionPublicKey = encryptionPublicDer.subarray(-32).toString('base64url');
  const hardwareId = createHash('sha256')
    .update('offline-qualification-device')
    .digest('base64url');
  const statement = ['enroll', enrollment.code, hardwareId, '0.1.0', encryptionPublicKey].join(
    '\u0000',
  );
  await devices.submit({
    code: enrollment.code,
    hardwareId,
    publicKeyPem,
    encryptionPublicKey,
    appVersion: '0.1.0',
    proofSignature: sign(null, Buffer.from(statement), signingKeys.privateKey).toString(
      'base64url',
    ),
    now,
  });
  const approved = await devices.decide(deviceAuthority, {
    enrollmentId: enrollment.enrollment.id,
    decision: 'approve',
    reason: 'Offline persistence qualification approval.',
    assignment: {
      organizationId,
      siteId,
      accessPointIds: [accessPointId],
      directions: ['entry'],
    },
    minimumAppVersion: '0.1.0',
    offlineEligible: true,
    now,
  });
  const deviceId = approved.device?.id;
  if (deviceId === undefined || approved.device?.offlineEligible !== true) {
    throw new Error('OFFLINE_DEVICE_ENROLLMENT_FAILED');
  }
  const assignment = await shifts.createAssignment(deviceAuthority, {
    operatorId: actorId,
    deviceIds: [deviceId],
    organizationId,
    siteId,
    accessPointIds: [accessPointId],
    directions: ['entry'],
    effectiveAt: new Date(Date.now() - 60_000).toISOString(),
    expiresAt: new Date(Date.now() + 3_600_000).toISOString(),
  });
  const shift = await shifts.start({
    session: {
      tenantId,
      operatorId: actorId,
      authenticatedAt: new Date(Date.now() - 5_000).toISOString(),
      expiresAt: new Date(Date.now() + 3_600_000).toISOString(),
      permissions: ['*'],
    },
    assignmentId: assignment.id,
    deviceId,
    context: {
      organizationId,
      siteId,
      accessPointId,
      direction: 'entry',
      networkState: 'online',
      queueDepth: 0,
    },
    now,
  });
  const configurationDraft = await configuration.createDraft(
    {
      tenantId,
      actorId: ownerAuthority.actorId,
      permissions: ['*'],
      organizationIds: ['*'],
    },
    {
      scope: { kind: 'organization', id: organizationId },
      schemaId: 'pilot-access',
      schemaVersion: 1,
      payload: { mfaRequired: true, auditEnabled: true },
      expectedParentVersion: 0,
      correlationId: 'offline-qualification-configuration',
    },
  );
  await configuration.publish(
    {
      tenantId,
      actorId: ownerAuthority.actorId,
      permissions: ['*'],
      organizationIds: ['*'],
    },
    configurationDraft.id,
    'offline-qualification-configuration-publish',
  );
  const service = new PostgresOfflineService(pool, new OfflineSigningProvider());
  const bundle = await service.current(tenantId, actorId, deviceId);
  const projection = decryptOfflineProjection(
    bundle.encryptedProjection,
    bundle.id,
    encryptionKeys.privateKey,
  );
  const lookupDigest = createHash('sha256').update(presentation).digest('base64url');
  if (
    !projection.credentials.some(
      (credential: { lookupDigest: string }) => credential.lookupDigest === lookupDigest,
    )
  ) {
    throw new Error('OFFLINE_PROJECTION_CREDENTIAL_MISSING');
  }
  const scanAttemptId = randomUUID();
  const decisionId = randomUUID();
  const confirmationId = randomUUID();
  const incidentId = randomUUID();
  const capturedAt = new Date().toISOString();
  const decisionPayload = {
    schemaVersion: 1,
    scanAttemptId,
    decisionId,
    clientAttemptId: `offline-attempt:${randomUUID()}`,
    organizationId,
    siteId,
    accessPointId,
    operatorId: actorId,
    operatorShiftId: shift.id,
    direction: 'entry',
    lookupDigest,
    outcome: 'ALLOW',
    reasonCode: 'OFFLINE_ACCESS_ALLOWED',
    confirmationRequired: true,
    policyVersionId: bundle.policyVersionId,
    configurationVersionId: bundle.configurationVersionId,
    capturedAt,
  } as const;
  const confirmationPayload = {
    schemaVersion: 1,
    decisionId,
    confirmationId,
    clientConfirmationId: `offline:${confirmationId}`,
    action: 'ENTRY',
    organizationId,
    siteId,
    accessPointId,
    operatorId: actorId,
    operatorShiftId: shift.id,
    direction: 'entry',
    confirmedAt: new Date().toISOString(),
  } as const;
  const incidentPayload = {
    schemaVersion: 1,
    incidentId,
    decisionId,
    organizationId,
    siteId,
    accessPointId,
    direction: 'entry',
    operatorId: actorId,
    operatorShiftId: shift.id,
    category: 'scan-review',
    severity: 'medium',
    summary: 'Offline qualification incident captured for staff follow-up.',
    evidence: [
      {
        id: randomUUID(),
        kind: 'decision',
        reference: `offline:${decisionId}`,
        capturedAt,
      },
    ],
    createdAt: capturedAt,
  } as const;
  const result = await service.sync({
    tenantId,
    actorId,
    deviceId,
    batchId: `offline-batch:${randomUUID()}`,
    correlationId: 'offline-qualification-sync',
    events: [
      offlineEvent(tenantId, deviceId, bundle.id, 1, 'decision', decisionPayload),
      offlineEvent(tenantId, deviceId, bundle.id, 2, 'confirmation', confirmationPayload),
      offlineEvent(tenantId, deviceId, bundle.id, 3, 'incident', incidentPayload),
    ],
  });
  const movement = await pool.query<{ network_mode: string; pass_id: string }>(
    `SELECT network_mode,pass_id FROM movements
     WHERE tenant_id=$1 AND decision_id=$2`,
    [tenantId, decisionId],
  );
  const incident = await pool.query<{ id: string }>(
    `SELECT id FROM incidents WHERE tenant_id=$1 AND id=$2`,
    [tenantId, incidentId],
  );
  return {
    bundlePublished: bundle.status === 'published',
    projectionEncrypted: !bundle.encryptedProjection.includes(lookupDigest),
    decisionSynchronized: result.session.result === 'accepted',
    movementPersisted:
      movement.rows[0]?.network_mode === 'offline' && movement.rows[0]?.pass_id === passId,
    incidentPersisted: incident.rows[0]?.id === incidentId,
  };
}

function offlineEvent(
  scopedTenantId: string,
  deviceId: string,
  bundleId: string,
  localSequence: number,
  eventType: 'decision' | 'confirmation' | 'incident',
  payload: Readonly<Record<string, unknown>>,
) {
  const localId = `${eventType}_${randomUUID()}`;
  return {
    localId,
    idempotencyKey: `offline:${randomUUID()}`,
    tenantId: scopedTenantId,
    deviceId,
    bundleId,
    localSequence,
    deviceOccurredAt: new Date().toISOString(),
    monotonicMilliseconds: localSequence,
    eventType,
    payloadHash: createHash('sha256').update(JSON.stringify(payload)).digest('hex'),
    payload,
  };
}

function decryptOfflineProjection(
  encodedEnvelope: string,
  bundleId: string,
  privateKey: KeyObject,
) {
  const envelope = JSON.parse(Buffer.from(encodedEnvelope, 'base64url').toString('utf8')) as {
    ephemeralPublicKey: string;
    iv: string;
    ciphertext: string;
    tag: string;
  };
  const publicKey = createPublicKey({
    key: Buffer.concat([
      Buffer.from('302a300506032b656e032100', 'hex'),
      Buffer.from(envelope.ephemeralPublicKey, 'base64url'),
    ]),
    format: 'der',
    type: 'spki',
  });
  const shared = diffieHellman({ privateKey, publicKey });
  const key = Buffer.from(
    hkdfSync(
      'sha256',
      shared,
      createHash('sha256').update(bundleId).digest(),
      Buffer.from('passos-offline-projection-v1'),
      32,
    ),
  );
  const decipher = createDecipheriv('aes-256-gcm', key, Buffer.from(envelope.iv, 'base64url'));
  decipher.setAuthTag(Buffer.from(envelope.tag, 'base64url'));
  return JSON.parse(
    Buffer.concat([
      decipher.update(Buffer.from(envelope.ciphertext, 'base64url')),
      decipher.final(),
    ]).toString('utf8'),
  ) as { credentials: { lookupDigest: string }[] };
}

async function seedInvitationScope(pool: Pool): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(
      `INSERT INTO tenants (id,reference,name,lifecycle)
       VALUES ($1,'qualification-tenant','Qualification Tenant','active')`,
      [tenantId],
    );
    await client.query(
      `INSERT INTO organizations
       (id,tenant_id,reference,name,timezone,languages,lifecycle,readiness)
       VALUES ($1,$2,'qualification-org','Qualification Organization',
               'Africa/Cairo',ARRAY['en','ar'],'active','ready')`,
      [organizationId, tenantId],
    );
    await client.query(
      `INSERT INTO sites
       (id,tenant_id,organization_id,reference,name,timezone,lifecycle)
       VALUES ($1,$2,$3,'qualification-site','Qualification Site',
               'Africa/Cairo','active')`,
      [siteId, tenantId, organizationId],
    );
    await client.query(
      `INSERT INTO access_points
       (id,tenant_id,site_id,reference,name,directions,lifecycle)
       VALUES ($1,$2,$3,'qualification-gate','Qualification Gate',
               ARRAY['entry','exit'],'active')`,
      [accessPointId, tenantId, siteId],
    );
    await client.query(
      `INSERT INTO identities
       (id,tenant_id,kind,display_name,contact,contact_classification,
        account_required,lifecycle)
       VALUES ($1,$2,'person','Qualification Host','{}'::jsonb,
               'confidential',true,'active')`,
      [hostIdentityId, tenantId],
    );
    await client.query(
      `INSERT INTO relationships
        (id,tenant_id,organization_id,identity_id,type_code,site_ids,
         verification,valid_from,lifecycle)
       VALUES ($1,$2,$3,$4,'AUTHORIZED_HOST',ARRAY[$5::uuid],
               'qualification',now()-interval '1 minute','active')`,
      ['15000000-0000-4000-8000-000000000001', tenantId, organizationId, hostIdentityId, siteId],
    );
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

void main();
