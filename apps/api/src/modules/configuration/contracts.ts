export interface RouteContract {
  readonly method: 'GET' | 'POST' | 'PATCH';
  readonly path: string;
  readonly tenantScoped: boolean;
  readonly idempotent: boolean;
}

export const us1RouteContracts: readonly RouteContract[] = Object.freeze([
  route('GET', '/v1/tenants'),
  route('POST', '/v1/tenants'),
  route('GET', '/v1/tenants/:tenantId'),
  route('PATCH', '/v1/tenants/:tenantId'),
  route('GET', '/v1/organizations'),
  route('POST', '/v1/organizations'),
  route('GET', '/v1/organizations/:organizationId/readiness'),
  route('POST', '/v1/organizations/:organizationId/readiness'),
  route('GET', '/v1/sites'),
  route('POST', '/v1/sites'),
  route('GET', '/v1/sites/:siteId/access-points'),
  route('POST', '/v1/sites/:siteId/access-points'),
  route('GET', '/v1/configuration-versions'),
  route('POST', '/v1/configuration-versions'),
  route('POST', '/v1/configuration-versions/:configurationVersionId/simulate'),
  route('POST', '/v1/configuration-versions/:configurationVersionId/publish'),
]);

function route(method: RouteContract['method'], path: string): RouteContract {
  return Object.freeze({
    method,
    path,
    tenantScoped: true,
    idempotent: method !== 'GET',
  });
}
