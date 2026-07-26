import { Inject, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { Pool, PoolClient, QueryResultRow } from 'pg';

import { POSTGRES_POOL } from '../../platform/authentication/authentication.constants.js';

export interface NotificationAuthority {
  tenantId: string;
  actorId: string;
  permissions: readonly string[];
}

interface NotificationRow extends QueryResultRow {
  id: string;
  tenant_id: string;
  locale: 'ar' | 'en';
  channel: 'email' | 'sms';
  business_resource_id: string;
  status: string;
  attempts: number;
  max_attempts: number;
  next_attempt_at: Date;
  created_at: Date;
  last_safe_error: string | null;
}

@Injectable()
export class PostgresNotificationService {
  constructor(@Inject(POSTGRES_POOL) private readonly pool: Pool) {}

  async list(authority: NotificationAuthority, passId?: string) {
    authorize(authority);
    const result = await this.pool.query<NotificationRow>(
      `SELECT id,tenant_id,locale,channel,business_resource_id,status,attempts,
              max_attempts,next_attempt_at,created_at,last_safe_error
       FROM notification_intents
       WHERE tenant_id=$1
         AND ($2::uuid IS NULL OR business_resource_id=$2)
       ORDER BY created_at DESC,id DESC
       LIMIT 500`,
      [authority.tenantId, passId ?? null],
    );
    return result.rows.map(notificationFrom);
  }

  async retry(
    authority: NotificationAuthority,
    input: {
      notificationId: string;
      idempotencyKey: string;
      correlationId: string;
    },
  ) {
    authorize(authority);
    return this.transaction(async (client) => {
      const evidenceKey = `notification.retry:${input.notificationId}:${input.idempotencyKey}`;
      const prior = await client.query(
        `SELECT 1 FROM outbox_events WHERE tenant_id=$1 AND idempotency_key=$2`,
        [authority.tenantId, evidenceKey],
      );
      if (prior.rowCount === 0) {
        const current = await one<NotificationRow>(
          client,
          `SELECT id,tenant_id,locale,channel,business_resource_id,status,attempts,
                  max_attempts,next_attempt_at,created_at,last_safe_error
           FROM notification_intents
           WHERE tenant_id=$1 AND id=$2 FOR UPDATE`,
          [authority.tenantId, input.notificationId],
        );
        if (current === undefined) throw new Error('NOTIFICATION_NOT_AVAILABLE');
        if (!['failed', 'dead-letter'].includes(current.status)) {
          throw new Error('NOTIFICATION_RETRY_NOT_ALLOWED');
        }
        await client.query(
          `UPDATE notification_intents
           SET status='pending',
               max_attempts=GREATEST(max_attempts,attempts+5),
               last_safe_error=NULL,next_attempt_at=now()
           WHERE tenant_id=$1 AND id=$2`,
          [authority.tenantId, input.notificationId],
        );
        const now = new Date().toISOString();
        await client.query(
          `INSERT INTO audit_events
            (tenant_id,actor_id,effective_authority,scope,source,action,target,
             reason,correlation_id,outcome,occurred_at,recorded_at)
           VALUES ($1::uuid,$2,'notification.retry',$1::text,'api',
                   'notification.retry-requested',$3,'manual retry',$4,
                   'success',$5,$5)`,
          [
            authority.tenantId,
            authority.actorId,
            `notification:${input.notificationId}`,
            input.correlationId,
            now,
          ],
        );
        await client.query(
          `INSERT INTO outbox_events
            (id,tenant_id,event_name,event_version,correlation_id,idempotency_key,
             occurred_at,payload)
           VALUES ($1,$2,'pass.delivery.retry-requested',1,$3,$4,$5,$6::jsonb)`,
          [
            randomUUID(),
            authority.tenantId,
            input.correlationId,
            evidenceKey,
            now,
            JSON.stringify({ notificationIntentId: input.notificationId }),
          ],
        );
      }
      const row = await one<NotificationRow>(
        client,
        `SELECT id,tenant_id,locale,channel,business_resource_id,status,attempts,
                max_attempts,next_attempt_at,created_at,last_safe_error
         FROM notification_intents WHERE tenant_id=$1 AND id=$2`,
        [authority.tenantId, input.notificationId],
      );
      if (row === undefined) throw new Error('NOTIFICATION_NOT_AVAILABLE');
      return notificationFrom(row);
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

function authorize(authority: NotificationAuthority): void {
  if (
    !authority.permissions.includes('*') &&
    !authority.permissions.includes('invitations:manage')
  ) {
    throw new Error('NOTIFICATION_AUTHORITY_REQUIRED');
  }
}

function notificationFrom(row: NotificationRow) {
  return {
    id: row.id,
    tenantId: row.tenant_id,
    passId: row.business_resource_id,
    locale: row.locale,
    channel: row.channel,
    status: row.status,
    attempts: row.attempts,
    maxAttempts: row.max_attempts,
    nextAttemptAt: row.next_attempt_at.toISOString(),
    createdAt: row.created_at.toISOString(),
    ...(row.last_safe_error === null ? {} : { lastSafeError: row.last_safe_error }),
  };
}

async function one<T extends QueryResultRow>(
  client: PoolClient,
  sql: string,
  values: readonly unknown[],
): Promise<T | undefined> {
  const result = await client.query<T>(sql, [...values]);
  return result.rows[0];
}
