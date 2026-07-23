import type { AuditEvent, AuditOutboxWriter, OutboxEvent } from '@passos/application';

import type { TransactionManager } from './database.js';

export class PostgresAuditOutboxWriter implements AuditOutboxWriter {
  constructor(private readonly transactions: TransactionManager) {}

  async appendAuditAndOutbox(audit: AuditEvent, outbox: OutboxEvent): Promise<void> {
    if (audit.tenantId !== outbox.tenantId) {
      throw new Error('TENANT_SCOPE_MISMATCH');
    }
    await this.transactions.inTransaction(async (transaction) => {
      await transaction.query(
        `INSERT INTO audit_events
          (tenant_id, actor_id, effective_authority, scope, source, action, target,
           reason, correlation_id, outcome, occurred_at, recorded_at, before_snapshot,
           after_snapshot)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13::jsonb,$14::jsonb)`,
        [
          audit.tenantId,
          audit.actorId,
          audit.effectiveAuthority,
          audit.scope,
          audit.source,
          audit.action,
          audit.target,
          audit.reason,
          audit.correlationId,
          audit.outcome,
          audit.occurredAt,
          audit.recordedAt,
          JSON.stringify(audit.before ?? null),
          JSON.stringify(audit.after ?? null),
        ],
      );
      await transaction.query(
        `INSERT INTO outbox_events
          (id, tenant_id, event_name, event_version, correlation_id, causation_id,
           idempotency_key, occurred_at, payload)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb)`,
        [
          outbox.id,
          outbox.tenantId,
          outbox.eventName,
          outbox.eventVersion,
          outbox.correlationId,
          outbox.causationId ?? null,
          outbox.idempotencyKey,
          outbox.occurredAt,
          JSON.stringify(outbox.payload),
        ],
      );
    });
  }
}
