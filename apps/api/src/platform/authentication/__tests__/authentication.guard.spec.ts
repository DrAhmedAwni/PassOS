import type { ExecutionContext } from '@nestjs/common';
import { ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { describe, expect, it, vi } from 'vitest';

import { AuthenticationGuard } from '../authentication.guard.js';
import type { AuthenticatedRequest } from '../authenticated-request.js';
import { PLATFORM_ROUTE } from '../authentication.constants.js';
import {
  SessionContextService,
  type VerifiedAccountMembership,
} from '../session-context.service.js';

const verifiedMembership: VerifiedAccountMembership = {
  accountId: 'verified-owner',
  tenantId: 'tenant-1',
  organizationIds: [],
  siteIds: [],
  roleCode: 'owner',
  permissions: ['*'],
  active: true,
  tenantActive: true,
  staffContexts: [],
};

describe('AuthenticationGuard', () => {
  it('replaces caller-supplied authority headers with verified identity context', async () => {
    const request: AuthenticatedRequest = {
      headers: {
        authorization: 'Bearer verified.token.value.0123456789',
        'x-tenant-id': 'tenant-1',
        'x-actor-id': 'attacker',
        'x-platform-permissions': 'attacker:permission',
      },
    };
    const guard = guardWithMemberships([verifiedMembership]);

    await expect(guard.canActivate(httpContext(request))).resolves.toBe(true);
    expect(request.headers).toMatchObject({
      'x-actor-id': 'verified-owner',
      'x-operator-id': 'verified-owner',
      'x-platform-permissions': '*',
    });
    expect(request.authorizationContext?.principal.id).toBe('verified-owner');
  });

  it('does not allow a valid token to select an unrelated tenant', async () => {
    const request: AuthenticatedRequest = {
      headers: {
        authorization: 'Bearer verified.token.value.0123456789',
        'x-tenant-id': 'tenant-attacker',
      },
    };
    await expect(
      guardWithMemberships([verifiedMembership]).canActivate(httpContext(request)),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('attaches site scope independently from organization scope', async () => {
    const request: AuthenticatedRequest = {
      headers: {
        authorization: 'Bearer verified.token.value.0123456789',
        'x-tenant-id': 'tenant-1',
        'x-organization-id': 'organization-1',
      },
    };
    await guardWithMemberships([
      {
        ...verifiedMembership,
        organizationIds: ['organization-1'],
        siteIds: ['site-1', 'site-2'],
      },
    ]).canActivate(httpContext(request));

    expect(request.headers['x-authorized-organization-ids']).toBe('organization-1');
    expect(request.headers['x-authorized-site-ids']).toBe('site-1,site-2');
  });

  it('does not treat a tenant client administrator as a platform owner', async () => {
    const request: AuthenticatedRequest = {
      headers: { authorization: 'Bearer verified.token.value.0123456789' },
    };
    const clientAdministrator: VerifiedAccountMembership = {
      ...verifiedMembership,
      accountId: 'client-administrator',
      roleCode: 'client-admin',
    };

    await expect(
      guardWithMemberships([clientAdministrator]).canActivate(platformContext(request)),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('allows the platform owner to use platform administration routes', async () => {
    const request: AuthenticatedRequest = {
      headers: { authorization: 'Bearer verified.token.value.0123456789' },
    };

    await expect(
      guardWithMemberships([verifiedMembership]).canActivate(platformContext(request)),
    ).resolves.toBe(true);
  });
});

function guardWithMemberships(
  memberships: readonly VerifiedAccountMembership[],
): AuthenticationGuard {
  return new AuthenticationGuard(
    new Reflector(),
    new SessionContextService(
      {
        validate: vi.fn().mockResolvedValue({
          issuer: 'https://identity.passos.example',
          subject: 'owner-subject',
          audience: ['passos'],
          issuedAt: 1_721_817_600,
          expiresAt: 1_800_000_000,
          assurance: ['mfa'],
        }),
      },
      { findByOidcSubject: vi.fn().mockResolvedValue(memberships) },
      { isRevoked: vi.fn().mockResolvedValue(false) },
    ),
  );
}

function httpContext(request: AuthenticatedRequest): ExecutionContext {
  class ProtectedController {}
  const handler = () => undefined;
  return {
    getClass: () => ProtectedController,
    getHandler: () => handler,
    switchToHttp: () => ({
      getRequest: () => request,
      getResponse: () => undefined,
      getNext: () => undefined,
    }),
  } as unknown as ExecutionContext;
}

function platformContext(request: AuthenticatedRequest): ExecutionContext {
  const context = httpContext(request);
  Reflect.defineMetadata(PLATFORM_ROUTE, true, context.getHandler());
  return context;
}
