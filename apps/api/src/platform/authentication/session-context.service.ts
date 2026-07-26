import type {
  OidcClaims,
  OidcTokenValidatorPort,
  SessionRevocationPort,
} from '@passos/application';

export type VerifiedAccountMembership = {
  accountId: string;
  tenantId: string;
  organizationIds: readonly string[];
  siteIds: readonly string[];
  roleCode: string;
  permissions: readonly string[];
  active: boolean;
  tenantActive: boolean;
  staffContexts: readonly VerifiedStaffContext[];
};

export type VerifiedStaffContext = {
  assignmentId: string;
  deviceId: string;
  organizationId: string;
  siteId: string;
  accessPointIds: readonly string[];
  directions: readonly ('entry' | 'exit')[];
  deviceApproved: boolean;
  deviceHealthy: boolean;
  shiftId?: string;
  shiftActive: boolean;
  shiftAccessPointId?: string;
  shiftDirection?: 'entry' | 'exit';
  shiftExpiresAt?: string;
};

export type VerifiedSessionContext = {
  claims: OidcClaims;
  memberships: readonly VerifiedAccountMembership[];
};

export interface AccountMembershipReader {
  findByOidcSubject(subject: string): Promise<readonly VerifiedAccountMembership[]>;
}

export class SessionContextService {
  constructor(
    private readonly tokens: OidcTokenValidatorPort,
    private readonly memberships: AccountMembershipReader,
    private readonly revocations: SessionRevocationPort,
  ) {}

  async authenticate(accessToken: string): Promise<VerifiedSessionContext> {
    const claims = await this.tokens.validate(accessToken);
    if (claims.sessionId !== undefined && (await this.revocations.isRevoked(claims.sessionId))) {
      throw new Error('SESSION_REVOKED');
    }
    const memberships = await this.memberships.findByOidcSubject(claims.subject);
    if (memberships.length === 0) throw new Error('ACCOUNT_NOT_PROVISIONED');
    return { claims, memberships };
  }

  requireTenant(
    session: VerifiedSessionContext,
    requestedTenantId: string | undefined,
  ): VerifiedAccountMembership {
    const tenantId = requestedTenantId?.trim();
    if (!tenantId) throw new Error('TENANT_CONTEXT_REQUIRED');
    const membership = session.memberships.find(
      (candidate) => candidate.tenantId === tenantId && candidate.active && candidate.tenantActive,
    );
    if (membership === undefined) throw new Error('TENANT_CONTEXT_FORBIDDEN');
    return membership;
  }
}
