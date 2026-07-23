import { describe, expect, it } from 'vitest';

import { us1RouteContracts } from '../../apps/api/src/modules/configuration/contracts.js';

describe('US1 configuration API contract', () => {
  it('exposes every governed setup route under /v1', () => {
    expect(us1RouteContracts).toEqual(
      expect.arrayContaining(
        [
          { method: 'GET', path: '/v1/tenants' },
          { method: 'POST', path: '/v1/tenants' },
          { method: 'GET', path: '/v1/tenants/:tenantId' },
          { method: 'PATCH', path: '/v1/tenants/:tenantId' },
          { method: 'GET', path: '/v1/organizations' },
          { method: 'POST', path: '/v1/organizations' },
          { method: 'GET', path: '/v1/organizations/:organizationId/readiness' },
          { method: 'POST', path: '/v1/organizations/:organizationId/readiness' },
          { method: 'GET', path: '/v1/sites' },
          { method: 'POST', path: '/v1/sites' },
          { method: 'GET', path: '/v1/sites/:siteId/access-points' },
          { method: 'POST', path: '/v1/sites/:siteId/access-points' },
          { method: 'GET', path: '/v1/configuration-versions' },
          { method: 'POST', path: '/v1/configuration-versions' },
          {
            method: 'POST',
            path: '/v1/configuration-versions/:configurationVersionId/simulate',
          },
          {
            method: 'POST',
            path: '/v1/configuration-versions/:configurationVersionId/publish',
          },
        ].map((route) => expect.objectContaining(route)),
      ),
    );
  });

  it('requires tenant context and concurrency/idempotency controls on mutations', () => {
    for (const route of us1RouteContracts.filter((candidate) => candidate.method !== 'GET')) {
      expect(route.tenantScoped).toBe(true);
      expect(route.idempotent).toBe(true);
    }
  });
});
