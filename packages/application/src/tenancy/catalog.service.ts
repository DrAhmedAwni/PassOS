import { randomUUID } from 'node:crypto';

import { createOrganization, createTenant, type Organization, type Tenant } from '@passos/domain';

export class TenantCatalogService {
  readonly #tenants = new Map<string, Tenant>();
  readonly #organizations = new Map<string, Organization>();

  provisionTenant(reference: string, name: string): Tenant {
    if ([...this.#tenants.values()].some((item) => item.reference === reference)) {
      throw new Error('TENANT_REFERENCE_CONFLICT');
    }
    const tenant = createTenant({
      id: randomUUID(),
      reference,
      name,
      lifecycle: 'active',
    });
    this.#tenants.set(tenant.id, tenant);
    return tenant;
  }

  listTenants(): readonly Tenant[] {
    return [...this.#tenants.values()];
  }

  getTenant(id: string): Tenant {
    const tenant = this.#tenants.get(id);
    if (tenant === undefined) throw new Error('TENANT_NOT_FOUND');
    return tenant;
  }

  updateTenantLifecycle(
    id: string,
    expectedVersion: number,
    lifecycle: Tenant['lifecycle'],
  ): Tenant {
    const current = this.getTenant(id);
    if (current.version !== expectedVersion) throw new Error('VERSION_CONFLICT');
    const updated = Object.freeze({
      ...current,
      lifecycle,
      version: current.version + 1,
    });
    this.#tenants.set(id, updated);
    return updated;
  }

  createOrganization(input: {
    readonly tenantId: string;
    readonly reference: string;
    readonly name: string;
    readonly timezone: string;
    readonly languages: readonly ('ar' | 'en')[];
  }): Organization {
    this.getTenant(input.tenantId);
    if (
      [...this.#organizations.values()].some(
        (item) => item.tenantId === input.tenantId && item.reference === input.reference,
      )
    ) {
      throw new Error('ORGANIZATION_REFERENCE_CONFLICT');
    }
    const organization = createOrganization({
      id: randomUUID(),
      ...input,
      lifecycle: 'draft',
      readiness: 'not-ready',
    });
    this.#organizations.set(organization.id, organization);
    return organization;
  }

  listOrganizations(tenantId: string): readonly Organization[] {
    return [...this.#organizations.values()].filter((item) => item.tenantId === tenantId);
  }

  getOrganization(id: string, tenantId: string): Organization {
    const organization = this.#organizations.get(id);
    if (organization?.tenantId !== tenantId) throw new Error('ORGANIZATION_NOT_FOUND');
    return organization;
  }
}
