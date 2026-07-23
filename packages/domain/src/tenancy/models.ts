import type { LifecycleStatus } from '../shared/primitives.js';

export interface Tenant {
  readonly id: string;
  readonly reference: string;
  readonly name: string;
  readonly lifecycle: LifecycleStatus;
  readonly version: number;
}

export interface Organization {
  readonly id: string;
  readonly tenantId: string;
  readonly reference: string;
  readonly name: string;
  readonly timezone: string;
  readonly languages: readonly ('ar' | 'en')[];
  readonly lifecycle: LifecycleStatus;
  readonly readiness: 'not-ready' | 'blocked' | 'uat-ready' | 'live';
  readonly version: number;
}

export interface OrganizationReadiness {
  readonly organizationId: string;
  readonly tenantId: string;
  readonly ready: boolean;
  readonly blockers: readonly string[];
  readonly checkedAt: string;
}

export function createTenant(input: Omit<Tenant, 'version'>): Tenant {
  requireText(input.id, 'TENANT_ID_REQUIRED');
  requireText(input.reference, 'TENANT_REFERENCE_REQUIRED');
  requireText(input.name, 'TENANT_NAME_REQUIRED');
  return Object.freeze({ ...input, version: 1 });
}

export function createOrganization(input: Omit<Organization, 'version'>): Organization {
  requireText(input.id, 'ORGANIZATION_ID_REQUIRED');
  requireText(input.tenantId, 'TENANT_ID_REQUIRED');
  requireText(input.timezone, 'TIMEZONE_REQUIRED');
  if (input.languages.length === 0) throw new Error('LANGUAGE_REQUIRED');
  return Object.freeze({ ...input, languages: Object.freeze([...input.languages]), version: 1 });
}

function requireText(value: string, code: string): void {
  if (value.trim().length === 0) throw new Error(code);
}
