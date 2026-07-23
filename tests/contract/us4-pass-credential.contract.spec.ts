import { describe, expect, it } from 'vitest';

import { us4PassRouteContracts } from '../../apps/api/src/modules/passes/contracts.js';

describe('US4 Pass, Credential, and public-link contracts', () => {
  it('separates Pass management, credential replacement, and public access', () => {
    const routes = us4PassRouteContracts.map(({ method, path }) => `${method} ${path}`);
    expect(routes).toEqual(
      expect.arrayContaining([
        'GET /v1/passes',
        'GET /v1/passes/:passId',
        'POST /v1/passes/:passId/revoke',
        'POST /v1/passes/:passId/credentials',
        'GET /v1/public/pass-links/:linkToken',
      ]),
    );
  });

  it('requires abuse controls and forbids token logging or caching', () => {
    const publicRoute = us4PassRouteContracts.find((route) => 'public' in route);
    expect(publicRoute).toMatchObject({
      public: true,
      rateLimited: true,
      cacheControl: 'no-store',
      tokenInLogs: false,
    });
  });

  it('requires idempotent credential replacement that rotates the prior credential', () => {
    const replacement = us4PassRouteContracts.find((route) => route.path.endsWith('/credentials'));
    expect(replacement).toMatchObject({
      idempotencyRequired: true,
      rotatesPriorCredential: true,
    });
  });
});
