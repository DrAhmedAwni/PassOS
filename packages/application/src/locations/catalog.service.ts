import { randomUUID } from 'node:crypto';

import { createAccessPoint, createSite, type AccessPoint, type Site } from '@passos/domain';

export class LocationCatalogService {
  readonly #sites = new Map<string, Site>();
  readonly #accessPoints = new Map<string, AccessPoint>();

  createSite(input: Omit<Site, 'id' | 'version' | 'lifecycle'>): Site {
    const site = createSite({ id: randomUUID(), ...input, lifecycle: 'active' });
    this.#sites.set(site.id, site);
    return site;
  }

  listSites(tenantId: string, organizationId?: string): readonly Site[] {
    return [...this.#sites.values()].filter(
      (site) =>
        site.tenantId === tenantId &&
        (organizationId === undefined || site.organizationId === organizationId),
    );
  }

  createAccessPoint(input: Omit<AccessPoint, 'id' | 'version' | 'lifecycle'>): AccessPoint {
    const site = this.#sites.get(input.siteId);
    if (site?.tenantId !== input.tenantId) throw new Error('SITE_NOT_FOUND');
    const accessPoint = createAccessPoint({
      id: randomUUID(),
      ...input,
      lifecycle: 'active',
    });
    this.#accessPoints.set(accessPoint.id, accessPoint);
    return accessPoint;
  }

  listAccessPoints(tenantId: string, siteId: string): readonly AccessPoint[] {
    const site = this.#sites.get(siteId);
    if (site?.tenantId !== tenantId) throw new Error('SITE_NOT_FOUND');
    return [...this.#accessPoints.values()].filter(
      (accessPoint) => accessPoint.tenantId === tenantId && accessPoint.siteId === siteId,
    );
  }
}
