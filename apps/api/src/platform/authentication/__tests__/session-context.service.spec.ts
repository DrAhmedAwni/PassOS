import { describe, expect, it, vi } from 'vitest';

import { SessionContextService } from '../session-context.service.js';

const claims = {
  issuer: 'https://identity.passos.example',
  subject: 'owner-subject',
  audience: ['passos'],
  expiresAt: 1_800_000_000,
  assurance: ['mfa'],
  sessionId: 'session-1',
};

describe('SessionContextService', () => {
  it('derives tenant membership from verified server records', async () => {
    const service = new SessionContextService(
      { validate: vi.fn().mockResolvedValue(claims) },
      {
        findByOidcSubject: vi.fn().mockResolvedValue([
          {
            accountId: 'account-1',
            tenantId: 'tenant-1',
            organizationIds: ['organization-1'],
            siteIds: ['site-1'],
            roleCode: 'owner',
            permissions: ['*'],
            active: true,
            tenantActive: true,
            staffContexts: [],
          },
        ]),
      },
      { isRevoked: vi.fn().mockResolvedValue(false) },
    );

    const session = await service.authenticate('verified-access-token');
    expect(service.requireTenant(session, 'tenant-1')).toMatchObject({
      accountId: 'account-1',
      roleCode: 'owner',
    });
    expect(() => service.requireTenant(session, 'attacker-tenant')).toThrow(
      'TENANT_CONTEXT_FORBIDDEN',
    );
  });

  it('fails closed for revoked sessions and unprovisioned subjects', async () => {
    const revoked = new SessionContextService(
      { validate: vi.fn().mockResolvedValue(claims) },
      { findByOidcSubject: vi.fn().mockResolvedValue([]) },
      { isRevoked: vi.fn().mockResolvedValue(true) },
    );
    await expect(revoked.authenticate('revoked-token')).rejects.toThrow('SESSION_REVOKED');

    const missing = new SessionContextService(
      { validate: vi.fn().mockResolvedValue({ ...claims, sessionId: undefined }) },
      { findByOidcSubject: vi.fn().mockResolvedValue([]) },
      { isRevoked: vi.fn().mockResolvedValue(false) },
    );
    await expect(missing.authenticate('unknown-token')).rejects.toThrow('ACCOUNT_NOT_PROVISIONED');
  });
});
