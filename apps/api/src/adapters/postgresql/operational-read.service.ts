import { ForbiddenException, Inject, Injectable } from '@nestjs/common';
import type { Pool, QueryResultRow } from 'pg';

import { POSTGRES_POOL } from '../../platform/authentication/authentication.constants.js';

export interface OperationalReadAuthority {
  readonly tenantId: string;
  readonly permissions: readonly string[];
  readonly organizationIds: readonly string[];
}

interface MovementRow extends QueryResultRow {
  id: string;
  tenant_id: string;
  organization_id: string;
  site_id: string;
  access_point_id: string;
  identity_id: string;
  pass_id: string;
  confirmation_id: string;
  decision_id: string;
  direction: 'ENTRY' | 'EXIT';
  occurred_at: Date;
  recorded_at: Date;
  device_id: string;
  operator_shift_id: string;
  network_mode: 'online' | 'offline';
  source_position: string;
  correlation_id: string;
}

interface AuditRow extends QueryResultRow {
  sequence_id: string;
  tenant_id: string;
  actor_id: string;
  effective_authority: string;
  scope: string;
  source: string;
  action: string;
  target: string;
  reason: string;
  correlation_id: string;
  outcome: 'success' | 'denied' | 'failure';
  occurred_at: Date;
  recorded_at: Date;
  before_snapshot: Readonly<Record<string, unknown>> | null;
  after_snapshot: Readonly<Record<string, unknown>> | null;
}

@Injectable()
export class PostgresOperationalReadService {
  constructor(@Inject(POSTGRES_POOL) private readonly pool: Pool) {}

  async movements(
    authority: OperationalReadAuthority,
    input: { cursor?: string; from?: string; to?: string },
  ) {
    requirePermission(authority, 'movements:view', 'reports:view');
    const cursor = numericCursor(input.cursor);
    const organizations = scopedOrganizations(authority.organizationIds);
    const result = await this.pool.query<MovementRow>(
      `SELECT *
       FROM movements
       WHERE tenant_id=$1
         AND source_position>$2
         AND ($3::timestamptz IS NULL OR occurred_at>=$3)
         AND ($4::timestamptz IS NULL OR occurred_at<$4)
         AND (cardinality($5::uuid[])=0 OR organization_id=ANY($5::uuid[]))
       ORDER BY source_position
       LIMIT 101`,
      [authority.tenantId, cursor, input.from ?? null, input.to ?? null, organizations],
    );
    const page = result.rows.slice(0, 100);
    const hasMore = result.rows.length > 100;
    return {
      items: page.map((row) => ({
        id: row.id,
        tenantId: row.tenant_id,
        organizationId: row.organization_id,
        siteId: row.site_id,
        accessPointId: row.access_point_id,
        identityId: row.identity_id,
        passId: row.pass_id,
        confirmationId: row.confirmation_id,
        decisionId: row.decision_id,
        direction: row.direction,
        occurredAt: row.occurred_at.toISOString(),
        recordedAt: row.recorded_at.toISOString(),
        deviceId: row.device_id,
        operatorShiftId: row.operator_shift_id,
        networkMode: row.network_mode,
        sourcePosition: Number(row.source_position),
        correlationId: row.correlation_id,
      })),
      ...(hasMore && page.at(-1) !== undefined ? { nextCursor: page.at(-1)?.source_position } : {}),
    };
  }

  async audit(
    authority: OperationalReadAuthority,
    input: {
      cursor?: string;
      siteId?: string;
      from?: string;
      to?: string;
      correlationId?: string;
    },
  ) {
    requirePermission(authority, 'audit:view');
    const cursor = numericCursor(input.cursor);
    const organizations = scopedOrganizations(authority.organizationIds);
    const result = await this.pool.query<AuditRow>(
      `SELECT event.*
       FROM audit_events event
       WHERE event.tenant_id=$1
         AND event.sequence_id>$2
         AND ($3::timestamptz IS NULL OR event.occurred_at>=$3)
         AND ($4::timestamptz IS NULL OR event.occurred_at<$4)
         AND ($5::text IS NULL OR event.correlation_id=$5)
         AND ($6::uuid IS NULL OR event.scope LIKE '%' || $6::text || '%')
         AND (
           cardinality($7::uuid[])=0
           OR EXISTS (
             SELECT 1
             FROM organizations organization
             WHERE organization.tenant_id=event.tenant_id
               AND organization.id=ANY($7::uuid[])
               AND (
                 event.scope LIKE '%' || organization.id::text || '%'
                 OR event.target LIKE '%' || organization.id::text || '%'
               )
           )
         )
       ORDER BY event.sequence_id
       LIMIT 101`,
      [
        authority.tenantId,
        cursor,
        input.from ?? null,
        input.to ?? null,
        input.correlationId ?? null,
        input.siteId ?? null,
        organizations,
      ],
    );
    const page = result.rows.slice(0, 100);
    const hasMore = result.rows.length > 100;
    return {
      items: page.map((row) => ({
        id: row.sequence_id,
        tenantId: row.tenant_id,
        actorId: row.actor_id,
        effectiveAuthority: row.effective_authority,
        scope: row.scope,
        source: row.source,
        action: row.action,
        target: row.target,
        reason: row.reason,
        correlationId: row.correlation_id,
        outcome: row.outcome,
        occurredAt: row.occurred_at.toISOString(),
        recordedAt: row.recorded_at.toISOString(),
        ...(row.before_snapshot === null ? {} : { before: row.before_snapshot }),
        ...(row.after_snapshot === null ? {} : { after: row.after_snapshot }),
      })),
      ...(hasMore && page.at(-1) !== undefined ? { nextCursor: page.at(-1)?.sequence_id } : {}),
    };
  }
}

function numericCursor(value: string | undefined): number {
  if (value === undefined) return 0;
  const cursor = Number(value);
  if (!Number.isSafeInteger(cursor) || cursor < 0) throw new Error('CURSOR_INVALID');
  return cursor;
}

function scopedOrganizations(values: readonly string[]): readonly string[] {
  return values.includes('*') ? [] : values;
}

function requirePermission(
  authority: OperationalReadAuthority,
  ...accepted: readonly string[]
): void {
  if (
    !authority.permissions.includes('*') &&
    !accepted.some((permission) => authority.permissions.includes(permission))
  ) {
    throw new ForbiddenException('AUTHORIZATION_DENIED');
  }
}
