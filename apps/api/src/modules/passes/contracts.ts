export const us4PassRouteContracts = [
  {
    method: 'GET',
    path: '/v1/passes',
    tenantScoped: true,
    minimumDisclosure: true,
  },
  {
    method: 'GET',
    path: '/v1/passes/:passId',
    tenantScoped: true,
    minimumDisclosure: true,
  },
  {
    method: 'POST',
    path: '/v1/passes/:passId/revoke',
    tenantScoped: true,
    idempotencyRequired: true,
  },
  {
    method: 'POST',
    path: '/v1/passes/:passId/credentials',
    tenantScoped: true,
    idempotencyRequired: true,
    rotatesPriorCredential: true,
  },
  {
    method: 'GET',
    path: '/v1/public/pass-links/:linkToken',
    public: true,
    rateLimited: true,
    cacheControl: 'no-store',
    tokenInLogs: false,
  },
] as const;
