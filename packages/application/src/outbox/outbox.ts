export interface OutboxEvent<T = Readonly<Record<string, unknown>>> {
  readonly id: string;
  readonly eventName: string;
  readonly eventVersion: number;
  readonly tenantId: string;
  readonly correlationId: string;
  readonly causationId?: string;
  readonly idempotencyKey: string;
  readonly occurredAt: string;
  readonly payload: T;
}

export interface AuditOutboxWriter {
  appendAuditAndOutbox(audit: AuditEvent, outbox: OutboxEvent): Promise<void>;
}
import type { AuditEvent } from '../audit/audit.js';
