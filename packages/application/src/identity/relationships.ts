import { randomUUID } from 'node:crypto';

import { createRelationship, relationshipEligibleAt, type Relationship } from '@passos/domain';

export interface HostRelationshipGrant {
  readonly relationship: Relationship;
  readonly permissionGranted: boolean;
  readonly entitlementActive: boolean;
  readonly unrestricted: boolean;
}

export class RelationshipDirectory {
  readonly #grants = new Map<string, HostRelationshipGrant>();

  createHostRelationship(input: {
    readonly tenantId: string;
    readonly organizationId: string;
    readonly identityId: string;
    readonly siteIds: readonly string[];
    readonly unitId?: string;
    readonly validFrom: string;
    readonly validUntil?: string;
    readonly permissionGranted: boolean;
    readonly entitlementActive: boolean;
    readonly unrestricted: boolean;
  }): Relationship {
    const relationship = createRelationship({
      id: randomUUID(),
      tenantId: input.tenantId,
      organizationId: input.organizationId,
      identityId: input.identityId,
      typeCode: 'AUTHORIZED_HOST',
      scope: {
        ...(input.unitId === undefined ? {} : { unitId: input.unitId }),
        siteIds: input.siteIds,
      },
      verification: 'verified',
      validFrom: input.validFrom,
      ...(input.validUntil === undefined ? {} : { validUntil: input.validUntil }),
      lifecycle: 'active',
    });
    this.#grants.set(relationship.id, {
      relationship,
      permissionGranted: input.permissionGranted,
      entitlementActive: input.entitlementActive,
      unrestricted: input.unrestricted,
    });
    return relationship;
  }

  list(tenantId: string, identityId: string): readonly Relationship[] {
    return [...this.#grants.values()]
      .map((grant) => grant.relationship)
      .filter(
        (relationship) =>
          relationship.tenantId === tenantId && relationship.identityId === identityId,
      );
  }

  hostEligibility(
    tenantId: string,
    organizationId: string,
    identityId: string,
    siteId: string,
    now = new Date(),
  ): {
    readonly relationshipActive: boolean;
    readonly permissionGranted: boolean;
    readonly authorityInScope: boolean;
    readonly entitlementActive: boolean;
    readonly siteInScope: boolean;
    readonly unrestricted: boolean;
  } {
    const grant = [...this.#grants.values()].find(
      (candidate) =>
        candidate.relationship.tenantId === tenantId &&
        candidate.relationship.organizationId === organizationId &&
        candidate.relationship.identityId === identityId &&
        relationshipEligibleAt(candidate.relationship, now, siteId),
    );
    return grant === undefined
      ? {
          relationshipActive: false,
          permissionGranted: false,
          authorityInScope: false,
          entitlementActive: false,
          siteInScope: false,
          unrestricted: false,
        }
      : {
          relationshipActive: true,
          permissionGranted: grant.permissionGranted,
          authorityInScope: true,
          entitlementActive: grant.entitlementActive,
          siteInScope: true,
          unrestricted: grant.unrestricted,
        };
  }
}
