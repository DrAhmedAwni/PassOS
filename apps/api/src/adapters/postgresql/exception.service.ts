import { BadRequestException, ForbiddenException, Inject, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { Pool, PoolClient, QueryResultRow } from 'pg';

import { POSTGRES_POOL } from '../../platform/authentication/authentication.constants.js';

export interface ExceptionAuthority {
  readonly tenantId: string;
  readonly actorId: string;
  readonly permissions: readonly string[];
  readonly organizationIds: readonly string[];
  readonly stepUpAt?: string;
}

export interface IncidentInput {
  readonly organizationId: string;
  readonly siteId: string;
  readonly accessPointId: string;
  readonly deviceId: string;
  readonly shiftId: string;
  readonly operatorId: string;
  readonly category: string;
  readonly severity: 'low' | 'medium' | 'high' | 'critical';
  readonly summary: string;
  readonly evidence: readonly {
    readonly id: string;
    readonly kind: 'decision' | 'device' | 'shift' | 'operator-note';
    readonly reference: string;
    readonly capturedAt: string;
  }[];
  readonly correlationId: string;
}

interface ReviewRow extends QueryResultRow {
  id: string;
  tenant_id: string;
  organization_id: string;
  site_id: string;
  decision_id: string;
  restriction_ids: string[];
  status: 'waiting' | 'approved' | 'denied' | 'escalated' | 'expired';
  created_at: Date;
  expires_at: Date;
  outcome_at: Date | null;
  supervisor_id: string | null;
  outcome_reason: string | null;
}

interface RestrictionRow extends QueryResultRow {
  id: string;
  effect: 'deny' | 'review' | 'warning';
  allow_override: boolean;
  override_approval_required: boolean;
}

@Injectable()
export class PostgresExceptionService {
  constructor(@Inject(POSTGRES_POOL) private readonly pool: Pool) {}

  async decideReview(
    authority: ExceptionAuthority,
    input: {
      reviewCaseId: string;
      action: 'allow-once' | 'deny';
      reason: string;
      approverId?: string;
      correlationId: string;
    },
  ) {
    authorize(authority, 'reviews:decide');
    requireStepUp(authority);
    const reason = input.reason.trim();
    if (reason.length < 8) throw new BadRequestException('REVIEW_REASON_REQUIRED');
    return this.transaction(async (client) => {
      const review = await one<ReviewRow>(
        client,
        `SELECT * FROM review_cases WHERE tenant_id=$1 AND id=$2 FOR UPDATE`,
        [authority.tenantId, input.reviewCaseId],
      );
      if (
        review === undefined ||
        review.status !== 'waiting' ||
        review.expires_at.getTime() <= Date.now()
      ) {
        throw new Error('REVIEW_NOT_DECIDABLE');
      }
      await validateScope(client, authority, review.organization_id, review.site_id);
      const restrictionId = review.restriction_ids[0];
      if (restrictionId === undefined) throw new Error('REVIEW_RESTRICTION_REQUIRED');
      const restriction = await one<RestrictionRow>(
        client,
        `SELECT id,effect,allow_override,override_approval_required
         FROM restrictions WHERE tenant_id=$1 AND id=$2`,
        [authority.tenantId, restrictionId],
      );
      if (restriction === undefined) throw new Error('RESTRICTION_NOT_AVAILABLE');
      if (input.action === 'allow-once') {
        if (!restriction.allow_override || restriction.effect === 'deny') {
          throw new ForbiddenException('OVERRIDE_PROHIBITED');
        }
        if (restriction.override_approval_required && input.approverId === undefined) {
          throw new BadRequestException('OVERRIDE_APPROVAL_REQUIRED');
        }
      }
      const now = new Date();
      const expiresAt = new Date(now.getTime() + 5 * 60_000);
      const overrideId = randomUUID();
      await client.query(
        `INSERT INTO override_decisions
          (id,tenant_id,review_case_id,restriction_id,supervisor_id,action,
           reason,approved_by,effective_at,expires_at,recorded_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$9)`,
        [
          overrideId,
          authority.tenantId,
          review.id,
          restriction.id,
          authority.actorId,
          input.action,
          reason,
          input.approverId ?? null,
          now.toISOString(),
          expiresAt.toISOString(),
        ],
      );
      const updated = await one<ReviewRow>(
        client,
        `UPDATE review_cases
         SET status=$3,outcome_at=$4,supervisor_id=$5,outcome_reason=$6
         WHERE tenant_id=$1 AND id=$2 RETURNING *`,
        [
          authority.tenantId,
          review.id,
          input.action === 'allow-once' ? 'approved' : 'denied',
          now.toISOString(),
          authority.actorId,
          reason,
        ],
      );
      if (updated === undefined) throw new Error('REVIEW_UPDATE_FAILED');
      await evidence(client, {
        authority,
        action: 'review.decided',
        target: `review:${review.id}`,
        reason,
        correlationId: input.correlationId,
        occurredAt: now.toISOString(),
      });
      return {
        review: reviewFrom(updated),
        override: {
          id: overrideId,
          tenantId: authority.tenantId,
          reviewCaseId: review.id,
          restrictionId: restriction.id,
          supervisorId: authority.actorId,
          action: input.action,
          reason,
          ...(input.approverId === undefined ? {} : { approvedBy: input.approverId }),
          effectiveAt: now.toISOString(),
          expiresAt: expiresAt.toISOString(),
          recordedAt: now.toISOString(),
        },
      };
    });
  }

  async captureIncident(authority: ExceptionAuthority, input: IncidentInput) {
    authorize(authority, 'incidents:create', 'scanner:operate');
    const summary = input.summary.trim();
    if (summary.length < 8 || summary.length > 500) {
      throw new BadRequestException('INCIDENT_SUMMARY_INVALID');
    }
    if (
      input.operatorId !== authority.actorId ||
      input.category.trim().length === 0 ||
      input.evidence.length > 20 ||
      input.evidence.some(
        (item) =>
          !item.id.trim() ||
          !item.reference.trim() ||
          !Number.isFinite(Date.parse(item.capturedAt)),
      ) ||
      JSON.stringify(input.evidence).toLowerCase().includes('presentation')
    ) {
      throw new BadRequestException('INCIDENT_EVIDENCE_INVALID');
    }
    return this.transaction(async (client) => {
      await validateScope(client, authority, input.organizationId, input.siteId);
      const shift = await one(
        client,
        `SELECT id FROM operator_shifts
         WHERE tenant_id=$1 AND id=$2 AND operator_id=$3 AND device_id=$4
           AND organization_id=$5 AND site_id=$6 AND access_point_id=$7
           AND status='active' AND session_expires_at>now()
         FOR UPDATE`,
        [
          authority.tenantId,
          input.shiftId,
          authority.actorId,
          input.deviceId,
          input.organizationId,
          input.siteId,
          input.accessPointId,
        ],
      );
      if (shift === undefined) throw new ForbiddenException('INCIDENT_SHIFT_NOT_ACTIVE');
      const incidentId = randomUUID();
      const now = new Date().toISOString();
      const status = input.severity === 'critical' ? 'escalated' : 'open';
      await client.query(
        `INSERT INTO incidents
          (id,tenant_id,organization_id,site_id,access_point_id,device_id,
           shift_id,operator_id,category,severity,summary,evidence,status,created_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12::jsonb,$13,$14)`,
        [
          incidentId,
          authority.tenantId,
          input.organizationId,
          input.siteId,
          input.accessPointId,
          input.deviceId,
          input.shiftId,
          authority.actorId,
          input.category.trim(),
          input.severity,
          summary,
          JSON.stringify(input.evidence),
          status,
          now,
        ],
      );
      await client.query(
        `UPDATE operator_shifts
         SET unresolved_incident_references =
           array_append(unresolved_incident_references,$3),version=version+1
         WHERE tenant_id=$1 AND id=$2
           AND NOT ($3=ANY(unresolved_incident_references))`,
        [authority.tenantId, input.shiftId, incidentId],
      );
      await evidence(client, {
        authority,
        action: 'incident.created',
        target: `incident:${incidentId}`,
        reason: input.category.trim(),
        correlationId: input.correlationId,
        occurredAt: now,
      });
      return {
        id: incidentId,
        tenantId: authority.tenantId,
        organizationId: input.organizationId,
        siteId: input.siteId,
        accessPointId: input.accessPointId,
        deviceId: input.deviceId,
        shiftId: input.shiftId,
        operatorId: authority.actorId,
        category: input.category.trim(),
        severity: input.severity,
        summary,
        evidence: input.evidence,
        status,
        createdAt: now,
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

async function validateScope(
  client: PoolClient,
  authority: ExceptionAuthority,
  organizationId: string,
  siteId: string,
): Promise<void> {
  const organizations = authority.organizationIds.includes('*') ? [] : authority.organizationIds;
  const row = await one(
    client,
    `SELECT site.id
     FROM sites site
     WHERE site.tenant_id=$1 AND site.id=$2 AND site.organization_id=$3
       AND (cardinality($4::uuid[])=0 OR site.organization_id=ANY($4::uuid[]))`,
    [authority.tenantId, siteId, organizationId, organizations],
  );
  if (row === undefined) throw new ForbiddenException('EXCEPTION_SITE_SCOPE_DENIED');
}

function reviewFrom(row: ReviewRow) {
  return {
    id: row.id,
    tenantId: row.tenant_id,
    organizationId: row.organization_id,
    siteId: row.site_id,
    decisionId: row.decision_id,
    restrictionIds: row.restriction_ids,
    status: row.status,
    createdAt: row.created_at.toISOString(),
    expiresAt: row.expires_at.toISOString(),
    ...(row.outcome_at === null ? {} : { outcomeAt: row.outcome_at.toISOString() }),
    ...(row.supervisor_id === null ? {} : { supervisorId: row.supervisor_id }),
    ...(row.outcome_reason === null ? {} : { outcomeReason: row.outcome_reason }),
  };
}

function authorize(authority: ExceptionAuthority, ...accepted: readonly string[]): void {
  if (
    !authority.permissions.includes('*') &&
    !accepted.some((permission) => authority.permissions.includes(permission))
  ) {
    throw new ForbiddenException('EXCEPTION_AUTHORITY_REQUIRED');
  }
}

function requireStepUp(authority: ExceptionAuthority): void {
  if (
    authority.stepUpAt === undefined ||
    !Number.isFinite(Date.parse(authority.stepUpAt)) ||
    Date.parse(authority.stepUpAt) < Date.now() - 10 * 60_000
  ) {
    throw new ForbiddenException('EXCEPTION_STEP_UP_REQUIRED');
  }
}

async function evidence(
  client: PoolClient,
  input: {
    authority: ExceptionAuthority;
    action: string;
    target: string;
    reason: string;
    correlationId: string;
    occurredAt: string;
  },
): Promise<void> {
  await client.query(
    `INSERT INTO audit_events
      (tenant_id,actor_id,effective_authority,scope,source,action,target,reason,
       correlation_id,outcome,occurred_at)
     VALUES ($1,$2,$3,'tenant','mobile',$4,$5,$6,$7,'success',$8)`,
    [
      input.authority.tenantId,
      input.authority.actorId,
      input.action.startsWith('incident') ? 'incidents:create' : 'reviews:decide',
      input.action,
      input.target,
      input.reason,
      input.correlationId,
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
      input.authority.tenantId,
      input.action,
      input.correlationId,
      `${input.action}:${input.target}`,
      input.occurredAt,
      JSON.stringify({ target: input.target, reason: input.reason }),
    ],
  );
}

async function one<T extends QueryResultRow = QueryResultRow>(
  queryable: Pick<PoolClient, 'query'>,
  sql: string,
  values: readonly unknown[],
): Promise<T | undefined> {
  const result = await queryable.query<T>(sql, [...values]);
  return result.rows[0];
}
