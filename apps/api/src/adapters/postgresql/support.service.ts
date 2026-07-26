import { Inject, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { Pool, PoolClient, QueryResultRow } from 'pg';

import { POSTGRES_POOL } from '../../platform/authentication/authentication.constants.js';

interface SupportRow extends QueryResultRow {
  id: string;
  tenant_id: string;
  platform_actor_id: string;
  purpose: string;
  scope: string[];
  allowed_actions: string[];
  requested_at: Date;
  expires_at: Date;
  status: 'requested' | 'approved' | 'active' | 'expired' | 'revoked' | 'ended';
  approved_by: string | null;
  approved_at: Date | null;
  ended_at: Date | null;
  end_reason: string | null;
  extends_session_id: string | null;
}

export interface SupportAuthority {
  actorId: string;
  permissions: readonly string[];
  stepUpAt?: string;
}

export interface TenantSupportAuthority extends SupportAuthority {
  tenantId: string;
}

@Injectable()
export class PostgresSupportService {
  constructor(@Inject(POSTGRES_POOL) private readonly pool: Pool) {}

  async request(
    authority: SupportAuthority,
    input: {
      tenantId: string;
      purpose: string;
      scope: readonly string[];
      allowedActions: readonly string[];
      durationMinutes: number;
      extendsSessionId?: string;
    },
  ) {
    requirePermission(authority, 'support:request');
    requireStepUp(authority);
    const purpose = input.purpose.trim();
    const scope = normalizeList(input.scope);
    const allowedActions = normalizeList(input.allowedActions);
    if (!purpose || purpose.length > 500 || scope.length === 0 || allowedActions.length === 0) {
      throw new Error('SUPPORT_PURPOSE_SCOPE_ACTION_REQUIRED');
    }
    if (
      !Number.isSafeInteger(input.durationMinutes) ||
      input.durationMinutes < 1 ||
      input.durationMinutes > 120
    ) {
      throw new Error('SUPPORT_DURATION_INVALID');
    }
    const id = randomUUID();
    const requestedAt = new Date();
    const expiresAt = new Date(requestedAt.getTime() + input.durationMinutes * 60_000);
    return this.transaction(async (client) => {
      const result = await client.query<SupportRow>(
        `INSERT INTO support_sessions
          (id,tenant_id,platform_actor_id,purpose,scope,allowed_actions,
           requested_at,expires_at,status,extends_session_id)
         SELECT $1,$2,$3,$4,$5::jsonb,$6::jsonb,$7,$8,'requested',$9
         WHERE EXISTS(SELECT 1 FROM tenants WHERE id=$2)
         RETURNING *`,
        [
          id,
          input.tenantId,
          authority.actorId,
          purpose,
          JSON.stringify(scope),
          JSON.stringify(allowedActions),
          requestedAt,
          expiresAt,
          input.extendsSessionId ?? null,
        ],
      );
      const row = result.rows[0];
      if (row === undefined) throw new Error('TENANT_NOT_FOUND');
      await supportAudit(client, row, authority.actorId, 'support.requested', 'session', {});
      return supportFrom(row);
    });
  }

  async approve(authority: TenantSupportAuthority, sessionId: string) {
    requirePermission(authority, 'support:approve');
    return this.transaction(async (client) => {
      const session = await requiredSession(client, sessionId, true);
      requireTenantSession(authority, session);
      if (session.status !== 'requested' || session.expires_at <= new Date()) {
        throw new Error('SUPPORT_SESSION_NOT_APPROVABLE');
      }
      const result = await client.query<SupportRow>(
        `UPDATE support_sessions
         SET status='active',approved_by=$2,approved_at=now()
         WHERE id=$1 RETURNING *`,
        [sessionId, authority.actorId],
      );
      const row = result.rows[0];
      if (row === undefined) throw new Error('SUPPORT_SESSION_UPDATE_FAILED');
      if (session.extends_session_id !== null) {
        const previous = await requiredSession(client, session.extends_session_id, true);
        if (
          previous.tenant_id !== session.tenant_id ||
          previous.platform_actor_id !== session.platform_actor_id ||
          previous.status !== 'active'
        ) {
          throw new Error('SUPPORT_EXTENSION_SOURCE_INVALID');
        }
        const ended = await client.query<SupportRow>(
          `UPDATE support_sessions
           SET status='ended',ended_at=now(),end_reason=$2
           WHERE id=$1 RETURNING *`,
          [previous.id, `extended-by:${session.id}`],
        );
        const endedRow = ended.rows[0];
        if (endedRow !== undefined) {
          await supportAudit(client, endedRow, authority.actorId, 'support.extended', 'session', {
            replacementSessionId: session.id,
          });
        }
      }
      await supportAudit(client, row, authority.actorId, 'support.approved', 'session', {});
      return supportFrom(row);
    });
  }

  async reject(authority: TenantSupportAuthority, sessionId: string) {
    requirePermission(authority, 'support:approve');
    return this.transaction(async (client) => {
      const session = await requiredSession(client, sessionId, true);
      requireTenantSession(authority, session);
      if (session.status !== 'requested') throw new Error('SUPPORT_SESSION_NOT_REJECTABLE');
      const result = await client.query<SupportRow>(
        `UPDATE support_sessions
         SET status='revoked',ended_at=now(),end_reason=$2
         WHERE id=$1 RETURNING *`,
        [sessionId, `rejected:${authority.actorId}`],
      );
      const row = result.rows[0];
      if (row === undefined) throw new Error('SUPPORT_SESSION_UPDATE_FAILED');
      await supportAudit(client, row, authority.actorId, 'support.rejected', 'session', {});
      return supportFrom(row);
    });
  }

  async enforce(
    authority: SupportAuthority,
    sessionId: string,
    input: { tenantId: string; scope: string; action: string },
  ) {
    requirePermission(authority, 'support:access');
    requireStepUp(authority);
    return this.transaction(async (client) => {
      const session = await requiredSession(client, sessionId, true);
      await expireIfNeeded(client, session);
      if (session.status !== 'active' || session.expires_at <= new Date()) {
        throw new Error('SUPPORT_SESSION_INACTIVE');
      }
      if (session.platform_actor_id !== authority.actorId) {
        throw new Error('SUPPORT_ACTOR_MISMATCH');
      }
      if (session.tenant_id !== input.tenantId) throw new Error('SUPPORT_TENANT_SCOPE_DENIED');
      if (!session.scope.includes(input.scope)) throw new Error('SUPPORT_RESOURCE_SCOPE_DENIED');
      if (!session.allowed_actions.includes(input.action)) throw new Error('SUPPORT_ACTION_DENIED');
      await supportAudit(
        client,
        session,
        authority.actorId,
        'support.action-enforced',
        input.scope,
        {
          action: input.action,
        },
      );
      return {
        sessionId,
        tenantId: input.tenantId,
        scope: input.scope,
        action: input.action,
        visible: true,
        expiresAt: session.expires_at.toISOString(),
      };
    });
  }

  async close(authority: SupportAuthority, sessionId: string, status: 'revoked' | 'ended') {
    requirePermission(authority, status === 'revoked' ? 'support:approve' : 'support:access');
    return this.transaction(async (client) => {
      const session = await requiredSession(client, sessionId, true);
      if (['revoked', 'ended', 'expired'].includes(session.status)) {
        return supportFrom(session);
      }
      const result = await client.query<SupportRow>(
        `UPDATE support_sessions
         SET status=$2,ended_at=now(),end_reason=$3
         WHERE id=$1 RETURNING *`,
        [sessionId, status, `${status}:${authority.actorId}`],
      );
      const row = result.rows[0];
      if (row === undefined) throw new Error('SUPPORT_SESSION_UPDATE_FAILED');
      await supportAudit(client, row, authority.actorId, `support.${status}`, 'session', {});
      return supportFrom(row);
    });
  }

  async revokeByTenant(authority: TenantSupportAuthority, sessionId: string) {
    requirePermission(authority, 'support:approve');
    return this.transaction(async (client) => {
      const session = await requiredSession(client, sessionId, true);
      requireTenantSession(authority, session);
      if (['revoked', 'ended', 'expired'].includes(session.status)) return supportFrom(session);
      const result = await client.query<SupportRow>(
        `UPDATE support_sessions
         SET status='revoked',ended_at=now(),end_reason=$2
         WHERE id=$1 RETURNING *`,
        [sessionId, `tenant-revoked:${authority.actorId}`],
      );
      const row = result.rows[0];
      if (row === undefined) throw new Error('SUPPORT_SESSION_UPDATE_FAILED');
      await supportAudit(client, row, authority.actorId, 'support.revoked', 'session', {
        revokedByTenant: true,
      });
      return supportFrom(row);
    });
  }

  async extend(authority: SupportAuthority, sessionId: string, durationMinutes: number) {
    requirePermission(authority, 'support:request');
    requireStepUp(authority);
    if (!Number.isSafeInteger(durationMinutes) || durationMinutes < 1 || durationMinutes > 120) {
      throw new Error('SUPPORT_DURATION_INVALID');
    }
    const current = await this.pool.query<SupportRow>(
      `SELECT * FROM support_sessions WHERE id=$1`,
      [sessionId],
    );
    const row = current.rows[0];
    if (row === undefined) throw new Error('SUPPORT_SESSION_NOT_FOUND');
    if (row.platform_actor_id !== authority.actorId) throw new Error('SUPPORT_ACTOR_MISMATCH');
    if (!['active', 'requested'].includes(row.status)) {
      throw new Error('SUPPORT_SESSION_NOT_EXTENDABLE');
    }
    return this.request(authority, {
      tenantId: row.tenant_id,
      purpose: `Extension: ${row.purpose}`,
      scope: jsonList(row.scope),
      allowedActions: jsonList(row.allowed_actions),
      durationMinutes,
      extendsSessionId: sessionId,
    });
  }

  async list(authority: SupportAuthority, tenantId: string, includeHistory = true) {
    requirePermission(authority, 'support:view');
    await this.pool.query(
      `UPDATE support_sessions
       SET status='expired',ended_at=now(),end_reason='expired'
       WHERE tenant_id=$1 AND status='active' AND expires_at<=now()`,
      [tenantId],
    );
    const result = await this.pool.query<SupportRow>(
      `SELECT * FROM support_sessions
       WHERE tenant_id=$1
         AND ($2::boolean OR (status='active' AND expires_at>now()))
       ORDER BY requested_at DESC,id`,
      [tenantId, includeHistory],
    );
    return result.rows.map(supportFrom);
  }

  async audit(authority: SupportAuthority, tenantId: string) {
    requirePermission(authority, 'support:view');
    const result = await this.pool.query<{
      id: string;
      session_id: string;
      tenant_id: string;
      actor_id: string;
      action: string;
      resource_scope: string | null;
      occurred_at: Date;
      correlation_id: string;
      details: Record<string, unknown>;
    }>(
      `SELECT * FROM support_session_audit
       WHERE tenant_id=$1 ORDER BY occurred_at DESC,id DESC LIMIT 100`,
      [tenantId],
    );
    return result.rows.map((row) => ({
      id: row.id,
      sessionId: row.session_id,
      tenantId: row.tenant_id,
      actorId: row.actor_id,
      action: row.action,
      resourceScope: row.resource_scope,
      occurredAt: row.occurred_at.toISOString(),
      correlationId: row.correlation_id,
      details: row.details,
    }));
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

function requireTenantSession(authority: TenantSupportAuthority, session: SupportRow): void {
  if (session.tenant_id !== authority.tenantId) throw new Error('SUPPORT_TENANT_SCOPE_DENIED');
}

async function requiredSession(
  client: PoolClient,
  sessionId: string,
  lock: boolean,
): Promise<SupportRow> {
  const result = await client.query<SupportRow>(
    `SELECT * FROM support_sessions WHERE id=$1${lock ? ' FOR UPDATE' : ''}`,
    [sessionId],
  );
  const row = result.rows[0];
  if (row === undefined) throw new Error('SUPPORT_SESSION_NOT_FOUND');
  return {
    ...row,
    scope: jsonList(row.scope),
    allowed_actions: jsonList(row.allowed_actions),
  };
}

async function expireIfNeeded(client: PoolClient, session: SupportRow): Promise<void> {
  if (session.status === 'active' && session.expires_at <= new Date()) {
    await client.query(
      `UPDATE support_sessions
       SET status='expired',ended_at=now(),end_reason='expired'
       WHERE id=$1`,
      [session.id],
    );
  }
}

function supportFrom(row: SupportRow) {
  return {
    id: row.id,
    tenantId: row.tenant_id,
    platformActorId: row.platform_actor_id,
    purpose: row.purpose,
    scope: jsonList(row.scope),
    allowedActions: jsonList(row.allowed_actions),
    requestedAt: row.requested_at.toISOString(),
    expiresAt: row.expires_at.toISOString(),
    status: row.status,
    ...(row.approved_by === null ? {} : { approvedBy: row.approved_by }),
    ...(row.approved_at === null ? {} : { approvedAt: row.approved_at.toISOString() }),
    ...(row.ended_at === null ? {} : { endedAt: row.ended_at.toISOString() }),
    ...(row.end_reason === null ? {} : { endReason: row.end_reason }),
    ...(row.extends_session_id === null ? {} : { extendsSessionId: row.extends_session_id }),
  };
}

function jsonList(value: unknown): string[] {
  if (Array.isArray(value)) return value.filter((item): item is string => typeof item === 'string');
  if (typeof value === 'string') {
    const parsed: unknown = JSON.parse(value);
    return jsonList(parsed);
  }
  return [];
}

function normalizeList(values: readonly string[]): string[] {
  return [
    ...new Set(
      values
        .map((value) => value.trim())
        .filter((value) => value.length > 0 && value.length <= 120),
    ),
  ];
}

function requirePermission(authority: SupportAuthority, permission: string): void {
  if (!authority.permissions.includes('*') && !authority.permissions.includes(permission)) {
    throw new Error('PLATFORM_SUPPORT_PERMISSION_REQUIRED');
  }
}

function requireStepUp(authority: SupportAuthority): void {
  const stepUp = Date.parse(authority.stepUpAt ?? '');
  if (!Number.isFinite(stepUp) || Date.now() - stepUp < 0 || Date.now() - stepUp > 600_000) {
    throw new Error('SUPPORT_STEP_UP_REQUIRED');
  }
}

async function supportAudit(
  client: PoolClient,
  session: SupportRow,
  actorId: string,
  action: string,
  resourceScope: string,
  details: Record<string, unknown>,
): Promise<void> {
  const correlationId = randomUUID();
  const now = new Date();
  await client.query(
    `INSERT INTO support_session_audit
      (id,session_id,tenant_id,actor_id,action,resource_scope,occurred_at,
       correlation_id,details)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb)`,
    [
      randomUUID(),
      session.id,
      session.tenant_id,
      actorId,
      action,
      resourceScope,
      now,
      correlationId,
      JSON.stringify(details),
    ],
  );
  await client.query(
    `WITH audit AS (
       INSERT INTO audit_events
        (tenant_id,actor_id,effective_authority,scope,source,action,target,reason,
         correlation_id,outcome,occurred_at,recorded_at,after_snapshot)
       VALUES ($1,$2,'platform-support',$3,'api',$4,$5,$4,$6,
               'success',$7,$7,$8::jsonb)
     )
     INSERT INTO outbox_events
      (id,tenant_id,event_name,event_version,correlation_id,idempotency_key,
       occurred_at,payload)
     VALUES ($9,$1,$4,1,$6,$10,$7,$8::jsonb)`,
    [
      session.tenant_id,
      actorId,
      resourceScope,
      action,
      `support-session:${session.id}`,
      correlationId,
      now,
      JSON.stringify(details),
      randomUUID(),
      `${action}:${session.id}:${correlationId}`,
    ],
  );
}
