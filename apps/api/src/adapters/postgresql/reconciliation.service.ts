import { BadRequestException, ForbiddenException, Inject, Injectable } from '@nestjs/common';
import type { CorrectionAction } from '@passos/domain';
import { randomUUID } from 'node:crypto';
import type { Pool, PoolClient, QueryResultRow } from 'pg';

import { POSTGRES_POOL } from '../../platform/authentication/authentication.constants.js';

export interface ReconciliationAuthority {
  tenantId: string;
  actorId: string;
  permissions: readonly string[];
  organizationIds: readonly string[];
  stepUpAt?: string;
}

interface CaseRow extends QueryResultRow {
  id: string;
  tenant_id: string;
  organization_id: string;
  site_id: string;
  discrepancy_type: string;
  status: 'open' | 'corrected' | 'dismissed' | 'escalated';
  severity: 'medium' | 'high';
  detected_at: Date;
  freshness_at: Date;
  version: number;
  evidence_ids: string[];
}

interface CorrectionRow extends QueryResultRow {
  id: string;
  tenant_id: string;
  case_id: string;
  action: CorrectionAction;
  reason_code: string;
  rationale: string;
  actor_id: string;
  occurred_at: Date;
  recorded_at: Date;
  source_case_version: number;
  idempotency_key: string;
}

interface OccupancyRow extends QueryResultRow {
  tenant_id: string;
  site_id: string;
  count: number;
  freshness_at: Date;
  confidence: 'confirmed' | 'reconciled';
}

@Injectable()
export class PostgresReconciliationService {
  constructor(@Inject(POSTGRES_POOL) private readonly pool: Pool) {}

  async list(authority: ReconciliationAuthority, input: { siteId: string; cursor?: string }) {
    authorize(authority, 'reconciliation:correct');
    await validateSite(this.pool, authority, input.siteId);
    const result = await this.pool.query<CaseRow>(
      `${caseSelect}
       WHERE reconciliation.tenant_id=$1 AND reconciliation.site_id=$2
         AND reconciliation.id::text>$3
       ORDER BY reconciliation.id
       LIMIT 101`,
      [authority.tenantId, input.siteId, input.cursor ?? ''],
    );
    const page = result.rows.slice(0, 100);
    return {
      items: page.map(caseFrom),
      ...(result.rows.length > 100 && page.at(-1) !== undefined
        ? { nextCursor: page.at(-1)?.id }
        : {}),
    };
  }

  async correct(
    authority: ReconciliationAuthority,
    input: {
      caseId: string;
      action: CorrectionAction;
      reasonCode: string;
      rationale: string;
      previewVersion: number;
      idempotencyKey: string;
      occurredAt: string;
      correlationId: string;
    },
  ) {
    authorize(authority, 'reconciliation:correct');
    requireStepUp(authority);
    const reasonCode = input.reasonCode.trim();
    const rationale = input.rationale.trim();
    if (
      reasonCode.length < 3 ||
      rationale.length < 8 ||
      !Number.isFinite(Date.parse(input.occurredAt))
    ) {
      throw new BadRequestException('RECONCILIATION_REASON_REQUIRED');
    }
    return this.transaction(async (client) => {
      const duplicate = await one<CorrectionRow>(
        client,
        `SELECT * FROM corrections WHERE tenant_id=$1 AND idempotency_key=$2`,
        [authority.tenantId, input.idempotencyKey],
      );
      if (duplicate !== undefined) {
        const existingCase = await requiredCase(client, authority.tenantId, duplicate.case_id);
        return {
          correction: correctionFrom(duplicate),
          case: caseFrom(existingCase),
          occupancy: await occupancy(client, authority.tenantId, existingCase.site_id),
        };
      }
      const item = await requiredCase(client, authority.tenantId, input.caseId, true);
      await validateSite(client, authority, item.site_id);
      if (item.status !== 'open' || item.version !== input.previewVersion) {
        throw new Error('RECONCILIATION_STALE_CONTEXT');
      }
      const correctionId = randomUUID();
      const now = new Date().toISOString();
      const correction = await one<CorrectionRow>(
        client,
        `INSERT INTO corrections
          (id,tenant_id,case_id,action,reason_code,rationale,actor_id,occurred_at,
           recorded_at,source_case_version,idempotency_key)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
         RETURNING *`,
        [
          correctionId,
          authority.tenantId,
          item.id,
          input.action,
          reasonCode,
          rationale,
          authority.actorId,
          input.occurredAt,
          now,
          item.version,
          input.idempotencyKey,
        ],
      );
      const updated = await one<CaseRow>(
        client,
        `UPDATE reconciliation_cases
         SET status=$3,freshness_at=$4,version=version+1
         WHERE tenant_id=$1 AND id=$2
         RETURNING *,
           ARRAY(SELECT evidence_id FROM reconciliation_evidence_links
             WHERE tenant_id=$1 AND case_id=$2 ORDER BY occurred_at,id) evidence_ids`,
        [
          authority.tenantId,
          item.id,
          input.action === 'dismiss'
            ? 'dismissed'
            : input.action === 'escalate'
              ? 'escalated'
              : 'corrected',
          now,
        ],
      );
      if (correction === undefined || updated === undefined) {
        throw new Error('RECONCILIATION_CORRECTION_FAILED');
      }
      const delta = input.action === 'append-entry' ? 1 : input.action === 'append-exit' ? -1 : 0;
      if (delta !== 0) {
        await client.query(
          `UPDATE occupancy_projections
           SET count=GREATEST(0,count+$3),freshness_at=$4,
               confidence='reconciled',version=version+1
           WHERE tenant_id=$1 AND site_id=$2`,
          [authority.tenantId, item.site_id, delta, now],
        );
      }
      await recordEvidence(client, {
        authority,
        caseId: item.id,
        correctionId,
        reasonCode,
        correlationId: input.correlationId,
        occurredAt: now,
      });
      return {
        correction: correctionFrom(correction),
        case: caseFrom(updated),
        occupancy: await occupancy(client, authority.tenantId, item.site_id),
      };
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

const caseSelect = `
  SELECT reconciliation.*,
    ARRAY(
      SELECT link.evidence_id
      FROM reconciliation_evidence_links link
      WHERE link.tenant_id=reconciliation.tenant_id
        AND link.case_id=reconciliation.id
      ORDER BY link.occurred_at,link.id
    ) evidence_ids
  FROM reconciliation_cases reconciliation`;

async function requiredCase(
  client: PoolClient,
  tenantId: string,
  caseId: string,
  lock = false,
): Promise<CaseRow> {
  const row = await one<CaseRow>(
    client,
    `${caseSelect}
     WHERE reconciliation.tenant_id=$1 AND reconciliation.id=$2
     ${lock ? 'FOR UPDATE OF reconciliation' : ''}`,
    [tenantId, caseId],
  );
  if (row === undefined) throw new Error('RECONCILIATION_CASE_NOT_FOUND');
  return row;
}

async function validateSite(
  queryable: Pick<Pool, 'query'> | Pick<PoolClient, 'query'>,
  authority: ReconciliationAuthority,
  siteId: string,
): Promise<void> {
  const organizations = authority.organizationIds.includes('*') ? [] : authority.organizationIds;
  const row = await one(
    queryable,
    `SELECT id FROM sites
     WHERE tenant_id=$1 AND id=$2
       AND (cardinality($3::uuid[])=0 OR organization_id=ANY($3::uuid[]))`,
    [authority.tenantId, siteId, organizations],
  );
  if (row === undefined) throw new ForbiddenException('RECONCILIATION_SITE_SCOPE_DENIED');
}

async function occupancy(client: PoolClient, tenantId: string, siteId: string) {
  const row = await one<OccupancyRow>(
    client,
    `SELECT tenant_id,site_id,count,freshness_at,confidence
     FROM occupancy_projections WHERE tenant_id=$1 AND site_id=$2`,
    [tenantId, siteId],
  );
  return row === undefined
    ? undefined
    : {
        tenantId: row.tenant_id,
        siteId: row.site_id,
        count: row.count,
        freshnessAt: row.freshness_at.toISOString(),
        confidence: row.confidence,
      };
}

function caseFrom(row: CaseRow) {
  return {
    id: row.id,
    tenantId: row.tenant_id,
    organizationId: row.organization_id,
    siteId: row.site_id,
    discrepancyType: row.discrepancy_type,
    evidenceIds: row.evidence_ids,
    status: row.status,
    severity: row.severity,
    detectedAt: row.detected_at.toISOString(),
    freshnessAt: row.freshness_at.toISOString(),
    version: row.version,
  };
}

function correctionFrom(row: CorrectionRow) {
  return {
    id: row.id,
    tenantId: row.tenant_id,
    caseId: row.case_id,
    action: row.action,
    reasonCode: row.reason_code,
    rationale: row.rationale,
    actorId: row.actor_id,
    occurredAt: row.occurred_at.toISOString(),
    recordedAt: row.recorded_at.toISOString(),
    sourceCaseVersion: row.source_case_version,
    idempotencyKey: row.idempotency_key,
  };
}

function authorize(authority: ReconciliationAuthority, permission: string): void {
  if (!authority.permissions.includes('*') && !authority.permissions.includes(permission)) {
    throw new ForbiddenException('RECONCILIATION_AUTHORITY_REQUIRED');
  }
}

function requireStepUp(authority: ReconciliationAuthority): void {
  if (
    authority.stepUpAt === undefined ||
    !Number.isFinite(Date.parse(authority.stepUpAt)) ||
    Date.parse(authority.stepUpAt) < Date.now() - 10 * 60_000
  ) {
    throw new ForbiddenException('RECONCILIATION_STEP_UP_REQUIRED');
  }
}

async function recordEvidence(
  client: PoolClient,
  input: {
    authority: ReconciliationAuthority;
    caseId: string;
    correctionId: string;
    reasonCode: string;
    correlationId: string;
    occurredAt: string;
  },
): Promise<void> {
  await client.query(
    `INSERT INTO audit_events
      (tenant_id,actor_id,effective_authority,scope,source,action,target,reason,
       correlation_id,outcome,occurred_at)
     VALUES ($1,$2,'reconciliation:correct','tenant','admin-web',
       'reconciliation.correction.appended',$3,$4,$5,'success',$6)`,
    [
      input.authority.tenantId,
      input.authority.actorId,
      `reconciliation:${input.caseId}`,
      input.reasonCode,
      input.correlationId,
      input.occurredAt,
    ],
  );
  await client.query(
    `INSERT INTO outbox_events
      (id,tenant_id,event_name,event_version,correlation_id,idempotency_key,
       occurred_at,payload)
     VALUES ($1,$2,'reconciliation.correction.appended',1,$3,$4,$5,$6::jsonb)`,
    [
      randomUUID(),
      input.authority.tenantId,
      input.correlationId,
      `reconciliation.correction.appended:${input.correctionId}`,
      input.occurredAt,
      JSON.stringify({
        caseId: input.caseId,
        correctionId: input.correctionId,
      }),
    ],
  );
}

async function one<T extends QueryResultRow = QueryResultRow>(
  queryable: Pick<Pool, 'query'> | Pick<PoolClient, 'query'>,
  sql: string,
  values: readonly unknown[],
): Promise<T | undefined> {
  const result = await queryable.query<T>(sql, [...values]);
  return result.rows[0];
}
