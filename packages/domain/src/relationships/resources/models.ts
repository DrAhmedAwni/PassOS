import type { LifecycleStatus } from '../../shared/primitives.js';

export interface Unit {
  readonly id: string;
  readonly tenantId: string;
  readonly organizationId: string;
  readonly siteId: string;
  readonly reference: string;
  readonly lifecycle: LifecycleStatus;
  readonly version: number;
}

export interface Household {
  readonly id: string;
  readonly tenantId: string;
  readonly organizationId: string;
  readonly unitId: string;
  readonly reference: string;
  readonly lifecycle: LifecycleStatus;
  readonly version: number;
}

export function createUnit(input: Omit<Unit, 'version'>): Unit {
  validateResource(input);
  if (input.siteId.trim().length === 0) throw new Error('SITE_ID_REQUIRED');
  return Object.freeze({ ...input, version: 1 });
}

export function createHousehold(input: Omit<Household, 'version'>): Household {
  validateResource(input);
  if (input.unitId.trim().length === 0) throw new Error('UNIT_ID_REQUIRED');
  return Object.freeze({ ...input, version: 1 });
}

function validateResource(input: {
  readonly id: string;
  readonly tenantId: string;
  readonly organizationId: string;
  readonly reference: string;
}): void {
  for (const value of [input.id, input.tenantId, input.organizationId, input.reference]) {
    if (value.trim().length === 0) throw new Error('RESOURCE_FIELD_REQUIRED');
  }
}
