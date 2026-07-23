export interface TenantJobEnvelope<T> {
  readonly tenantId: string;
  readonly idempotencyKey: string;
  readonly payload: T;
  readonly correlationId?: string;
}

export function createTenantJobEnvelope<T>(
  tenantId: string,
  idempotencyKey: string,
  payload: T,
  correlationId?: string,
): TenantJobEnvelope<T> {
  if (tenantId.length === 0 || idempotencyKey.trim().length === 0) {
    throw new Error('INVALID_TENANT_JOB_ENVELOPE');
  }
  return {
    tenantId,
    idempotencyKey: idempotencyKey.trim(),
    payload,
    ...(correlationId === undefined ? {} : { correlationId }),
  };
}
