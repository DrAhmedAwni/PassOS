export interface OpenEntry {
  readonly id: string;
  readonly tenantId: string;
  readonly organizationId: string;
  readonly siteId: string;
  readonly accessPointId: string;
  readonly identityId: string;
  readonly passId: string;
  readonly entryMovementId: string;
  readonly openedAt: string;
}

export interface OccupancyProjection {
  readonly id: string;
  readonly tenantId: string;
  readonly organizationId: string;
  readonly siteId: string;
  readonly accessPointId: string;
  readonly count: number;
  readonly sourceMovementPosition: number;
  readonly freshnessAt: string;
  readonly confidence: 'confirmed' | 'reconciled';
  readonly version: number;
}

export function freezeOpenEntry(value: OpenEntry): OpenEntry {
  return Object.freeze({ ...value });
}

export function freezeOccupancyProjection(value: OccupancyProjection): OccupancyProjection {
  return Object.freeze({ ...value });
}
