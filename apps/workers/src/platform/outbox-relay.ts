import type { Pool } from 'pg';
import type { OutboxEvent } from '@passos/application';

export interface OutboxPublisher {
  publish(event: OutboxEvent): Promise<void>;
}

export class OutboxRelay {
  constructor(
    private readonly pool: Pool,
    private readonly publisher: OutboxPublisher,
  ) {}

  async relayBatch(limit = 50): Promise<number> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const result = await client.query<OutboxEvent>(
        `SELECT id, tenant_id AS "tenantId", event_name AS "eventName",
                event_version AS "eventVersion", correlation_id AS "correlationId",
                causation_id AS "causationId", idempotency_key AS "idempotencyKey",
                occurred_at AS "occurredAt", payload
           FROM outbox_events
          WHERE dispatch_state IN ('pending', 'failed') AND next_attempt_at <= now()
          ORDER BY occurred_at
          FOR UPDATE SKIP LOCKED
          LIMIT $1`,
        [Math.min(Math.max(limit, 1), 100)],
      );
      for (const event of result.rows) {
        await this.publisher.publish(event);
        await client.query(
          `UPDATE outbox_events
              SET dispatch_state = 'dispatched', attempts = attempts + 1
            WHERE id = $1 AND tenant_id = $2`,
          [event.id, event.tenantId],
        );
      }
      await client.query('COMMIT');
      return result.rowCount ?? 0;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
}
