export type AdminSession = {
  subject: string;
  memberships: readonly {
    accountId: string;
    tenantId: string;
    organizationIds: readonly string[];
    roleCode: string;
    permissions: readonly string[];
  }[];
};

export type AdminApi = ReturnType<typeof createAdminApi>;

export class AdminApiError extends Error {
  constructor(
    readonly code: string,
    readonly status: number,
  ) {
    super(code);
    this.name = 'AdminApiError';
  }
}

export function isAdminAuthenticationError(error: unknown): boolean {
  return error instanceof AdminApiError && error.status === 401;
}

export function createAdminApi(accessToken: string, tenantId?: string) {
  const baseUrl = apiBaseUrl();

  async function request<T>(
    path: string,
    init: RequestInit = {},
    includeTenant = true,
  ): Promise<T> {
    const response = await fetch(new URL(path, baseUrl), {
      ...init,
      headers: {
        accept: 'application/json',
        authorization: `Bearer ${accessToken}`,
        ...(includeTenant && tenantId !== undefined ? { 'x-tenant-id': tenantId } : {}),
        ...(init.body === undefined ? {} : { 'content-type': 'application/json' }),
        ...init.headers,
      },
    });
    const envelope = (await response.json()) as {
      success?: unknown;
      data?: unknown;
      errors?: readonly { code?: unknown }[];
    };
    if (!response.ok || envelope.success !== true) {
      const code = envelope.errors?.[0]?.code;
      throw new AdminApiError(
        typeof code === 'string' ? code : 'ADMIN_API_REJECTED',
        response.status,
      );
    }
    return envelope.data as T;
  }

  return {
    session: () => request<AdminSession>('/v1/auth/session', {}, false),
    dashboard: () => request<ClientDashboard>('/v1/client/dashboard'),
    tenants: () => request<readonly TenantSummary[]>('/v1/tenants', {}, false),
    createTenant: (input: { reference: string; name: string; administratorSubject: string }) =>
      request<TenantSummary & { administrator: ClientAdministratorSummary }>(
        '/v1/tenants',
        {
          method: 'POST',
          body: JSON.stringify(input),
        },
        false,
      ),
    roles: () =>
      request<{
        roles: readonly RoleSummary[];
        permissionCatalog: readonly string[];
      }>('/v1/access-admin/roles'),
    createRole: (input: {
      code: string;
      nameEn: string;
      nameAr: string;
      permissions: readonly string[];
    }) =>
      request<RoleSummary>('/v1/access-admin/roles', {
        method: 'POST',
        body: JSON.stringify(input),
      }),
    accounts: () => request<readonly AccountSummary[]>('/v1/access-admin/accounts'),
    provisionAccount: (input: {
      oidcSubject: string;
      displayName: string;
      email: string;
      phone?: string;
      accountType: 'user' | 'staff';
      organizationId: string;
      siteIds: readonly string[];
      invitationLimit?: number;
      reason: string;
    }) =>
      request('/v1/access-admin/accounts', {
        method: 'POST',
        body: JSON.stringify(input),
      }),
    issueEnrollment: () =>
      request<{ enrollment: { id: string; expiresAt: string }; code: string }>(
        '/v1/scanner-devices/enrollments',
        { method: 'POST', body: '{}' },
      ),
    enrollments: () => request<readonly EnrollmentSummary[]>('/v1/scanner-devices/enrollments'),
    devices: () => request<readonly DeviceSummary[]>('/v1/scanner-devices'),
    approveEnrollment: (
      enrollmentId: string,
      input: {
        decision: 'approve' | 'reject';
        reason: string;
        assignment: DeviceScope;
        minimumAppVersion: string;
        offlineEligible: boolean;
      },
    ) =>
      request(`/v1/scanner-devices/enrollments/${enrollmentId}/decision`, {
        method: 'POST',
        body: JSON.stringify(input),
      }),
    createStaffAssignment: (input: {
      operatorId: string;
      deviceIds: readonly string[];
      organizationId: string;
      siteId: string;
      accessPointIds: readonly string[];
      directions: readonly ('entry' | 'exit')[];
      effectiveAt: string;
      expiresAt: string;
    }) =>
      request('/v1/operator-shifts/assignments', {
        method: 'POST',
        body: JSON.stringify(input),
      }),
    organizations: () => request<readonly OrganizationSummary[]>('/v1/organizations'),
    createOrganization: (input: {
      reference: string;
      name: string;
      timezone: string;
      languages: readonly ('ar' | 'en')[];
    }) =>
      request<OrganizationSummary>('/v1/organizations', {
        method: 'POST',
        body: JSON.stringify(input),
      }),
    setupClient: (input: {
      clientReference: string;
      clientName: string;
      siteReference: string;
      siteName: string;
      gateReference: string;
      gateName: string;
      hostName: string;
      hostEmail: string;
      timezone: string;
    }) =>
      request('/v1/organizations/setup', {
        method: 'POST',
        body: JSON.stringify(input),
      }),
    sites: (organizationId: string) =>
      request<readonly SiteSummary[]>(
        `/v1/sites?organizationId=${encodeURIComponent(organizationId)}`,
      ),
    createSite: (input: {
      organizationId: string;
      reference: string;
      name: string;
      timezone: string;
    }) =>
      request<SiteSummary>('/v1/sites', {
        method: 'POST',
        body: JSON.stringify(input),
      }),
    accessPoints: (siteId: string) =>
      request<readonly AccessPointSummary[]>(
        `/v1/sites/${encodeURIComponent(siteId)}/access-points`,
      ),
    createAccessPoint: (
      siteId: string,
      input: {
        reference: string;
        name: string;
        directions: readonly ('entry' | 'exit')[];
      },
    ) =>
      request<AccessPointSummary>(`/v1/sites/${encodeURIComponent(siteId)}/access-points`, {
        method: 'POST',
        body: JSON.stringify(input),
      }),
    identities: (search = '') =>
      request<readonly IdentitySummary[]>(`/v1/identities?search=${encodeURIComponent(search)}`),
    createIdentity: (input: { displayName: string; contact: { email?: string; phone?: string } }) =>
      request<{ id: string }>('/v1/identities', {
        method: 'POST',
        body: JSON.stringify(input),
      }),
    createHostRelationship: (
      identityId: string,
      input: {
        organizationId: string;
        siteIds: readonly string[];
        validFrom: string;
        invitationLimit: number;
      },
    ) =>
      request(`/v1/identities/${encodeURIComponent(identityId)}/relationships`, {
        method: 'POST',
        body: JSON.stringify(input),
      }),
    invitations: () => request<readonly InvitationSummary[]>('/v1/invitations'),
    createInvitation: (input: CreateInvitationInput) =>
      request<InvitationSummary>('/v1/invitations', {
        method: 'POST',
        headers: {
          'x-organization-id': input.organizationId,
          'idempotency-key': crypto.randomUUID(),
        },
        body: JSON.stringify({
          hostIdentityId: input.hostIdentityId,
          visitor: input.visitor,
          visitWindow: input.visitWindow,
          destination: {
            siteId: input.siteId,
            ...(input.accessPointId === '' ? {} : { accessPointId: input.accessPointId }),
          },
          purpose: input.purpose,
        }),
      }),
    submitInvitation: (invitation: InvitationSummary) =>
      request<IssuedInvitation>(`/v1/invitations/${encodeURIComponent(invitation.id)}/submit`, {
        method: 'POST',
        headers: {
          'if-match': `"${invitation.version}"`,
          'idempotency-key': crypto.randomUUID(),
        },
        body: '{}',
      }),
    notifications: () => request<readonly NotificationSummary[]>('/v1/notifications'),
    retryNotification: (notificationId: string) =>
      request<NotificationSummary>(
        `/v1/notifications/${encodeURIComponent(notificationId)}/retry`,
        {
          method: 'POST',
          headers: { 'idempotency-key': crypto.randomUUID() },
          body: '{}',
        },
      ),
    passes: () => request<readonly PassSummary[]>('/v1/passes'),
    passHistory: (passId: string) =>
      request<readonly PassHistoryEntry[]>(`/v1/passes/${encodeURIComponent(passId)}/history`),
    revokePass: (pass: PassSummary, reason: string) =>
      request<PassSummary>(`/v1/passes/${encodeURIComponent(pass.id)}/revoke`, {
        method: 'POST',
        headers: { 'idempotency-key': crypto.randomUUID() },
        body: JSON.stringify({ expectedVersion: pass.version, reason }),
      }),
    reschedulePass: (
      pass: PassSummary,
      input: {
        validFrom: string;
        validUntil: string;
        siteId: string;
        accessPointId?: string;
        reason: string;
      },
    ) =>
      request<PassSummary>(`/v1/passes/${encodeURIComponent(pass.id)}/reschedule`, {
        method: 'POST',
        headers: { 'idempotency-key': crypto.randomUUID() },
        body: JSON.stringify({ ...input, expectedVersion: pass.version }),
      }),
    reissuePass: (pass: PassSummary) =>
      request<ReissuedPass>(`/v1/passes/${encodeURIComponent(pass.id)}/credentials`, {
        method: 'POST',
        headers: { 'idempotency-key': crypto.randomUUID() },
        body: '{}',
      }),
    approvals: () => request<readonly ApprovalSummary[]>('/v1/approvals'),
    decideApproval: (
      approval: ApprovalSummary,
      outcome: 'approve' | 'reject' | 'request-change',
      reason: string,
    ) =>
      request(`/v1/approvals/${encodeURIComponent(approval.id)}/decisions`, {
        method: 'POST',
        headers: {
          'idempotency-key': crypto.randomUUID(),
          'if-match': `"${approval.version}"`,
          'x-organization-id': approval.organizationId,
        },
        body: JSON.stringify({ outcome, reason }),
      }),
    supportSessions: () => request<readonly TenantSupportSession[]>('/v1/tenant/support-sessions'),
    approveSupport: (sessionId: string) =>
      request<TenantSupportSession>(
        `/v1/tenant/support-sessions/${encodeURIComponent(sessionId)}/approve`,
        { method: 'POST', body: '{}' },
      ),
    rejectSupport: (sessionId: string) =>
      request<TenantSupportSession>(
        `/v1/tenant/support-sessions/${encodeURIComponent(sessionId)}/reject`,
        { method: 'POST', body: '{}' },
      ),
    revokeSupport: (sessionId: string) =>
      request<TenantSupportSession>(
        `/v1/tenant/support-sessions/${encodeURIComponent(sessionId)}/revoke`,
        { method: 'POST', body: '{}' },
      ),
  };
}

export type TenantSupportSession = {
  id: string;
  platformActorId: string;
  purpose: string;
  scope: readonly string[];
  allowedActions: readonly string[];
  requestedAt: string;
  expiresAt: string;
  status: string;
  approvedBy?: string;
  extendsSessionId?: string;
};

export type RoleSummary = {
  code: string;
  nameEn: string;
  nameAr: string;
  permissions: readonly string[];
  systemRole: boolean;
  lifecycle: string;
};

export type TenantSummary = {
  id: string;
  reference: string;
  name: string;
  lifecycle: 'active' | 'limited' | 'suspended';
  version: number;
};

export type ClientAdministratorSummary = {
  accountId: string;
  oidcSubject: string;
  roleCode: 'client-admin';
};

export type AccountSummary = {
  id: string;
  oidcSubject: string;
  lifecycle: string;
  roles: readonly {
    assignmentId: string;
    roleCode: string;
    organizationIds: readonly string[];
    lifecycle: string;
  }[];
};

export type ClientDashboard = {
  tenant: {
    id: string;
    reference: string;
    name: string;
    lifecycle: string;
    subscriptionStatus: string;
    supportTier: string;
  };
  properties: readonly {
    id: string;
    name: string;
    lifecycle: string;
    readiness: string;
    sites: readonly {
      id: string;
      name: string;
      lifecycle: string;
      accessPoints: readonly { id: string; name: string; lifecycle: string }[];
    }[];
  }[];
  metrics: {
    accounts: number;
    users: number;
    staff: number;
    approvedDevices: number;
    passes: number;
    activePasses: number;
    scans30d: number;
    allowScans30d: number;
    denyScans30d: number;
    entries30d: number;
    exits30d: number;
    pendingSupport: number;
    activeSupport: number;
  };
  privacy: { aggregateOnly: true; personalDataIncluded: false };
  generatedAt: string;
};

export type EnrollmentSummary = {
  id: string;
  status: string;
  requestedAppVersion?: string;
  issuedAt: string;
  expiresAt: string;
};

export type DeviceScope = {
  organizationId: string;
  siteId: string;
  accessPointIds: readonly string[];
  directions: readonly ('entry' | 'exit')[];
};

export type DeviceSummary = {
  id: string;
  lifecycle: string;
  healthState: string;
  appVersion: string;
  assignment: DeviceScope;
  lastSeenAt?: string;
};

export type OrganizationSummary = {
  id: string;
  name: string;
  lifecycle: string;
};

export type SiteSummary = {
  id: string;
  organizationId: string;
  name: string;
  lifecycle: string;
};

export type AccessPointSummary = {
  id: string;
  siteId: string;
  name: string;
  directions: readonly ('entry' | 'exit')[];
  lifecycle: string;
};

export type IdentitySummary = {
  id: string;
  displayName: string;
  relationshipTypes: readonly string[];
  organizationIds: readonly string[];
  siteIds: readonly string[];
};

export type InvitationSummary = {
  id: string;
  organizationId: string;
  hostIdentityId: string;
  visitorIdentityId: string;
  visitorDisplayName: string;
  siteId: string;
  accessPointId?: string;
  validFrom: string;
  validUntil: string;
  purpose: string;
  status: string;
  version: number;
};

export type CreateInvitationInput = {
  organizationId: string;
  hostIdentityId: string;
  visitor: { displayName: string; email?: string; phone?: string };
  siteId: string;
  accessPointId: string;
  visitWindow: { validFrom: string; validUntil: string };
  purpose: string;
};

export type IssuedInvitation = {
  invitation: InvitationSummary;
  pass: { id: string; status: string };
  notificationIntent: { id: string; status: string; channel: 'email' | 'sms' };
  activationMaterial: {
    publicLinkToken: string;
    credentialPresentation: string;
  };
};

export type NotificationSummary = {
  id: string;
  passId: string;
  channel: 'email' | 'sms';
  status: string;
  attempts: number;
  maxAttempts: number;
  nextAttemptAt: string;
  lastSafeError?: string;
};

export type PassSummary = {
  id: string;
  organizationId: string;
  visitorIdentityId: string;
  siteId: string;
  accessPointId?: string;
  validFrom: string;
  validUntil: string;
  status: string;
  version: number;
};

export type ApprovalSummary = {
  id: string;
  invitationId: string;
  organizationId: string;
  siteId: string;
  visitWindow: { validFrom: string; validUntil: string };
  purpose: string;
  visitorReference: string;
  risk: 'standard' | 'elevated';
  expiresAt: string;
  version: number;
};

export type ReissuedPass = {
  pass: PassSummary;
  notificationIntent: NotificationSummary;
  activationMaterial: {
    publicLinkToken: string;
    credentialPresentation: string;
  };
};

export type PassHistoryEntry = {
  id: string;
  action: string;
  actorId: string;
  reason?: string;
  beforeStatus?: string;
  afterStatus: string;
  occurredAt: string;
};

function apiBaseUrl(): URL {
  const value = (import.meta.env as Record<string, unknown>).VITE_PASSOS_API_URL;
  const url = new URL(typeof value === 'string' ? value : '');
  const local =
    import.meta.env.DEV &&
    url.protocol === 'http:' &&
    ['localhost', '127.0.0.1'].includes(url.hostname);
  if (
    (url.protocol !== 'https:' && !local) ||
    url.username !== '' ||
    url.password !== '' ||
    url.search !== '' ||
    url.hash !== ''
  ) {
    throw new Error('ADMIN_API_URL_INVALID');
  }
  return new URL('/', url);
}
