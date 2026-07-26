import { BadRequestException, ForbiddenException, Inject, Injectable } from '@nestjs/common';
import type { OfflineSyncEvent } from '@passos/domain';
import {
  createCipheriv,
  createHash,
  createPublicKey,
  diffieHellman,
  generateKeyPairSync,
  hkdfSync,
  randomBytes,
  randomUUID,
} from 'node:crypto';
import type { Pool, PoolClient, QueryResultRow } from 'pg';

import { POSTGRES_POOL } from '../../platform/authentication/authentication.constants.js';
import { OfflineSigningProvider } from '../credentials/offline-signing.provider.js';

interface BundleRow extends QueryResultRow {
  id: string;
  tenant_id: string;
  organization_id: string;
  site_id: string;
  access_point_id: string;
  device_id: string;
  direction: 'entry' | 'exit';
  schema_version: number;
  bundle_version: string;
  policy_version_id: string;
  configuration_version_id: string;
  risk_tier: 'low';
  issued_at: Date;
  expires_at: Date;
  content_hash: string;
  signature_profile_id: string;
  signature: string;
  encryption_profile_id: 'platform-keystore-aes-256-gcm-v1';
  encrypted_projection: Buffer;
  signed_payload: Buffer | null;
  status: 'published' | 'revoked' | 'expired';
  revoked_at: Date | null;
  revocation_reason: string | null;
}

interface SessionRow extends QueryResultRow {
  id: string;
  tenant_id: string;
  device_id: string;
  batch_id: string;
  first_sequence: string;
  last_sequence: string;
  started_at: Date;
  completed_at: Date;
  result: 'accepted' | 'conflict';
}

interface ReceiptRow extends QueryResultRow {
  id: string;
  tenant_id: string;
  device_id: string;
  local_id: string;
  local_sequence: string;
  device_occurred_at: Date;
  server_received_at: Date;
  result: 'accepted' | 'conflict';
  event_type: OfflineSyncEvent['eventType'] | null;
  payload_hash: string | null;
  payload: Readonly<Record<string, unknown>> | null;
}

interface ConflictRow extends QueryResultRow {
  id: string;
  tenant_id: string;
  device_id: string;
  local_id: string;
  conflict_type: 'server-state-changed';
  severity: 'high';
  reconciliation_reference: string;
  detected_at: Date;
  resolution: 'pending';
}

@Injectable()
export class PostgresOfflineService {
  constructor(
    @Inject(POSTGRES_POOL) private readonly pool: Pool,
    @Inject(OfflineSigningProvider)
    private readonly signing: OfflineSigningProvider,
  ) {}

  async current(tenantId: string, actorId: string, deviceId: string) {
    let bundle = await one<BundleRow>(
      this.pool,
      `SELECT bundle.*
       FROM offline_bundles bundle
       JOIN scanner_devices device
         ON device.tenant_id=bundle.tenant_id AND device.id=bundle.device_id
       JOIN operator_shifts shift
         ON shift.tenant_id=bundle.tenant_id AND shift.device_id=bundle.device_id
        AND shift.operator_id=$2 AND shift.organization_id=bundle.organization_id
        AND shift.site_id=bundle.site_id AND shift.access_point_id=bundle.access_point_id
        AND shift.direction=bundle.direction AND shift.status='active'
        AND shift.session_expires_at>now()
       WHERE bundle.tenant_id=$1 AND bundle.device_id=$3
         AND bundle.status='published' AND bundle.expires_at>now()
         AND bundle.signed_payload IS NOT NULL
         AND device.lifecycle='approved' AND device.offline_eligible=true
       ORDER BY bundle.bundle_version DESC
       LIMIT 1`,
      [tenantId, actorId, deviceId],
    );
    bundle ??= await this.publishCurrent(tenantId, actorId, deviceId);
    return bundleFrom(bundle);
  }

  private async publishCurrent(
    tenantId: string,
    actorId: string,
    deviceId: string,
  ): Promise<BundleRow> {
    return this.transaction(async (client) => {
      await client.query(`SELECT pg_advisory_xact_lock(hashtextextended($1,0))`, [
        `${tenantId}:${deviceId}:offline-bundle`,
      ]);
      const context = await one<{
        organization_id: string;
        site_id: string;
        access_point_id: string;
        direction: 'entry' | 'exit';
        encryption_public_key: string;
        configuration_version_id: string;
      }>(
        client,
        `SELECT shift.organization_id,shift.site_id,shift.access_point_id,shift.direction,
                device.encryption_public_key,
                configuration.id::text configuration_version_id
         FROM operator_shifts shift
         JOIN scanner_devices device
           ON device.tenant_id=shift.tenant_id AND device.id=shift.device_id
         JOIN LATERAL (
           SELECT id FROM configuration_versions
           WHERE tenant_id=shift.tenant_id AND status='published'
             AND ((scope_kind='organization' AND scope_id=shift.organization_id)
               OR (scope_kind='tenant' AND scope_id=shift.tenant_id))
           ORDER BY (scope_kind='organization') DESC,published_at DESC
           LIMIT 1
         ) configuration ON true
         WHERE shift.tenant_id=$1 AND shift.device_id=$2 AND shift.operator_id=$3
           AND shift.status='active' AND shift.session_expires_at>now()
           AND device.lifecycle='approved' AND device.health_state='healthy'
           AND device.offline_eligible=true AND device.encryption_public_key IS NOT NULL
         LIMIT 1`,
        [tenantId, deviceId, actorId],
      );
      if (context === undefined) throw new Error('OFFLINE_BUNDLE_NOT_AVAILABLE');
      const existing = await one<BundleRow>(
        client,
        `SELECT * FROM offline_bundles
         WHERE tenant_id=$1 AND device_id=$2 AND status='published' AND expires_at>now()
           AND signed_payload IS NOT NULL
         ORDER BY bundle_version DESC LIMIT 1`,
        [tenantId, deviceId],
      );
      if (existing !== undefined) return existing;
      const credentialResult = await client.query<{
        lookup_digest: string;
        status: 'active';
        directions: ('entry' | 'exit')[];
        valid_from: Date;
        valid_until: Date;
        usage_remaining: number;
      }>(
        `SELECT credential.global_lookup_digest lookup_digest,credential.status,
                pass.directions,credential.valid_from,credential.valid_until,
                GREATEST(0,credential.usage_limit-credential.usage_count) usage_remaining
         FROM qr_credentials credential
         JOIN passes pass
           ON pass.tenant_id=credential.tenant_id AND pass.id=credential.pass_id
         WHERE credential.tenant_id=$1
           AND pass.organization_id=$2 AND pass.site_id=$3
           AND (pass.access_point_id IS NULL OR pass.access_point_id=$4)
           AND $5=ANY(pass.directions)
           AND credential.status='active'
           AND credential.valid_from<=now() AND credential.valid_until>now()
           AND credential.usage_count<credential.usage_limit
           AND credential.global_lookup_digest IS NOT NULL
           AND pass.status IN ('active','not-yet-valid')
         ORDER BY credential.id`,
        [
          tenantId,
          context.organization_id,
          context.site_id,
          context.access_point_id,
          context.direction,
        ],
      );
      const bundleId = randomUUID();
      const version = await one<{ next_version: string }>(
        client,
        `SELECT (COALESCE(max(bundle_version),0)+1)::text next_version
         FROM offline_bundles WHERE tenant_id=$1 AND device_id=$2`,
        [tenantId, deviceId],
      );
      const bundleVersion = Number(version?.next_version ?? '1');
      const issuedAt = new Date();
      const expiresAt = new Date(issuedAt.getTime() + 15 * 60_000);
      const projection = {
        schemaVersion: 1,
        bundleId,
        issuedAt: issuedAt.toISOString(),
        expiresAt: expiresAt.toISOString(),
        credentials: credentialResult.rows.map((row) => ({
          lookupDigest: row.lookup_digest,
          status: row.status,
          directions: row.directions,
          validFrom: row.valid_from.toISOString(),
          validUntil: row.valid_until.toISOString(),
          usageRemaining: row.usage_remaining,
        })),
        reasonTaxonomy: [
          'OFFLINE_ACCESS_ALLOWED',
          'OFFLINE_CREDENTIAL_UNAVAILABLE',
          'OFFLINE_CREDENTIAL_REVOKED',
          'OFFLINE_DIRECTION_NOT_ALLOWED',
        ],
      };
      const encryptedProjection = encryptProjection(
        context.encryption_public_key,
        bundleId,
        projection,
      );
      const payload = {
        id: bundleId,
        tenantId,
        organizationId: context.organization_id,
        siteId: context.site_id,
        accessPointId: context.access_point_id,
        deviceId,
        direction: context.direction,
        schemaVersion: 1,
        bundleVersion,
        policyVersionId: `configuration:${context.configuration_version_id}`,
        configurationVersionId: context.configuration_version_id,
        riskTier: 'low' as const,
        issuedAt: issuedAt.toISOString(),
        expiresAt: expiresAt.toISOString(),
        encryptionProfileId: 'platform-keystore-aes-256-gcm-v1' as const,
        encryptedProjection,
      };
      const signedPayload = Buffer.from(JSON.stringify(payload));
      const contentHash = createHash('sha256').update(signedPayload).digest('hex');
      const signature = this.signing.sign(signedPayload);
      const row = await one<BundleRow>(
        client,
        `INSERT INTO offline_bundles
          (id,tenant_id,organization_id,site_id,access_point_id,device_id,direction,
           schema_version,bundle_version,policy_version_id,configuration_version_id,
           risk_tier,issued_at,expires_at,content_hash,signature_profile_id,signature,
           encryption_profile_id,encrypted_projection,signed_payload,status)
         VALUES ($1,$2,$3,$4,$5,$6,$7,1,$8,$9,$10,'low',$11,$12,$13,$14,$15,
                 'platform-keystore-aes-256-gcm-v1',$16,$17,'published')
         RETURNING *`,
        [
          bundleId,
          tenantId,
          context.organization_id,
          context.site_id,
          context.access_point_id,
          deviceId,
          context.direction,
          bundleVersion,
          payload.policyVersionId,
          context.configuration_version_id,
          issuedAt,
          expiresAt,
          contentHash,
          this.signing.profileId,
          signature,
          Buffer.from(encryptedProjection, 'base64url'),
          signedPayload,
        ],
      );
      if (row === undefined) throw new Error('OFFLINE_BUNDLE_PUBLICATION_FAILED');
      await client.query(
        `INSERT INTO audit_events
          (tenant_id,actor_id,effective_authority,scope,source,action,target,reason,
           correlation_id,outcome,occurred_at,recorded_at)
         VALUES ($1,$2,'scanner:operate',$3,'api','offline.bundle.published',$4,
                 'active-shift-offline-eligibility',$5,'success',$6,$6)`,
        [
          tenantId,
          actorId,
          `device:${deviceId}`,
          `offline-bundle:${bundleId}`,
          randomUUID(),
          issuedAt,
        ],
      );
      return row;
    });
  }

  async bundleContext(tenantId: string, actorId: string, deviceId: string, bundleId: string) {
    const row = await one<BundleRow>(
      this.pool,
      `SELECT bundle.*
       FROM offline_bundles bundle
       JOIN operator_shifts shift
         ON shift.tenant_id=bundle.tenant_id AND shift.device_id=bundle.device_id
        AND shift.operator_id=$2 AND shift.organization_id=bundle.organization_id
        AND shift.site_id=bundle.site_id AND shift.access_point_id=bundle.access_point_id
        AND shift.direction=bundle.direction
       WHERE bundle.tenant_id=$1 AND bundle.device_id=$3 AND bundle.id=$4`,
      [tenantId, actorId, deviceId, bundleId],
    );
    if (row === undefined) throw new ForbiddenException('OFFLINE_CONTEXT_NOT_AUTHORIZED');
    return {
      accessPointId: row.access_point_id,
      direction: row.direction,
    };
  }

  async sync(input: {
    tenantId: string;
    actorId: string;
    deviceId: string;
    batchId: string;
    events: readonly OfflineSyncEvent[];
    correlationId: string;
  }) {
    validateEvents(input);
    return this.transaction(async (client) => {
      const duplicate = await one<SessionRow>(
        client,
        `SELECT * FROM offline_sync_sessions
         WHERE tenant_id=$1 AND device_id=$2 AND batch_id=$3`,
        [input.tenantId, input.deviceId, input.batchId],
      );
      if (duplicate !== undefined) return loadResult(client, duplicate);
      const bundleId = input.events[0]?.bundleId;
      if (bundleId === undefined) throw new BadRequestException('OFFLINE_BUNDLE_REQUIRED');
      const bundle = await one<BundleRow>(
        client,
        `SELECT bundle.*
         FROM offline_bundles bundle
         JOIN operator_shifts shift
           ON shift.tenant_id=bundle.tenant_id AND shift.device_id=bundle.device_id
          AND shift.operator_id=$3 AND shift.organization_id=bundle.organization_id
          AND shift.site_id=bundle.site_id AND shift.access_point_id=bundle.access_point_id
          AND shift.direction=bundle.direction
         WHERE bundle.tenant_id=$1 AND bundle.device_id=$2 AND bundle.id=$4
         FOR UPDATE OF bundle`,
        [input.tenantId, input.deviceId, input.actorId, bundleId],
      );
      if (bundle === undefined) throw new ForbiddenException('OFFLINE_CONTEXT_NOT_AUTHORIZED');
      const serverConflict =
        bundle.status !== 'published' ||
        bundle.expires_at.getTime() <= Date.now() ||
        (await hasOfflineEventConflict(client, bundle, input.events));
      const now = new Date();
      const sessionId = randomUUID();
      const result = serverConflict ? 'conflict' : 'accepted';
      await client.query(
        `INSERT INTO offline_sync_sessions
          (id,tenant_id,device_id,batch_id,first_sequence,last_sequence,event_count,
           started_at,completed_at,result)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$8,$9)`,
        [
          sessionId,
          input.tenantId,
          input.deviceId,
          input.batchId,
          input.events[0]?.localSequence,
          input.events.at(-1)?.localSequence,
          input.events.length,
          now.toISOString(),
          result,
        ],
      );
      const receipts: ReturnType<typeof receiptFrom>[] = [];
      const conflicts: ReturnType<typeof conflictFrom>[] = [];
      for (const event of input.events) {
        const receiptId = randomUUID();
        const receipt = await one<ReceiptRow>(
          client,
          `INSERT INTO offline_sync_receipts
            (id,tenant_id,session_id,device_id,local_id,local_sequence,
             device_occurred_at,server_received_at,result,event_type,payload_hash,payload)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12::jsonb)
           RETURNING *`,
          [
            receiptId,
            input.tenantId,
            sessionId,
            input.deviceId,
            event.localId,
            event.localSequence,
            event.deviceOccurredAt,
            now.toISOString(),
            result,
            event.eventType,
            event.payloadHash,
            JSON.stringify(event.payload ?? {}),
          ],
        );
        if (receipt === undefined) throw new Error('OFFLINE_RECEIPT_FAILED');
        receipts.push(receiptFrom(receipt));
        if (!serverConflict) {
          await materializeOfflineEvent(client, bundle, event, input.correlationId);
        }
        if (serverConflict) {
          const reconciliationId = randomUUID();
          await client.query(
            `INSERT INTO reconciliation_cases
              (id,tenant_id,organization_id,site_id,discrepancy_type,status,
               severity,detected_at,freshness_at,version)
             VALUES ($1,$2,$3,$4,'late-offline-sync','open','high',$5,$5,1)`,
            [
              reconciliationId,
              input.tenantId,
              bundle.organization_id,
              bundle.site_id,
              now.toISOString(),
            ],
          );
          const conflict = await one<ConflictRow>(
            client,
            `INSERT INTO offline_sync_conflicts
              (id,tenant_id,session_id,receipt_id,device_id,local_id,conflict_type,
               severity,reconciliation_reference,detected_at,resolution)
             VALUES ($1,$2,$3,$4,$5,$6,'server-state-changed','high',$7,$8,'pending')
             RETURNING *`,
            [
              randomUUID(),
              input.tenantId,
              sessionId,
              receiptId,
              input.deviceId,
              event.localId,
              `reconciliation:${reconciliationId}`,
              now.toISOString(),
            ],
          );
          if (conflict === undefined) throw new Error('OFFLINE_CONFLICT_FAILED');
          conflicts.push(conflictFrom(conflict));
        }
      }
      await recordEvidence(client, input, sessionId, result, now.toISOString());
      return {
        session: sessionFrom({
          id: sessionId,
          tenant_id: input.tenantId,
          device_id: input.deviceId,
          batch_id: input.batchId,
          first_sequence: String(input.events[0]?.localSequence),
          last_sequence: String(input.events.at(-1)?.localSequence),
          started_at: now,
          completed_at: now,
          result,
        }),
        receipts,
        conflicts,
      };
    });
  }

  private async transaction<T>(work: (client: PoolClient) => Promise<T>): Promise<T> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const value = await work(client);
      await client.query('COMMIT');
      return value;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
}

function encryptProjection(
  devicePublicKey: string,
  bundleId: string,
  projection: Record<string, unknown>,
): string {
  const rawPublicKey = Buffer.from(devicePublicKey, 'base64url');
  if (rawPublicKey.length !== 32) throw new Error('DEVICE_ENCRYPTION_KEY_INVALID');
  const spkiPrefix = Buffer.from('302a300506032b656e032100', 'hex');
  const publicKey = createPublicKey({
    key: Buffer.concat([spkiPrefix, rawPublicKey]),
    format: 'der',
    type: 'spki',
  });
  const ephemeral = generateKeyPairSync('x25519');
  const shared = diffieHellman({ privateKey: ephemeral.privateKey, publicKey });
  const key = Buffer.from(
    hkdfSync(
      'sha256',
      shared,
      createHash('sha256').update(bundleId).digest(),
      Buffer.from('passos-offline-projection-v1'),
      32,
    ),
  );
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const ciphertext = Buffer.concat([
    cipher.update(JSON.stringify(projection), 'utf8'),
    cipher.final(),
  ]);
  const ephemeralDer = ephemeral.publicKey.export({ format: 'der', type: 'spki' });
  return Buffer.from(
    JSON.stringify({
      version: 1,
      ephemeralPublicKey: ephemeralDer.subarray(-32).toString('base64url'),
      iv: iv.toString('base64url'),
      ciphertext: ciphertext.toString('base64url'),
      tag: cipher.getAuthTag().toString('base64url'),
    }),
  ).toString('base64url');
}

function validateEvents(input: {
  tenantId: string;
  deviceId: string;
  events: readonly OfflineSyncEvent[];
}): void {
  if (input.events.length === 0 || input.events.length > 100) {
    throw new BadRequestException('OFFLINE_SYNC_BATCH_SIZE_INVALID');
  }
  const first = input.events[0];
  input.events.forEach((event, index) => {
    if (
      first === undefined ||
      event.tenantId !== input.tenantId ||
      event.deviceId !== input.deviceId ||
      event.bundleId !== first.bundleId ||
      event.localSequence !== first.localSequence + index ||
      !/^[A-Za-z0-9:_-]{8,128}$/u.test(event.localId) ||
      !/^[A-Za-z0-9:_-]{8,128}$/u.test(event.idempotencyKey) ||
      !/^[a-f0-9]{64}$/u.test(event.payloadHash) ||
      event.payload === undefined ||
      createHash('sha256').update(JSON.stringify(event.payload)).digest('hex') !==
        event.payloadHash ||
      !Number.isFinite(Date.parse(event.deviceOccurredAt)) ||
      !Number.isSafeInteger(event.monotonicMilliseconds) ||
      event.monotonicMilliseconds < 0
    ) {
      throw new BadRequestException('OFFLINE_SYNC_ORDER_OR_SCOPE_INVALID');
    }
  });
}

interface OfflineDecisionPayload {
  schemaVersion: 1;
  scanAttemptId: string;
  decisionId: string;
  clientAttemptId: string;
  organizationId: string;
  siteId: string;
  accessPointId: string;
  direction: 'entry' | 'exit';
  operatorId: string;
  operatorShiftId: string;
  lookupDigest: string;
  outcome: 'ALLOW' | 'DENY' | 'ERROR';
  reasonCode: string;
  confirmationRequired: boolean;
  policyVersionId: string;
  configurationVersionId: string;
  capturedAt: string;
}

interface OfflineConfirmationPayload {
  schemaVersion: 1;
  decisionId: string;
  confirmationId: string;
  clientConfirmationId: string;
  action: 'ENTRY' | 'EXIT' | 'CANCEL';
  organizationId: string;
  siteId: string;
  accessPointId: string;
  operatorId: string;
  operatorShiftId: string;
  direction: 'entry' | 'exit';
  confirmedAt: string;
}

interface OfflineIncidentPayload {
  schemaVersion: 1;
  incidentId: string;
  decisionId: string;
  organizationId: string;
  siteId: string;
  accessPointId: string;
  direction: 'entry' | 'exit';
  operatorId: string;
  operatorShiftId: string;
  category: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  summary: string;
  evidence: readonly {
    id: string;
    kind: string;
    reference: string;
    capturedAt: string;
  }[];
  createdAt: string;
}

interface OfflineCredentialRow extends QueryResultRow {
  credential_id: string;
  credential_lookup_digest: string;
  credential_status: string;
  credential_usage_count: number;
  credential_usage_limit: number;
  credential_valid_from: Date;
  credential_valid_until: Date;
  pass_id: string;
  visitor_identity_id: string;
  pass_status: string;
  pass_usage_count: number;
  pass_usage_limit: number;
  organization_id: string;
  site_id: string;
  access_point_id: string | null;
  directions: ('entry' | 'exit')[];
}

async function hasOfflineEventConflict(
  client: PoolClient,
  bundle: BundleRow,
  events: readonly OfflineSyncEvent[],
): Promise<boolean> {
  const allowedDecisions = new Set<string>();
  const recordedDecisions = new Set<string>();
  for (const event of events) {
    if (event.eventType === 'decision') {
      const payload = decisionPayload(event.payload);
      if (!payloadMatchesBundle(payload, bundle)) return true;
      const credential = await offlineCredential(client, bundle.tenant_id, payload.lookupDigest);
      const shouldAllow = credentialEligible(credential, bundle, payload.direction);
      if (
        (shouldAllow && payload.outcome !== 'ALLOW') ||
        (!shouldAllow && payload.outcome === 'ALLOW') ||
        payload.confirmationRequired !== shouldAllow
      ) {
        return true;
      }
      recordedDecisions.add(payload.decisionId);
      if (shouldAllow) allowedDecisions.add(payload.decisionId);
      continue;
    }
    if (event.eventType === 'confirmation') {
      const payload = confirmationPayload(event.payload);
      if (
        !payloadMatchesBundle(payload, bundle) ||
        !allowedDecisions.has(payload.decisionId) ||
        (payload.action !== 'CANCEL' &&
          payload.action !== (bundle.direction === 'entry' ? 'ENTRY' : 'EXIT'))
      ) {
        return true;
      }
      continue;
    }
    if (event.eventType === 'incident') {
      const payload = incidentPayload(event.payload);
      if (
        !payloadMatchesBundle(payload, bundle) ||
        !recordedDecisions.has(payload.decisionId) ||
        payload.operatorId.length === 0 ||
        payload.operatorShiftId.length === 0 ||
        payload.category.length === 0 ||
        payload.summary.length < 8 ||
        payload.summary.length > 500 ||
        payload.evidence.length > 20 ||
        payload.evidence.some(
          (item) =>
            item.id.length === 0 ||
            item.reference.length === 0 ||
            !Number.isFinite(Date.parse(item.capturedAt)),
        ) ||
        JSON.stringify(payload.evidence).toLowerCase().includes('presentation')
      ) {
        return true;
      }
      continue;
    }
    return true;
  }
  return false;
}

async function materializeOfflineEvent(
  client: PoolClient,
  bundle: BundleRow,
  event: OfflineSyncEvent,
  correlationId: string,
): Promise<void> {
  if (event.eventType === 'decision') {
    await materializeOfflineDecision(client, bundle, decisionPayload(event.payload), correlationId);
    return;
  }
  if (event.eventType === 'confirmation') {
    await materializeOfflineConfirmation(
      client,
      bundle,
      confirmationPayload(event.payload),
      correlationId,
    );
    return;
  }
  if (event.eventType === 'incident') {
    await materializeOfflineIncident(client, bundle, incidentPayload(event.payload));
  }
}

async function materializeOfflineIncident(
  client: PoolClient,
  bundle: BundleRow,
  payload: OfflineIncidentPayload,
): Promise<void> {
  const existing = await one(client, `SELECT 1 FROM incidents WHERE tenant_id=$1 AND id=$2`, [
    bundle.tenant_id,
    payload.incidentId,
  ]);
  if (existing !== undefined) return;
  const status = payload.severity === 'critical' ? 'escalated' : 'open';
  await client.query(
    `INSERT INTO incidents
      (id,tenant_id,organization_id,site_id,access_point_id,device_id,
       shift_id,operator_id,category,severity,summary,evidence,status,created_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12::jsonb,$13,$14)`,
    [
      payload.incidentId,
      bundle.tenant_id,
      bundle.organization_id,
      bundle.site_id,
      bundle.access_point_id,
      bundle.device_id,
      payload.operatorShiftId,
      payload.operatorId,
      payload.category,
      payload.severity,
      payload.summary,
      JSON.stringify(payload.evidence),
      status,
      payload.createdAt,
    ],
  );
  await client.query(
    `UPDATE operator_shifts
     SET unresolved_incident_references =
       array_append(unresolved_incident_references,$3),version=version+1
     WHERE tenant_id=$1 AND id=$2
       AND NOT ($3=ANY(unresolved_incident_references))`,
    [bundle.tenant_id, payload.operatorShiftId, payload.incidentId],
  );
}

async function materializeOfflineDecision(
  client: PoolClient,
  bundle: BundleRow,
  payload: OfflineDecisionPayload,
  correlationId: string,
): Promise<void> {
  const existing = await one(
    client,
    `SELECT 1 FROM access_decisions WHERE tenant_id=$1 AND id=$2`,
    [bundle.tenant_id, payload.decisionId],
  );
  if (existing !== undefined) return;
  const credential = await offlineCredential(client, bundle.tenant_id, payload.lookupDigest);
  const allow = payload.outcome === 'ALLOW' && credential !== undefined;
  const reservationId = allow ? randomUUID() : null;
  const expiresAt = new Date(Date.now() + 8 * 60 * 60_000);
  await client.query(
    `INSERT INTO scan_attempts
      (id,tenant_id,organization_id,site_id,access_point_id,direction,device_id,
       operator_id,operator_shift_id,client_attempt_id,capture_result,credential_id,
       credential_lookup_digest,network_mode,occurred_at,correlation_id)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,'offline',$14,$15)`,
    [
      payload.scanAttemptId,
      bundle.tenant_id,
      bundle.organization_id,
      bundle.site_id,
      bundle.access_point_id,
      bundle.direction,
      bundle.device_id,
      payload.operatorId,
      payload.operatorShiftId,
      payload.clientAttemptId,
      credential === undefined ? 'unknown' : 'resolved',
      credential?.credential_id ?? null,
      credential?.credential_lookup_digest ?? null,
      payload.capturedAt,
      correlationId,
    ],
  );
  await client.query(
    `INSERT INTO access_decisions
      (id,tenant_id,scan_attempt_id,outcome,reason_code,operator_message_key,
       policy_version_id,configuration_version_id,credential_id,pass_id,
       reservation_id,confirmation_required,expires_at,occurred_at,correlation_id)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)`,
    [
      payload.decisionId,
      bundle.tenant_id,
      payload.scanAttemptId,
      payload.outcome,
      payload.reasonCode,
      `scan.${payload.reasonCode.toLowerCase()}`,
      payload.policyVersionId,
      payload.configurationVersionId,
      credential?.credential_id ?? null,
      credential?.pass_id ?? null,
      reservationId,
      payload.confirmationRequired,
      expiresAt,
      payload.capturedAt,
      correlationId,
    ],
  );
  if (allow && credential !== undefined && reservationId !== null) {
    await client.query(
      `INSERT INTO credential_usage_reservations
        (id,tenant_id,credential_id,pass_id,scan_attempt_id,decision_id,
         amount,status,created_at,expires_at)
       VALUES ($1,$2,$3,$4,$5,$6,1,'reserved',now(),$7)`,
      [
        reservationId,
        bundle.tenant_id,
        credential.credential_id,
        credential.pass_id,
        payload.scanAttemptId,
        payload.decisionId,
        expiresAt,
      ],
    );
    await client.query(
      `INSERT INTO confirmation_opportunities
        (id,tenant_id,decision_id,reservation_id,pass_id,identity_id,
         organization_id,site_id,access_point_id,direction,permitted_actions,
         status,expires_at,created_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'pending',$12,now())`,
      [
        randomUUID(),
        bundle.tenant_id,
        payload.decisionId,
        reservationId,
        credential.pass_id,
        credential.visitor_identity_id,
        bundle.organization_id,
        bundle.site_id,
        bundle.access_point_id,
        bundle.direction,
        bundle.direction === 'entry' ? ['ENTRY', 'CANCEL'] : ['EXIT', 'CANCEL'],
        expiresAt,
      ],
    );
  }
}

async function materializeOfflineConfirmation(
  client: PoolClient,
  bundle: BundleRow,
  payload: OfflineConfirmationPayload,
  correlationId: string,
): Promise<void> {
  const duplicate = await one(client, `SELECT 1 FROM confirmations WHERE tenant_id=$1 AND id=$2`, [
    bundle.tenant_id,
    payload.confirmationId,
  ]);
  if (duplicate !== undefined) return;
  const opportunity = await one<{
    id: string;
    reservation_id: string;
    pass_id: string;
    status: string;
  }>(
    client,
    `SELECT id,reservation_id,pass_id,status FROM confirmation_opportunities
     WHERE tenant_id=$1 AND decision_id=$2 FOR UPDATE`,
    [bundle.tenant_id, payload.decisionId],
  );
  if (opportunity === undefined || opportunity.status !== 'pending') {
    throw new Error('OFFLINE_CONFIRMATION_OPPORTUNITY_NOT_AVAILABLE');
  }
  const credential = await one<OfflineCredentialRow>(
    client,
    `${offlineCredentialSelect}
     WHERE credential.tenant_id=$1 AND pass.id=$2
     FOR UPDATE OF credential,pass`,
    [bundle.tenant_id, opportunity.pass_id],
  );
  if (credential === undefined) throw new Error('OFFLINE_CONFIRMATION_PASS_NOT_AVAILABLE');
  const movement = payload.action === 'ENTRY' || payload.action === 'EXIT';
  const result = movement ? 'MOVEMENT_RECORDED' : 'RELEASED';
  const reasonCode =
    payload.action === 'ENTRY'
      ? 'OFFLINE_ENTRY_CONFIRMED'
      : payload.action === 'EXIT'
        ? 'OFFLINE_EXIT_CONFIRMED'
        : 'OFFLINE_CONFIRMATION_CANCELLED';
  await client.query(
    `INSERT INTO confirmations
      (id,tenant_id,opportunity_id,decision_id,device_id,operator_id,
       operator_shift_id,action,client_confirmation_id,result,reason_code,
       occurred_at,correlation_id)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
    [
      payload.confirmationId,
      bundle.tenant_id,
      opportunity.id,
      payload.decisionId,
      bundle.device_id,
      payload.operatorId,
      payload.operatorShiftId,
      payload.action,
      payload.clientConfirmationId,
      result,
      reasonCode,
      payload.confirmedAt,
      correlationId,
    ],
  );
  if (movement) {
    const movementId = randomUUID();
    const movementResult = await client.query<{ source_position: string }>(
      `INSERT INTO movements
        (id,tenant_id,organization_id,site_id,access_point_id,identity_id,
         pass_id,confirmation_id,decision_id,direction,occurred_at,device_id,
         operator_shift_id,network_mode,correlation_id)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,'offline',$14)
       RETURNING source_position::text`,
      [
        movementId,
        bundle.tenant_id,
        bundle.organization_id,
        bundle.site_id,
        bundle.access_point_id,
        credential.visitor_identity_id,
        credential.pass_id,
        payload.confirmationId,
        payload.decisionId,
        payload.action,
        payload.confirmedAt,
        bundle.device_id,
        payload.operatorShiftId,
        correlationId,
      ],
    );
    const delta = payload.action === 'ENTRY' ? 1 : -1;
    if (payload.action === 'ENTRY') {
      await client.query(
        `INSERT INTO open_entries
          (id,tenant_id,organization_id,site_id,access_point_id,identity_id,
           pass_id,entry_movement_id,opened_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
         ON CONFLICT (tenant_id,pass_id) DO NOTHING`,
        [
          randomUUID(),
          bundle.tenant_id,
          bundle.organization_id,
          bundle.site_id,
          bundle.access_point_id,
          credential.visitor_identity_id,
          credential.pass_id,
          movementId,
          payload.confirmedAt,
        ],
      );
    } else {
      await client.query(`DELETE FROM open_entries WHERE tenant_id=$1 AND pass_id=$2`, [
        bundle.tenant_id,
        credential.pass_id,
      ]);
    }
    await client.query(
      `INSERT INTO occupancy_projections
        (id,tenant_id,organization_id,site_id,access_point_id,count,
         source_movement_position,freshness_at,confidence,version)
       VALUES ($1,$2,$3,$4,$5,GREATEST(0,$6),$7,$8,'confirmed',1)
       ON CONFLICT (tenant_id,organization_id,site_id) DO UPDATE
       SET count=GREATEST(0,occupancy_projections.count+$6),
           access_point_id=excluded.access_point_id,
           source_movement_position=excluded.source_movement_position,
           freshness_at=excluded.freshness_at,confidence='confirmed',
           version=occupancy_projections.version+1`,
      [
        randomUUID(),
        bundle.tenant_id,
        bundle.organization_id,
        bundle.site_id,
        bundle.access_point_id,
        delta,
        movementResult.rows[0]?.source_position ?? '0',
        payload.confirmedAt,
      ],
    );
    await client.query(
      `UPDATE qr_credentials
       SET usage_count=usage_count+1,
           status=CASE WHEN usage_count+1>=usage_limit THEN 'fully-used' ELSE status END
       WHERE tenant_id=$1 AND id=$2`,
      [bundle.tenant_id, credential.credential_id],
    );
    await client.query(
      `UPDATE passes
       SET usage_count=usage_count+1,
           status=CASE WHEN usage_count+1>=usage_limit THEN 'fully-used' ELSE status END,
           version=version+1,updated_at=now()
       WHERE tenant_id=$1 AND id=$2`,
      [bundle.tenant_id, credential.pass_id],
    );
  }
  await client.query(
    `UPDATE credential_usage_reservations
     SET status=$3,updated_at=now(),version=version+1
     WHERE tenant_id=$1 AND id=$2`,
    [bundle.tenant_id, opportunity.reservation_id, movement ? 'confirmed' : 'released'],
  );
  await client.query(
    `UPDATE confirmation_opportunities
     SET status='completed',completed_at=now(),version=version+1
     WHERE tenant_id=$1 AND id=$2`,
    [bundle.tenant_id, opportunity.id],
  );
}

const offlineCredentialSelect = `
  SELECT credential.id credential_id,
         credential.lookup_digest credential_lookup_digest,
         credential.status credential_status,
         credential.usage_count credential_usage_count,
         credential.usage_limit credential_usage_limit,
         credential.valid_from credential_valid_from,
         credential.valid_until credential_valid_until,
         pass.id pass_id,pass.visitor_identity_id,pass.status pass_status,
         pass.usage_count pass_usage_count,pass.usage_limit pass_usage_limit,
         pass.organization_id,pass.site_id,pass.access_point_id,pass.directions
  FROM qr_credentials credential
  JOIN passes pass
    ON pass.tenant_id=credential.tenant_id AND pass.id=credential.pass_id`;

async function offlineCredential(
  client: PoolClient,
  tenantId: string,
  globalLookupDigest: string,
): Promise<OfflineCredentialRow | undefined> {
  return one<OfflineCredentialRow>(
    client,
    `${offlineCredentialSelect}
     WHERE credential.tenant_id=$1 AND credential.global_lookup_digest=$2
     FOR UPDATE OF credential,pass`,
    [tenantId, globalLookupDigest],
  );
}

function credentialEligible(
  credential: OfflineCredentialRow | undefined,
  bundle: BundleRow,
  direction: 'entry' | 'exit',
): boolean {
  const now = Date.now();
  return (
    credential !== undefined &&
    credential.credential_status === 'active' &&
    credential.pass_status === 'active' &&
    credential.credential_valid_from.getTime() <= now &&
    credential.credential_valid_until.getTime() > now &&
    credential.credential_usage_count < credential.credential_usage_limit &&
    credential.pass_usage_count < credential.pass_usage_limit &&
    credential.organization_id === bundle.organization_id &&
    credential.site_id === bundle.site_id &&
    (credential.access_point_id === null ||
      credential.access_point_id === bundle.access_point_id) &&
    credential.directions.includes(direction)
  );
}

function decisionPayload(
  value: Readonly<Record<string, unknown>> | undefined,
): OfflineDecisionPayload {
  if (
    value?.schemaVersion !== 1 ||
    !uuid(value.scanAttemptId) ||
    !uuid(value.decisionId) ||
    typeof value.clientAttemptId !== 'string' ||
    value.clientAttemptId.length < 16 ||
    !uuid(value.organizationId) ||
    !uuid(value.siteId) ||
    !uuid(value.accessPointId) ||
    !uuid(value.operatorId) ||
    !uuid(value.operatorShiftId) ||
    (value.direction !== 'entry' && value.direction !== 'exit') ||
    typeof value.lookupDigest !== 'string' ||
    !/^[A-Za-z0-9_-]{43}$/u.test(value.lookupDigest) ||
    !['ALLOW', 'DENY', 'ERROR'].includes(String(value.outcome)) ||
    typeof value.reasonCode !== 'string' ||
    typeof value.confirmationRequired !== 'boolean' ||
    typeof value.policyVersionId !== 'string' ||
    typeof value.configurationVersionId !== 'string' ||
    typeof value.capturedAt !== 'string' ||
    !Number.isFinite(Date.parse(value.capturedAt))
  ) {
    throw new BadRequestException('OFFLINE_DECISION_PAYLOAD_INVALID');
  }
  return value as unknown as OfflineDecisionPayload;
}

function confirmationPayload(
  value: Readonly<Record<string, unknown>> | undefined,
): OfflineConfirmationPayload {
  if (
    value?.schemaVersion !== 1 ||
    !uuid(value.decisionId) ||
    !uuid(value.confirmationId) ||
    typeof value.clientConfirmationId !== 'string' ||
    value.clientConfirmationId.length < 16 ||
    !['ENTRY', 'EXIT', 'CANCEL'].includes(String(value.action)) ||
    !uuid(value.organizationId) ||
    !uuid(value.siteId) ||
    !uuid(value.accessPointId) ||
    !uuid(value.operatorId) ||
    !uuid(value.operatorShiftId) ||
    (value.direction !== 'entry' && value.direction !== 'exit') ||
    typeof value.confirmedAt !== 'string' ||
    !Number.isFinite(Date.parse(value.confirmedAt))
  ) {
    throw new BadRequestException('OFFLINE_CONFIRMATION_PAYLOAD_INVALID');
  }
  return value as unknown as OfflineConfirmationPayload;
}

function incidentPayload(
  value: Readonly<Record<string, unknown>> | undefined,
): OfflineIncidentPayload {
  if (
    value?.schemaVersion !== 1 ||
    !uuid(value.incidentId) ||
    !uuid(value.decisionId) ||
    !uuid(value.organizationId) ||
    !uuid(value.siteId) ||
    !uuid(value.accessPointId) ||
    (value.direction !== 'entry' && value.direction !== 'exit') ||
    !uuid(value.operatorId) ||
    !uuid(value.operatorShiftId) ||
    typeof value.category !== 'string' ||
    !['low', 'medium', 'high', 'critical'].includes(String(value.severity)) ||
    typeof value.summary !== 'string' ||
    !Array.isArray(value.evidence) ||
    typeof value.createdAt !== 'string' ||
    !Number.isFinite(Date.parse(value.createdAt))
  ) {
    throw new BadRequestException('OFFLINE_INCIDENT_PAYLOAD_INVALID');
  }
  return value as unknown as OfflineIncidentPayload;
}

function payloadMatchesBundle(
  payload: {
    organizationId: string;
    siteId: string;
    accessPointId: string;
    direction: 'entry' | 'exit';
  },
  bundle: BundleRow,
): boolean {
  return (
    payload.organizationId === bundle.organization_id &&
    payload.siteId === bundle.site_id &&
    payload.accessPointId === bundle.access_point_id &&
    payload.direction === bundle.direction
  );
}

function uuid(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu.test(value)
  );
}

async function loadResult(client: PoolClient, session: SessionRow) {
  const [receiptResult, conflictResult] = await Promise.all([
    client.query<ReceiptRow>(
      `SELECT * FROM offline_sync_receipts
       WHERE tenant_id=$1 AND session_id=$2 ORDER BY local_sequence`,
      [session.tenant_id, session.id],
    ),
    client.query<ConflictRow>(
      `SELECT * FROM offline_sync_conflicts
       WHERE tenant_id=$1 AND session_id=$2 ORDER BY detected_at,id`,
      [session.tenant_id, session.id],
    ),
  ]);
  return {
    session: sessionFrom(session),
    receipts: receiptResult.rows.map(receiptFrom),
    conflicts: conflictResult.rows.map(conflictFrom),
  };
}

function bundleFrom(row: BundleRow) {
  if (row.signed_payload === null) throw new Error('OFFLINE_BUNDLE_UNSIGNED');
  return {
    id: row.id,
    tenantId: row.tenant_id,
    organizationId: row.organization_id,
    siteId: row.site_id,
    accessPointId: row.access_point_id,
    deviceId: row.device_id,
    direction: row.direction,
    schemaVersion: row.schema_version,
    bundleVersion: Number(row.bundle_version),
    policyVersionId: row.policy_version_id,
    configurationVersionId: row.configuration_version_id,
    riskTier: row.risk_tier,
    issuedAt: row.issued_at.toISOString(),
    expiresAt: row.expires_at.toISOString(),
    contentHash: row.content_hash,
    signatureProfileId: row.signature_profile_id,
    signature: row.signature,
    encryptionProfileId: row.encryption_profile_id,
    encryptedProjection: row.encrypted_projection.toString('base64url'),
    signedPayload: row.signed_payload.toString('base64url'),
    status: row.status,
    ...(row.revoked_at === null ? {} : { revokedAt: row.revoked_at.toISOString() }),
    ...(row.revocation_reason === null ? {} : { revocationReason: row.revocation_reason }),
  };
}

function sessionFrom(row: SessionRow) {
  return {
    id: row.id,
    tenantId: row.tenant_id,
    deviceId: row.device_id,
    batchId: row.batch_id,
    firstSequence: Number(row.first_sequence),
    lastSequence: Number(row.last_sequence),
    startedAt: row.started_at.toISOString(),
    completedAt: row.completed_at.toISOString(),
    result: row.result,
  };
}

function receiptFrom(row: ReceiptRow) {
  return {
    id: row.id,
    tenantId: row.tenant_id,
    deviceId: row.device_id,
    localId: row.local_id,
    localSequence: Number(row.local_sequence),
    deviceOccurredAt: row.device_occurred_at.toISOString(),
    serverReceivedAt: row.server_received_at.toISOString(),
    result: row.result,
  };
}

function conflictFrom(row: ConflictRow) {
  return {
    id: row.id,
    tenantId: row.tenant_id,
    deviceId: row.device_id,
    localId: row.local_id,
    conflictType: row.conflict_type,
    severity: row.severity,
    reconciliationReference: row.reconciliation_reference,
    detectedAt: row.detected_at.toISOString(),
    resolution: row.resolution,
  };
}

async function recordEvidence(
  client: PoolClient,
  input: {
    tenantId: string;
    actorId: string;
    deviceId: string;
    correlationId: string;
  },
  sessionId: string,
  result: 'accepted' | 'conflict',
  occurredAt: string,
): Promise<void> {
  await client.query(
    `INSERT INTO audit_events
      (tenant_id,actor_id,effective_authority,scope,source,action,target,reason,
       correlation_id,outcome,occurred_at)
     VALUES ($1,$2,'scanner:operate',$3,'mobile','offline.sync.recorded',$4,$5,$6,$7,$8)`,
    [
      input.tenantId,
      input.actorId,
      `device:${input.deviceId}`,
      `offline-sync:${sessionId}`,
      result,
      input.correlationId,
      result === 'accepted' ? 'success' : 'failure',
      occurredAt,
    ],
  );
  await client.query(
    `INSERT INTO outbox_events
      (id,tenant_id,event_name,event_version,correlation_id,idempotency_key,
       occurred_at,payload)
     VALUES ($1,$2,'offline.sync.recorded',1,$3,$4,$5,$6::jsonb)`,
    [
      randomUUID(),
      input.tenantId,
      input.correlationId,
      `offline.sync.recorded:${sessionId}`,
      occurredAt,
      JSON.stringify({ sessionId, deviceId: input.deviceId, result }),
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
