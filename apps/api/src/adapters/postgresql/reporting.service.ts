import { BadRequestException, ForbiddenException, Inject, Injectable } from '@nestjs/common';
import { r1MetricDefinitions } from '@passos/analytics';
import { randomUUID } from 'node:crypto';
import type { Pool, PoolClient, QueryResultRow } from 'pg';

import { POSTGRES_POOL } from '../../platform/authentication/authentication.constants.js';

export interface ReportAuthority {
  readonly tenantId: string;
  readonly actorId: string;
  readonly permissions: readonly string[];
  readonly organizationIds: readonly string[];
  readonly stepUpAt?: string;
}

interface EvidenceRow extends QueryResultRow {
  id: string;
  type: 'scan-attempt' | 'access-decision' | 'movement' | 'correction' | 'occupancy';
  site_id: string;
  occurred_at: Date;
  outcome: string | null;
  direction: 'ENTRY' | 'EXIT' | null;
  value: string | null;
  correlation_id: string | null;
}

interface MetricRow extends QueryResultRow {
  scan_attempts: string;
  allow_decisions: string;
  confirmed_entries: string;
  confirmed_exits: string;
  reconciliation_corrections: string;
  current_occupancy: string;
  freshness_at: Date | null;
  offline_pending: boolean;
  reconciliation_open: boolean;
}

@Injectable()
export class PostgresReportingService {
  constructor(@Inject(POSTGRES_POOL) private readonly pool: Pool) {}

  definitions() {
    return r1MetricDefinitions;
  }

  async report(
    authority: ReportAuthority,
    input: {
      reportType: string;
      siteIds: readonly string[];
      from: string;
      to: string;
      timezone: string;
      cursor?: string;
    },
  ) {
    authorize(authority, 'reports:view');
    validateRange(input);
    await this.validateSites(authority, input.siteIds);
    const cursor = decodeCursor(input.cursor);
    const [evidence, metricResult] = await Promise.all([
      this.pool.query<EvidenceRow>(
        `${evidenceUnion}
         WHERE ($5::timestamptz IS NULL OR (evidence.occurred_at,evidence.id)>($5,$6))
         ORDER BY evidence.occurred_at,evidence.id
         LIMIT 101`,
        [
          authority.tenantId,
          input.siteIds,
          input.from,
          input.to,
          cursor?.occurredAt ?? null,
          cursor?.id ?? '',
        ],
      ),
      this.pool.query<MetricRow>(metricSql, [
        authority.tenantId,
        input.siteIds,
        input.from,
        input.to,
      ]),
    ]);
    const rows = evidence.rows.slice(0, 100);
    const metric = metricResult.rows[0];
    if (metric === undefined) throw new Error('REPORT_METRICS_UNAVAILABLE');
    const confidence = metric.offline_pending
      ? 'partial'
      : metric.reconciliation_open
        ? 'reconciled'
        : 'confirmed';
    const values = new Map<string, number>([
      ['scan-attempts', Number(metric.scan_attempts)],
      ['allow-decisions', Number(metric.allow_decisions)],
      ['confirmed-entries', Number(metric.confirmed_entries)],
      ['confirmed-exits', Number(metric.confirmed_exits)],
      ['reconciliation-corrections', Number(metric.reconciliation_corrections)],
      ['current-occupancy', Number(metric.current_occupancy)],
    ]);
    return {
      reportType: input.reportType,
      metrics: r1MetricDefinitions.map((definition) => ({
        metricId: definition.id,
        definitionVersion: definition.version,
        value: values.get(definition.id) ?? 0,
        freshnessAt: metric.freshness_at?.toISOString() ?? input.from,
        confidence,
      })),
      items: rows.map(evidenceFrom),
      ...(evidence.rows.length > 100 && rows.at(-1) !== undefined
        ? {
            nextCursor: encodeCursor({
              occurredAt: rows.at(-1)?.occurred_at.toISOString() ?? input.from,
              id: rows.at(-1)?.id ?? '',
            }),
          }
        : {}),
      timezone: input.timezone,
    };
  }

  async requestExport(
    authority: ReportAuthority,
    input: {
      reportType: string;
      siteIds: readonly string[];
      from: string;
      to: string;
      timezone: string;
      correlationId: string;
    },
  ) {
    authorize(authority, 'reports:export');
    requireStepUp(authority);
    validateRange(input);
    await this.validateSites(authority, input.siteIds);
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const jobId = randomUUID();
      const now = new Date().toISOString();
      await client.query(
        `INSERT INTO report_jobs
          (id,tenant_id,requested_by,report_type,filters,status,requested_at)
         VALUES ($1,$2,$3,$4,$5::jsonb,'queued',$6)`,
        [
          jobId,
          authority.tenantId,
          authority.actorId,
          input.reportType,
          JSON.stringify({
            siteIds: input.siteIds,
            from: input.from,
            to: input.to,
            timezone: input.timezone,
          }),
          now,
        ],
      );
      await client.query(`INSERT INTO export_jobs (id,tenant_id,format) VALUES ($1,$2,'csv')`, [
        jobId,
        authority.tenantId,
      ]);
      await recordExportEvidence(client, authority, jobId, input.correlationId, now);
      await client.query('COMMIT');
      return {
        id: jobId,
        tenantId: authority.tenantId,
        status: 'queued' as const,
        requestedAt: now,
        format: 'csv' as const,
        filter: {
          siteIds: input.siteIds,
          from: input.from,
          to: input.to,
          timezone: input.timezone,
        },
      };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  private async validateSites(
    authority: ReportAuthority,
    siteIds: readonly string[],
  ): Promise<void> {
    const organizations = authority.organizationIds.includes('*') ? [] : authority.organizationIds;
    const result = await this.pool.query<{ count: string }>(
      `SELECT count(*)::text count
       FROM sites
       WHERE tenant_id=$1
         AND id=ANY($2::uuid[])
         AND (cardinality($3::uuid[])=0 OR organization_id=ANY($3::uuid[]))`,
      [authority.tenantId, siteIds, organizations],
    );
    if (Number(result.rows[0]?.count ?? 0) !== siteIds.length) {
      throw new ForbiddenException('REPORT_SITE_SCOPE_DENIED');
    }
  }
}

const evidenceUnion = `
  SELECT * FROM (
    SELECT attempt.id::text id,'scan-attempt'::text type,attempt.site_id,
      attempt.occurred_at,NULL::text outcome,NULL::text direction,NULL::text value,
      attempt.correlation_id
    FROM scan_attempts attempt
    WHERE attempt.tenant_id=$1 AND attempt.site_id=ANY($2::uuid[])
      AND attempt.occurred_at>=$3 AND attempt.occurred_at<$4
    UNION ALL
    SELECT decision.id::text,'access-decision',attempt.site_id,decision.occurred_at,
      decision.outcome,NULL,NULL,decision.correlation_id
    FROM access_decisions decision
    JOIN scan_attempts attempt ON attempt.tenant_id=decision.tenant_id
      AND attempt.id=decision.scan_attempt_id
    WHERE decision.tenant_id=$1 AND attempt.site_id=ANY($2::uuid[])
      AND decision.occurred_at>=$3 AND decision.occurred_at<$4
    UNION ALL
    SELECT movement.id::text,'movement',movement.site_id,movement.occurred_at,
      NULL,movement.direction,NULL,movement.correlation_id
    FROM movements movement
    WHERE movement.tenant_id=$1 AND movement.site_id=ANY($2::uuid[])
      AND movement.occurred_at>=$3 AND movement.occurred_at<$4
    UNION ALL
    SELECT correction.id::text,'correction',reconciliation.site_id,correction.occurred_at,
      correction.action,NULL,NULL,NULL
    FROM corrections correction
    JOIN reconciliation_cases reconciliation
      ON reconciliation.tenant_id=correction.tenant_id
      AND reconciliation.id=correction.case_id
    WHERE correction.tenant_id=$1 AND reconciliation.site_id=ANY($2::uuid[])
      AND correction.occurred_at>=$3 AND correction.occurred_at<$4
    UNION ALL
    SELECT occupancy.id::text,'occupancy',occupancy.site_id,occupancy.freshness_at,
      occupancy.confidence,NULL,occupancy.count::text,NULL
    FROM occupancy_projections occupancy
    WHERE occupancy.tenant_id=$1 AND occupancy.site_id=ANY($2::uuid[])
      AND occupancy.freshness_at>=$3 AND occupancy.freshness_at<$4
  ) evidence`;

const metricSql = `
  SELECT
    (SELECT count(*) FROM scan_attempts
      WHERE tenant_id=$1 AND site_id=ANY($2::uuid[])
        AND occurred_at>=$3 AND occurred_at<$4)::text scan_attempts,
    (SELECT count(*) FROM access_decisions decision
      JOIN scan_attempts attempt ON attempt.tenant_id=decision.tenant_id
        AND attempt.id=decision.scan_attempt_id
      WHERE decision.tenant_id=$1 AND attempt.site_id=ANY($2::uuid[])
        AND decision.outcome='ALLOW'
        AND decision.occurred_at>=$3 AND decision.occurred_at<$4)::text allow_decisions,
    (SELECT count(*) FROM movements
      WHERE tenant_id=$1 AND site_id=ANY($2::uuid[]) AND direction='ENTRY'
        AND occurred_at>=$3 AND occurred_at<$4)::text confirmed_entries,
    (SELECT count(*) FROM movements
      WHERE tenant_id=$1 AND site_id=ANY($2::uuid[]) AND direction='EXIT'
        AND occurred_at>=$3 AND occurred_at<$4)::text confirmed_exits,
    (SELECT count(*) FROM corrections correction
      JOIN reconciliation_cases reconciliation
        ON reconciliation.tenant_id=correction.tenant_id
        AND reconciliation.id=correction.case_id
      WHERE correction.tenant_id=$1 AND reconciliation.site_id=ANY($2::uuid[])
        AND correction.occurred_at>=$3 AND correction.occurred_at<$4)::text
      reconciliation_corrections,
    (SELECT coalesce(sum(count),0) FROM occupancy_projections
      WHERE tenant_id=$1 AND site_id=ANY($2::uuid[]))::text current_occupancy,
    GREATEST(
      (SELECT max(recorded_at) FROM scan_attempts
        WHERE tenant_id=$1 AND site_id=ANY($2::uuid[])),
      (SELECT max(recorded_at) FROM movements
        WHERE tenant_id=$1 AND site_id=ANY($2::uuid[])),
      (SELECT max(freshness_at) FROM occupancy_projections
        WHERE tenant_id=$1 AND site_id=ANY($2::uuid[]))
    ) freshness_at,
    EXISTS(
      SELECT 1 FROM movements
      WHERE tenant_id=$1 AND site_id=ANY($2::uuid[]) AND network_mode='offline'
        AND occurred_at>=$3 AND occurred_at<$4
    ) offline_pending,
    EXISTS(
      SELECT 1 FROM reconciliation_cases
      WHERE tenant_id=$1 AND site_id=ANY($2::uuid[]) AND status IN ('open','escalated')
    ) reconciliation_open`;

function evidenceFrom(row: EvidenceRow) {
  return {
    id: row.id,
    siteId: row.site_id,
    type: row.type,
    occurredAt: row.occurred_at.toISOString(),
    ...(row.outcome === null ? {} : { outcome: row.outcome }),
    ...(row.direction === null ? {} : { direction: row.direction }),
    ...(row.value === null ? {} : { value: Number(row.value) }),
    ...(row.correlation_id === null ? {} : { correlationId: row.correlation_id }),
  };
}

function validateRange(input: {
  siteIds: readonly string[];
  from: string;
  to: string;
  timezone: string;
}): void {
  if (
    input.siteIds.length === 0 ||
    input.siteIds.length > 20 ||
    !Number.isFinite(Date.parse(input.from)) ||
    !Number.isFinite(Date.parse(input.to)) ||
    Date.parse(input.from) >= Date.parse(input.to) ||
    input.timezone.trim().length === 0
  ) {
    throw new BadRequestException('REPORT_FILTER_INVALID');
  }
}

function authorize(authority: ReportAuthority, permission: string): void {
  if (!authority.permissions.includes('*') && !authority.permissions.includes(permission)) {
    throw new ForbiddenException('AUTHORIZATION_DENIED');
  }
}

function requireStepUp(authority: ReportAuthority): void {
  if (
    authority.stepUpAt === undefined ||
    !Number.isFinite(Date.parse(authority.stepUpAt)) ||
    Date.parse(authority.stepUpAt) < Date.now() - 10 * 60_000
  ) {
    throw new ForbiddenException('REPORT_STEP_UP_REQUIRED');
  }
}

function encodeCursor(value: { occurredAt: string; id: string }): string {
  return Buffer.from(JSON.stringify(value), 'utf8').toString('base64url');
}

function decodeCursor(value: string | undefined): { occurredAt: string; id: string } | undefined {
  if (value === undefined) return undefined;
  try {
    const parsed = JSON.parse(Buffer.from(value, 'base64url').toString('utf8')) as {
      occurredAt?: unknown;
      id?: unknown;
    };
    if (
      typeof parsed.occurredAt !== 'string' ||
      !Number.isFinite(Date.parse(parsed.occurredAt)) ||
      typeof parsed.id !== 'string'
    ) {
      throw new Error('invalid');
    }
    return { occurredAt: parsed.occurredAt, id: parsed.id };
  } catch {
    throw new BadRequestException('CURSOR_INVALID');
  }
}

async function recordExportEvidence(
  client: PoolClient,
  authority: ReportAuthority,
  jobId: string,
  correlationId: string,
  occurredAt: string,
): Promise<void> {
  await client.query(
    `INSERT INTO audit_events
      (tenant_id,actor_id,effective_authority,scope,source,action,target,reason,
       correlation_id,outcome,occurred_at)
     VALUES ($1,$2,'reports:export','tenant','admin-web','report.export.queued',
       $3,'owner-requested',$4,'success',$5)`,
    [authority.tenantId, authority.actorId, `report-job:${jobId}`, correlationId, occurredAt],
  );
  await client.query(
    `INSERT INTO outbox_events
      (id,tenant_id,event_name,event_version,correlation_id,idempotency_key,
       occurred_at,payload)
     VALUES ($1,$2,'report.export.queued',1,$3,$4,$5,$6::jsonb)`,
    [
      randomUUID(),
      authority.tenantId,
      correlationId,
      `report.export.queued:${jobId}`,
      occurredAt,
      JSON.stringify({ reportJobId: jobId }),
    ],
  );
}
