import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Inject,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import type { AuthenticatedRequest } from './authenticated-request.js';
import {
  PLATFORM_ROUTE,
  PUBLIC_ROUTE,
  SESSION_CONTEXT_SERVICE,
  SESSION_ROUTE,
} from './authentication.constants.js';
import {
  SessionContextService,
  type VerifiedAccountMembership,
  type VerifiedSessionContext,
} from './session-context.service.js';

@Injectable()
export class AuthenticationGuard implements CanActivate {
  private readonly logger = new Logger(AuthenticationGuard.name);

  constructor(
    @Inject(Reflector) private readonly reflector: Reflector,
    @Inject(SESSION_CONTEXT_SERVICE)
    private readonly sessions: SessionContextService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (this.metadata(context, PUBLIC_ROUTE)) return true;
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    try {
      const session = await this.sessions.authenticate(bearerToken(request.headers.authorization));
      request.verifiedSession = session;
      if (this.metadata(context, SESSION_ROUTE)) return true;
      if (this.metadata(context, PLATFORM_ROUTE)) {
        const owner = session.memberships.find(
          (candidate) =>
            candidate.roleCode === 'owner' &&
            candidate.active &&
            candidate.tenantActive &&
            candidate.permissions.includes('*'),
        );
        if (owner === undefined) throw new Error('PLATFORM_AUTHORITY_FORBIDDEN');
        attachVerifiedContext(request, session, owner);
        return true;
      }
      const membership = this.sessions.requireTenant(
        session,
        header(request, 'x-tenant-id') ?? request.params?.tenantId,
      );
      authorizeOrganization(membership, header(request, 'x-organization-id'));
      attachVerifiedContext(request, session, membership);
      return true;
    } catch (error) {
      if (
        error instanceof Error &&
        (error.message === 'TENANT_CONTEXT_REQUIRED' ||
          error.message === 'TENANT_CONTEXT_FORBIDDEN' ||
          error.message === 'ORGANIZATION_CONTEXT_FORBIDDEN' ||
          error.message === 'PLATFORM_AUTHORITY_FORBIDDEN')
      ) {
        throw new ForbiddenException('AUTHORIZATION_DENIED');
      }
      this.logger.warn(`Authentication rejected (${authenticationFailureCode(error)}).`);
      throw new UnauthorizedException('AUTHENTICATION_REQUIRED');
    }
  }

  private metadata(context: ExecutionContext, key: symbol): boolean {
    return (
      this.reflector.getAllAndOverride<boolean>(key, [context.getHandler(), context.getClass()]) ===
      true
    );
  }
}

function authenticationFailureCode(error: unknown): string {
  if (error instanceof Error) {
    const coded = error as Error & { code?: unknown };
    if (typeof coded.code === 'string' && /^[A-Z0-9_]+$/u.test(coded.code)) return coded.code;
    if (/^[A-Z0-9_]+$/u.test(error.message)) return error.message;
    return error.name.replaceAll(/[^A-Za-z0-9_-]/gu, '_').slice(0, 64) || 'ERROR';
  }
  return 'UNKNOWN';
}

function bearerToken(value: string | readonly string[] | undefined): string {
  const headerValue = typeof value === 'string' ? value : value?.[0];
  const match =
    typeof headerValue === 'string'
      ? /^Bearer ([A-Za-z0-9\-._~+/]+=*)$/u.exec(headerValue.trim())
      : null;
  if (match?.[1] === undefined) throw new Error('BEARER_TOKEN_REQUIRED');
  return match[1];
}

function header(request: AuthenticatedRequest, name: string): string | undefined {
  const value = request.headers[name];
  return Array.isArray(value) ? value[0] : value;
}

function authorizeOrganization(
  membership: VerifiedAccountMembership,
  organizationId: string | undefined,
): void {
  if (
    organizationId !== undefined &&
    membership.organizationIds.length > 0 &&
    !membership.organizationIds.includes(organizationId)
  ) {
    throw new Error('ORGANIZATION_CONTEXT_FORBIDDEN');
  }
}

function attachVerifiedContext(
  request: AuthenticatedRequest,
  session: VerifiedSessionContext,
  membership: VerifiedAccountMembership,
): void {
  const granted =
    membership.permissions.includes('*') || membership.permissions.includes('authenticated');
  request.verifiedMembership = membership;
  request.headers['x-actor-id'] = membership.accountId;
  request.headers['x-tenant-actor-id'] = membership.accountId;
  request.headers['x-operator-id'] = membership.accountId;
  request.headers['x-receiving-operator-id'] = membership.accountId;
  request.headers['x-tenant-permissions'] = membership.permissions.join(',');
  request.headers['x-permissions'] = membership.permissions.join(',');
  request.headers['x-platform-permissions'] = membership.permissions.join(',');
  request.headers['x-authorized-site-ids'] =
    membership.organizationIds.length === 0 ? '*' : membership.siteIds.join(',');
  request.headers['x-authorized-organization-ids'] =
    membership.organizationIds.length === 0 ? '*' : membership.organizationIds.join(',');
  const issuedAt = session.claims.issuedAt;
  request.headers['x-operator-authenticated-at'] = new Date(
    (issuedAt ?? Math.floor(Date.now() / 1000)) * 1000,
  ).toISOString();
  request.headers['x-operator-session-expires-at'] = new Date(
    session.claims.expiresAt * 1000,
  ).toISOString();
  const localFreshCredential =
    process.env.PASSOS_ENVIRONMENT === 'local' &&
    issuedAt !== undefined &&
    Date.now() / 1000 - issuedAt <= 10 * 60;
  if (
    issuedAt !== undefined &&
    (session.claims.assurance.includes('mfa') || localFreshCredential)
  ) {
    request.headers['x-step-up-at'] = new Date(issuedAt * 1000).toISOString();
  } else {
    delete request.headers['x-step-up-at'];
  }
  request.authorizationContext = {
    principal: {
      id: membership.accountId,
      kind: 'account',
      active: membership.active,
    },
    tenant: { id: membership.tenantId, active: membership.tenantActive },
    organization: {
      id: header(request, 'x-organization-id') ?? membership.tenantId,
      active: true,
    },
    permission: { required: 'authenticated', granted },
    authority: {
      active: true,
      inScope: true,
      actionAllowed: granted,
    },
    entitlement: { required: 'r1', active: true },
    lifecycle: { resourceActive: true },
    relationship: { required: false, eligible: true },
    assurance: { stepUpRequired: false, stepUpSatisfied: true },
    purpose: { required: false, supplied: true },
  };
}
