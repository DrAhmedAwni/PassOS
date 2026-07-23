import { describe, expect, it } from 'vitest';

import { us2RouteContracts } from '../../apps/api/src/modules/invitations/contracts.js';

describe('US2 invitation API contract', () => {
  it('exposes identity, relationship, invitation, submission, and retry routes', () => {
    const routes = us2RouteContracts.map(({ method, path }) => `${method} ${path}`);
    expect(routes).toEqual(
      expect.arrayContaining([
        'GET /v1/identities',
        'POST /v1/identities',
        'GET /v1/identities/:identityId/relationships',
        'POST /v1/identities/:identityId/relationships',
        'GET /v1/invitations',
        'POST /v1/invitations',
        'POST /v1/invitations/:invitationId/submit',
        'POST /v1/notifications/:notificationId/retry',
      ]),
    );
  });

  it('requires tenant context and idempotency on every mutation', () => {
    for (const route of us2RouteContracts.filter((candidate) => candidate.method === 'POST')) {
      expect(route.tenantScoped).toBe(true);
      expect(route.idempotencyRequired).toBe(true);
      expect(route.validationErrors).toContain('VALIDATION_ERROR');
    }
  });
});
