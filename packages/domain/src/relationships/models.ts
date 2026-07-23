import type { LifecycleStatus } from '../shared/primitives.js';

export interface RelationshipType {
  readonly code: string;
  readonly name: Readonly<{ en: string; ar: string }>;
  readonly grantsHostEligibility: boolean;
  readonly lifecycle: 'active' | 'inactive';
}

export interface Relationship {
  readonly id: string;
  readonly tenantId: string;
  readonly organizationId: string;
  readonly identityId: string;
  readonly typeCode: string;
  readonly scope: Readonly<{
    unitId?: string;
    siteIds: readonly string[];
  }>;
  readonly verification: 'pending' | 'verified' | 'rejected' | 'expired';
  readonly validFrom: string;
  readonly validUntil?: string;
  readonly lifecycle: LifecycleStatus;
  readonly version: number;
}

export function relationshipEligibleAt(
  relationship: Relationship,
  now: Date,
  siteId: string,
): boolean {
  const time = now.getTime();
  return (
    relationship.lifecycle === 'active' &&
    relationship.verification === 'verified' &&
    Date.parse(relationship.validFrom) <= time &&
    (relationship.validUntil === undefined || time < Date.parse(relationship.validUntil)) &&
    relationship.scope.siteIds.includes(siteId)
  );
}

export function createRelationship(input: Omit<Relationship, 'version'>): Relationship {
  if (
    [input.id, input.tenantId, input.organizationId, input.identityId, input.typeCode].some(
      (value) => value.trim().length === 0,
    )
  ) {
    throw new Error('RELATIONSHIP_SCOPE_REQUIRED');
  }
  if (
    input.validUntil !== undefined &&
    Date.parse(input.validUntil) <= Date.parse(input.validFrom)
  ) {
    throw new Error('RELATIONSHIP_WINDOW_INVALID');
  }
  return Object.freeze({
    ...input,
    scope: Object.freeze({
      ...input.scope,
      siteIds: Object.freeze([...new Set(input.scope.siteIds)]),
    }),
    version: 1,
  });
}
