export interface AuditEventInput {
  readonly tenantId: string;
  readonly actorId: string;
  readonly effectiveAuthority: string;
  readonly scope: string;
  readonly source: string;
  readonly action: string;
  readonly target: string;
  readonly reason: string;
  readonly correlationId: string;
  readonly outcome: 'success' | 'denied' | 'failure';
  readonly occurredAt: string;
  readonly before?: Readonly<Record<string, unknown>>;
  readonly after?: Readonly<Record<string, unknown>>;
}

export interface AuditEvent extends AuditEventInput {
  readonly recordedAt: string;
}

function deepFreeze<T>(value: T): T {
  if (value !== null && typeof value === 'object') {
    Object.freeze(value);
    Object.values(value).forEach(deepFreeze);
  }
  return value;
}

export function createAuditEvent(input: AuditEventInput): AuditEvent {
  const required = [
    input.tenantId,
    input.actorId,
    input.effectiveAuthority,
    input.scope,
    input.source,
    input.action,
    input.target,
    input.reason,
    input.correlationId,
    input.occurredAt,
  ];
  if (required.some((value) => value.trim().length === 0)) {
    throw new Error('INCOMPLETE_AUDIT_EVENT');
  }
  return deepFreeze({
    ...input,
    recordedAt: new Date().toISOString(),
  });
}

export class AppendOnlyAuditStore {
  readonly #events: AuditEvent[] = [];

  append(event: AuditEvent): void {
    this.#events.push(deepFreeze(event));
  }

  list(tenantId: string): readonly AuditEvent[] {
    return this.#events.filter((event) => event.tenantId === tenantId);
  }
}
