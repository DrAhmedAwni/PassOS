export interface VerifiedMembership {
  readonly tenantId: string;
  readonly organizationIds: readonly string[];
  readonly active: boolean;
}

export interface TenantContextRequest {
  readonly requestedTenantId?: string;
  readonly requestedOrganizationId?: string;
  readonly memberships: readonly VerifiedMembership[];
}

export interface VerifiedTenantContext {
  readonly tenantId: string;
  readonly organizationId?: string;
}

export function resolveTenantContext(request: TenantContextRequest): VerifiedTenantContext {
  const requestedTenantId = request.requestedTenantId?.trim();
  if (requestedTenantId === undefined || requestedTenantId.length === 0) {
    throw new Error('TENANT_CONTEXT_REQUIRED');
  }
  const membership = request.memberships.find(
    (candidate) => candidate.active && candidate.tenantId === requestedTenantId,
  );
  if (membership === undefined) {
    throw new Error('TENANT_CONTEXT_FORBIDDEN');
  }
  if (
    request.requestedOrganizationId !== undefined &&
    !membership.organizationIds.includes(request.requestedOrganizationId)
  ) {
    throw new Error('ORGANIZATION_CONTEXT_FORBIDDEN');
  }
  return {
    tenantId: membership.tenantId,
    ...(request.requestedOrganizationId === undefined
      ? {}
      : { organizationId: request.requestedOrganizationId }),
  };
}
