import type { LifecycleStatus } from '../shared/primitives.js';

interface LocationBase {
  readonly id: string;
  readonly tenantId: string;
  readonly name: string;
  readonly reference: string;
  readonly lifecycle: LifecycleStatus;
  readonly version: number;
}

export interface Site extends LocationBase {
  readonly organizationId: string;
  readonly timezone: string;
}

export interface Zone extends LocationBase {
  readonly siteId: string;
}

export interface AccessPoint extends LocationBase {
  readonly siteId: string;
  readonly zoneId?: string;
  readonly directions: readonly ('entry' | 'exit')[];
}

export function createSite(input: Omit<Site, 'version'>): Site {
  validateLocation(input);
  if (input.organizationId.trim().length === 0) throw new Error('ORGANIZATION_ID_REQUIRED');
  if (input.timezone.trim().length === 0) throw new Error('TIMEZONE_REQUIRED');
  return Object.freeze({ ...input, version: 1 });
}

export function createZone(input: Omit<Zone, 'version'>): Zone {
  validateLocation(input);
  if (input.siteId.trim().length === 0) throw new Error('SITE_ID_REQUIRED');
  return Object.freeze({ ...input, version: 1 });
}

export function createAccessPoint(input: Omit<AccessPoint, 'version'>): AccessPoint {
  validateLocation(input);
  if (input.siteId.trim().length === 0) throw new Error('SITE_ID_REQUIRED');
  if (input.directions.length === 0) throw new Error('ACCESS_POINT_DIRECTION_REQUIRED');
  return Object.freeze({
    ...input,
    directions: Object.freeze([...new Set(input.directions)]),
    version: 1,
  });
}

function validateLocation(input: Omit<LocationBase, 'version'>): void {
  if (input.id.trim().length === 0) throw new Error('LOCATION_ID_REQUIRED');
  if (input.tenantId.trim().length === 0) throw new Error('TENANT_ID_REQUIRED');
  if (input.name.trim().length === 0) throw new Error('LOCATION_NAME_REQUIRED');
  if (input.reference.trim().length === 0) throw new Error('LOCATION_REFERENCE_REQUIRED');
}
