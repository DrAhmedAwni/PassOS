const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu;

export type Uuid = string & { readonly __brand: 'Uuid' };
export type TenantId = Uuid & { readonly __tenant: true };
export type CorrelationId = string & { readonly __brand: 'CorrelationId' };
export type LifecycleStatus =
  'draft' | 'active' | 'limited' | 'suspended' | 'revoked' | 'expired' | 'inactive' | 'archived';
export type DataClassification = 'public' | 'internal' | 'confidential' | 'restricted';

export interface ClassifiedValue<T> {
  readonly value: T;
  readonly classification: DataClassification;
  readonly purpose: string;
}

export function classifiedValue<T>(
  value: T,
  classification: DataClassification,
  purpose: string,
): ClassifiedValue<T> {
  if (purpose.trim().length === 0) throw new Error('CLASSIFIED_PURPOSE_REQUIRED');
  return Object.freeze({ value, classification, purpose: purpose.trim() });
}

export function uuid(value: string): Uuid {
  if (!uuidPattern.test(value)) {
    throw new Error('INVALID_UUID');
  }
  return value as Uuid;
}

export function tenantId(value: string): TenantId {
  return uuid(value) as TenantId;
}

export function correlationId(value: string): CorrelationId {
  const normalized = value.trim();
  if (normalized.length < 8 || normalized.length > 128) {
    throw new Error('INVALID_CORRELATION_ID');
  }
  return normalized as CorrelationId;
}

export interface TenantScope {
  readonly tenantId: string;
  readonly organizationId?: string;
  readonly siteId?: string;
  readonly accessPointId?: string;
}

export interface ActorReference {
  readonly id: string;
  readonly kind: 'account' | 'device' | 'server-client' | 'system';
}

export interface VersionedRecord {
  readonly version: number;
}

export function nextVersion(record: VersionedRecord, expectedVersion: number): number {
  if (!Number.isSafeInteger(expectedVersion) || record.version !== expectedVersion) {
    throw new Error('VERSION_CONFLICT');
  }
  return record.version + 1;
}

export interface Clock {
  now(): Date;
}

export const systemClock: Clock = {
  now: () => new Date(),
};

export function isEffectiveAt(now: Date, effectiveAt?: string, expiresAt?: string): boolean {
  const current = now.getTime();
  return (
    (effectiveAt === undefined || Date.parse(effectiveAt) <= current) &&
    (expiresAt === undefined || current < Date.parse(expiresAt))
  );
}
