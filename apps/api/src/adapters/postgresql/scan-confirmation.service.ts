import { Inject, Injectable } from '@nestjs/common';
import type { CredentialTokenService } from '@passos/application';
import { randomUUID } from 'node:crypto';
import type { Pool, PoolClient, QueryResultRow } from 'pg';

import { POSTGRES_POOL } from '../../platform/authentication/authentication.constants.js';

interface CredentialRow extends QueryResultRow {
  id: string;
  tenant_id: string;
  pass_id: string;
  lookup_digest: string;
  key_profile_id: string;
  status: string;
  usage_limit: number;
  usage_count: number;
  valid_from: Date;
  valid_until: Date;
}

interface PassRow extends QueryResultRow {
  id: string;
  tenant_id: string;
  organization_id: string;
  visitor_identity_id: string;
  site_id: string;
  access_point_id: string | null;
  valid_from: Date;
  valid_until: Date;
  directions: ('entry' | 'exit')[];
  status: string;
  usage_limit: number;
  usage_count: number;
}

interface DecisionRow extends QueryResultRow {
  id: string;
  scan_attempt_id: string;
  outcome: ScanEnvelope['outcome'];
  reason_code: string;
  operator_message_key: string;
  confirmation_required: boolean;
  expires_at: Date;
  correlation_id: string;
  policy_version_id: string;
}

interface OpportunityRow extends QueryResultRow {
  id: string;
  tenant_id: string;
  decision_id: string;
  reservation_id: string;
  pass_id: string;
  identity_id: string;
  organization_id: string;
  site_id: string;
  access_point_id: string;
  direction: 'entry' | 'exit';
  permitted_actions: ('ENTRY' | 'EXIT' | 'DID_NOT_ENTER' | 'CANCEL')[];
  status: string;
  expires_at: Date;
}

export interface VerifiedScannerContext {
  readonly tenantId: string;
  readonly organizationId: string;
  readonly siteId: string;
  readonly accessPointId: string;
  readonly direction: 'entry' | 'exit';
  readonly deviceId: string;
  readonly operatorId: string;
  readonly operatorShiftId: string;
}

export interface ScanEnvelope {
  readonly decisionId: string;
  readonly scanAttemptId: string;
  readonly outcome: 'ALLOW' | 'DENY' | 'REVIEW' | 'WARNING' | 'ERROR';
  readonly reasonCode: string;
  readonly operatorMessageKey: string;
  readonly confirmationRequired: boolean;
  readonly expiresAt: string;
  readonly correlationId: string;
  readonly policyVersionId: string;
}

@Injectable()
export class PostgresScanConfirmationService {
  constructor(@Inject(POSTGRES_POOL) private readonly pool: Pool) {}

  async validate(
    tokens: CredentialTokenService,
    context: VerifiedScannerContext,
    input: {
      presentation: string;
      clientAttemptId: string;
      capturedAt: string;
      correlationId: string;
    },
  ): Promise<ScanEnvelope> {
    return this.transaction(async (client) => {
      const duplicate = await one<DecisionRow>(
        client,
        `SELECT decision.* FROM access_decisions decision
         JOIN scan_attempts attempt
           ON attempt.tenant_id=decision.tenant_id
          AND attempt.id=decision.scan_attempt_id
         WHERE attempt.tenant_id=$1 AND attempt.client_attempt_id=$2`,
        [context.tenantId, input.clientAttemptId],
      );
      if (duplicate !== undefined) return decisionEnvelope(duplicate);
      const candidates = /^[A-Za-z0-9_-]{43,256}$/u.test(input.presentation)
        ? tokens.digestCandidates(context.tenantId, 'credential', input.presentation)
        : [];
      let credential: CredentialRow | undefined;
      for (const candidate of candidates) {
        credential = await one<CredentialRow>(
          client,
          `SELECT * FROM qr_credentials
           WHERE tenant_id=$1 AND key_profile_id=$2 AND lookup_digest=$3
           FOR UPDATE`,
          [context.tenantId, candidate.keyProfileId, candidate.lookupDigest],
        );
        if (credential !== undefined) break;
      }
      const pass =
        credential === undefined
          ? undefined
          : await one<PassRow>(
              client,
              `SELECT * FROM passes WHERE tenant_id=$1 AND id=$2 FOR UPDATE`,
              [context.tenantId, credential.pass_id],
            );
      await client.query(
        `UPDATE credential_usage_reservations
         SET status='expired',updated_at=now(),version=version+1
         WHERE tenant_id=$1 AND status='reserved' AND expires_at<=now()`,
        [context.tenantId],
      );
      const activeReservations =
        credential === undefined
          ? 0
          : Number(
              (
                await one<{ count: string }>(
                  client,
                  `SELECT count(*)::text count FROM credential_usage_reservations
                   WHERE tenant_id=$1 AND credential_id=$2
                     AND status='reserved' AND expires_at>now()`,
                  [context.tenantId, credential.id],
                )
              )?.count ?? '0',
            );
      const evaluation = evaluate(context, credential, pass, activeReservations);
      const attemptId = randomUUID();
      const decisionId = randomUUID();
      const reservationId =
        evaluation.confirmationRequired && credential !== undefined && pass !== undefined
          ? randomUUID()
          : undefined;
      const expiresAt = new Date(Date.now() + 30_000).toISOString();
      await client.query(
        `INSERT INTO scan_attempts
          (id,tenant_id,organization_id,site_id,access_point_id,direction,device_id,
           operator_id,operator_shift_id,client_attempt_id,capture_result,credential_id,
           credential_lookup_digest,network_mode,occurred_at,correlation_id)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,'online',$14,$15)`,
        [
          attemptId,
          context.tenantId,
          context.organizationId,
          context.siteId,
          context.accessPointId,
          context.direction,
          context.deviceId,
          context.operatorId,
          context.operatorShiftId,
          input.clientAttemptId,
          credential === undefined ? 'unknown' : 'resolved',
          credential?.id ?? null,
          credential?.lookup_digest ?? null,
          input.capturedAt,
          input.correlationId,
        ],
      );
      await client.query(
        `INSERT INTO access_decisions
          (id,tenant_id,scan_attempt_id,outcome,reason_code,operator_message_key,
           policy_version_id,configuration_version_id,credential_id,pass_id,
           reservation_id,confirmation_required,expires_at,occurred_at,correlation_id)
         VALUES ($1,$2,$3,$4,$5,$6,'visitor-pass-v1','r1-core-v1',$7,$8,$9,$10,$11,$12,$13)`,
        [
          decisionId,
          context.tenantId,
          attemptId,
          evaluation.outcome,
          evaluation.reasonCode,
          `scan.${evaluation.reasonCode.toLowerCase()}`,
          credential?.id ?? null,
          pass?.id ?? null,
          reservationId ?? null,
          evaluation.confirmationRequired,
          expiresAt,
          input.capturedAt,
          input.correlationId,
        ],
      );
      if (reservationId !== undefined && credential !== undefined && pass !== undefined) {
        await client.query(
          `INSERT INTO credential_usage_reservations
            (id,tenant_id,credential_id,pass_id,scan_attempt_id,decision_id,
             amount,status,created_at,expires_at)
           VALUES ($1,$2,$3,$4,$5,$6,1,'reserved',now(),$7)`,
          [
            reservationId,
            context.tenantId,
            credential.id,
            pass.id,
            attemptId,
            decisionId,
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
            context.tenantId,
            decisionId,
            reservationId,
            pass.id,
            pass.visitor_identity_id,
            context.organizationId,
            context.siteId,
            context.accessPointId,
            context.direction,
            context.direction === 'entry'
              ? ['ENTRY', 'DID_NOT_ENTER', 'CANCEL']
              : ['EXIT', 'CANCEL'],
            expiresAt,
          ],
        );
      }
      await evidence(client, {
        context,
        action: 'scan.decision.recorded',
        target: `access-decision:${decisionId}`,
        reason: evaluation.reasonCode,
        correlationId: input.correlationId,
        occurredAt: input.capturedAt,
        outcome: evaluation.outcome === 'ERROR' ? 'failure' : 'success',
      });
      return {
        decisionId,
        scanAttemptId: attemptId,
        outcome: evaluation.outcome,
        reasonCode: evaluation.reasonCode,
        operatorMessageKey: `scan.${evaluation.reasonCode.toLowerCase()}`,
        confirmationRequired: evaluation.confirmationRequired,
        expiresAt,
        correlationId: input.correlationId,
        policyVersionId: 'visitor-pass-v1',
      };
    });
  }

  async confirm(
    context: VerifiedScannerContext,
    input: {
      decisionId: string;
      action: 'ENTRY' | 'EXIT' | 'DID_NOT_ENTER' | 'CANCEL';
      clientConfirmationId: string;
      confirmedAt: string;
      correlationId: string;
    },
  ): Promise<{
    confirmationId: string;
    result: 'MOVEMENT_RECORDED' | 'RELEASED' | 'BLOCKED';
    reasonCode: string;
  }> {
    return this.transaction(async (client) => {
      const duplicate = await one<{
        id: string;
        result: 'MOVEMENT_RECORDED' | 'RELEASED' | 'BLOCKED';
        reason_code: string;
        decision_id: string;
      }>(
        client,
        `SELECT id,result,reason_code,decision_id FROM confirmations
         WHERE tenant_id=$1 AND client_confirmation_id=$2`,
        [context.tenantId, input.clientConfirmationId],
      );
      if (duplicate !== undefined) {
        if (duplicate.decision_id !== input.decisionId) {
          throw new Error('IDEMPOTENCY_KEY_REUSED');
        }
        return {
          confirmationId: duplicate.id,
          result: duplicate.result,
          reasonCode: duplicate.reason_code,
        };
      }
      const opportunity = await one<OpportunityRow>(
        client,
        `SELECT * FROM confirmation_opportunities
         WHERE tenant_id=$1 AND decision_id=$2 FOR UPDATE`,
        [context.tenantId, input.decisionId],
      );
      if (opportunity === undefined) throw new Error('CONFIRMATION_OPPORTUNITY_NOT_AVAILABLE');
      if (opportunity.status !== 'pending' || opportunity.expires_at.getTime() <= Date.now()) {
        throw new Error('CONFIRMATION_OPPORTUNITY_EXPIRED');
      }
      const expected = opportunity.direction === 'entry' ? 'ENTRY' : 'EXIT';
      if (
        opportunity.access_point_id !== context.accessPointId ||
        opportunity.direction !== context.direction ||
        !opportunity.permitted_actions.includes(input.action) ||
        ((input.action === 'ENTRY' || input.action === 'EXIT') && input.action !== expected)
      ) {
        throw new Error('CONFIRMATION_DIRECTION_MISMATCH');
      }
      const pass = await one<PassRow>(
        client,
        `SELECT * FROM passes WHERE tenant_id=$1 AND id=$2 FOR UPDATE`,
        [context.tenantId, opportunity.pass_id],
      );
      const movement =
        (input.action === 'ENTRY' || input.action === 'EXIT') && pass?.status === 'active';
      const result =
        pass?.status !== 'active'
          ? ('BLOCKED' as const)
          : movement
            ? ('MOVEMENT_RECORDED' as const)
            : ('RELEASED' as const);
      const reasonCode =
        pass?.status !== 'active'
          ? 'PASS_REVOKED'
          : input.action === 'ENTRY'
            ? 'ENTRY_CONFIRMED'
            : input.action === 'EXIT'
              ? 'EXIT_CONFIRMED'
              : input.action === 'DID_NOT_ENTER'
                ? 'DID_NOT_ENTER_RECORDED'
                : 'CONFIRMATION_CANCELLED';
      const confirmationId = randomUUID();
      await client.query(
        `INSERT INTO confirmations
          (id,tenant_id,opportunity_id,decision_id,device_id,operator_id,
           operator_shift_id,action,client_confirmation_id,result,reason_code,
           occurred_at,correlation_id)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
        [
          confirmationId,
          context.tenantId,
          opportunity.id,
          input.decisionId,
          context.deviceId,
          context.operatorId,
          context.operatorShiftId,
          input.action,
          input.clientConfirmationId,
          result,
          reasonCode,
          input.confirmedAt,
          input.correlationId,
        ],
      );
      if (movement && pass !== undefined) {
        const movementId = randomUUID();
        await client.query(
          `INSERT INTO movements
            (id,tenant_id,organization_id,site_id,access_point_id,identity_id,
             pass_id,confirmation_id,decision_id,direction,occurred_at,device_id,
             operator_shift_id,network_mode,correlation_id)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,'online',$14)`,
          [
            movementId,
            context.tenantId,
            context.organizationId,
            context.siteId,
            context.accessPointId,
            pass.visitor_identity_id,
            pass.id,
            confirmationId,
            input.decisionId,
            input.action,
            input.confirmedAt,
            context.deviceId,
            context.operatorShiftId,
            input.correlationId,
          ],
        );
        await applyMovementProjection(
          client,
          context,
          pass,
          input.action as 'ENTRY' | 'EXIT',
          movementId,
        );
        await client.query(
          `UPDATE qr_credentials
           SET usage_count=usage_count+1,
               status=CASE WHEN usage_count+1>=usage_limit THEN 'fully-used' ELSE status END
           WHERE tenant_id=$1 AND id=(
             SELECT credential_id FROM access_decisions
             WHERE tenant_id=$1 AND id=$2
           )`,
          [context.tenantId, input.decisionId],
        );
        await client.query(
          `UPDATE passes
           SET usage_count=usage_count+1,
               status=CASE WHEN usage_count+1>=usage_limit THEN 'fully-used' ELSE status END,
               version=version+1,updated_at=now()
           WHERE tenant_id=$1 AND id=$2`,
          [context.tenantId, pass.id],
        );
      }
      await client.query(
        `UPDATE credential_usage_reservations
         SET status=$3,updated_at=now(),version=version+1
         WHERE tenant_id=$1 AND id=$2`,
        [context.tenantId, opportunity.reservation_id, movement ? 'confirmed' : 'released'],
      );
      await client.query(
        `UPDATE confirmation_opportunities
         SET status=$3,completed_at=now(),version=version+1
         WHERE tenant_id=$1 AND id=$2`,
        [context.tenantId, opportunity.id, result === 'BLOCKED' ? 'blocked' : 'completed'],
      );
      await evidence(client, {
        context,
        action: 'confirmation.recorded',
        target: `confirmation:${confirmationId}`,
        reason: reasonCode,
        correlationId: input.correlationId,
        occurredAt: input.confirmedAt,
        outcome: result === 'BLOCKED' ? 'denied' : 'success',
      });
      return { confirmationId, result, reasonCode };
    });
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

function evaluate(
  context: VerifiedScannerContext,
  credential: CredentialRow | undefined,
  pass: PassRow | undefined,
  activeReservations: number,
): {
  outcome: ScanEnvelope['outcome'];
  reasonCode: string;
  confirmationRequired: boolean;
} {
  if (credential === undefined || pass === undefined) {
    return { outcome: 'DENY', reasonCode: 'CREDENTIAL_UNKNOWN', confirmationRequired: false };
  }
  const now = Date.now();
  if (credential.status !== 'active' || pass.status !== 'active') {
    return { outcome: 'DENY', reasonCode: 'PASS_NOT_ACTIVE', confirmationRequired: false };
  }
  if (
    credential.valid_from.getTime() > now ||
    credential.valid_until.getTime() <= now ||
    pass.valid_from.getTime() > now ||
    pass.valid_until.getTime() <= now
  ) {
    return { outcome: 'DENY', reasonCode: 'PASS_OUTSIDE_WINDOW', confirmationRequired: false };
  }
  if (
    pass.organization_id !== context.organizationId ||
    pass.site_id !== context.siteId ||
    (pass.access_point_id !== null && pass.access_point_id !== context.accessPointId) ||
    !pass.directions.includes(context.direction)
  ) {
    return { outcome: 'DENY', reasonCode: 'PASS_SCOPE_DENIED', confirmationRequired: false };
  }
  if (
    credential.usage_count + activeReservations >= credential.usage_limit ||
    pass.usage_count + activeReservations >= pass.usage_limit
  ) {
    return { outcome: 'DENY', reasonCode: 'PASS_USAGE_EXHAUSTED', confirmationRequired: false };
  }
  return { outcome: 'ALLOW', reasonCode: 'ACCESS_ALLOWED', confirmationRequired: true };
}

async function applyMovementProjection(
  client: PoolClient,
  context: VerifiedScannerContext,
  pass: PassRow,
  action: 'ENTRY' | 'EXIT',
  movementId: string,
): Promise<void> {
  if (action === 'ENTRY') {
    await client.query(
      `INSERT INTO open_entries
        (id,tenant_id,organization_id,site_id,access_point_id,identity_id,
         pass_id,entry_movement_id,opened_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,now())
       ON CONFLICT (tenant_id,pass_id) DO NOTHING`,
      [
        randomUUID(),
        context.tenantId,
        context.organizationId,
        context.siteId,
        context.accessPointId,
        pass.visitor_identity_id,
        pass.id,
        movementId,
      ],
    );
  } else {
    await client.query(`DELETE FROM open_entries WHERE tenant_id=$1 AND pass_id=$2`, [
      context.tenantId,
      pass.id,
    ]);
  }
  const position = await one<{ source_position: string }>(
    client,
    `SELECT source_position::text FROM movements WHERE tenant_id=$1 AND id=$2`,
    [context.tenantId, movementId],
  );
  const projection = await one<{ id: string; count: number }>(
    client,
    `SELECT id,count FROM occupancy_projections
     WHERE tenant_id=$1 AND organization_id=$2 AND site_id=$3 FOR UPDATE`,
    [context.tenantId, context.organizationId, context.siteId],
  );
  const sourcePosition = Number(position?.source_position ?? 0);
  if (projection === undefined) {
    await client.query(
      `INSERT INTO occupancy_projections
        (id,tenant_id,organization_id,site_id,access_point_id,count,
         source_movement_position,freshness_at,confidence,version)
       VALUES ($1,$2,$3,$4,$5,$6,$7,now(),'confirmed',1)`,
      [
        randomUUID(),
        context.tenantId,
        context.organizationId,
        context.siteId,
        context.accessPointId,
        action === 'ENTRY' ? 1 : 0,
        sourcePosition,
      ],
    );
  } else {
    await client.query(
      `UPDATE occupancy_projections
       SET count=GREATEST(0,count+$4),access_point_id=$5,
           source_movement_position=$6,freshness_at=now(),
           confidence='confirmed',version=version+1
       WHERE tenant_id=$1 AND organization_id=$2 AND site_id=$3`,
      [
        context.tenantId,
        context.organizationId,
        context.siteId,
        action === 'ENTRY' ? 1 : -1,
        context.accessPointId,
        sourcePosition,
      ],
    );
  }
}

async function evidence(
  client: PoolClient,
  input: {
    context: VerifiedScannerContext;
    action: string;
    target: string;
    reason: string;
    correlationId: string;
    occurredAt: string;
    outcome: 'success' | 'denied' | 'failure';
  },
): Promise<void> {
  await client.query(
    `INSERT INTO audit_events
      (tenant_id,actor_id,effective_authority,scope,source,action,target,reason,
       correlation_id,outcome,occurred_at,recorded_at)
     VALUES ($1,$2,'scanner:operate',$3,'mobile',$4,$5,$6,$7,$8,$9,now())`,
    [
      input.context.tenantId,
      input.context.operatorId,
      `${input.context.siteId}:${input.context.accessPointId}:${input.context.direction}`,
      input.action,
      input.target,
      input.reason,
      input.correlationId,
      input.outcome,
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
      input.context.tenantId,
      input.action,
      input.correlationId,
      `${input.action}:${input.target}`,
      input.occurredAt,
      JSON.stringify({ target: input.target, reason: input.reason }),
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

function decisionEnvelope(row: DecisionRow): ScanEnvelope {
  return {
    decisionId: row.id,
    scanAttemptId: row.scan_attempt_id,
    outcome: row.outcome,
    reasonCode: row.reason_code,
    operatorMessageKey: row.operator_message_key,
    confirmationRequired: row.confirmation_required,
    expiresAt: row.expires_at.toISOString(),
    correlationId: row.correlation_id,
    policyVersionId: row.policy_version_id,
  };
}
