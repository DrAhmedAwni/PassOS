export type PlatformSession = {
  subject: string;
  memberships: readonly {
    accountId: string;
    tenantId: string;
    roleCode: string;
    permissions: readonly string[];
  }[];
};

export type TenantSummary = {
  id: string;
  reference: string;
  name: string;
  lifecycle: string;
  version: number;
};

export type CommercialSummary = {
  tenant: { id: string; reference: string; name: string; lifecycle: string };
  account: null | { id: string; externalReference: string | null; supportTier: string };
  subscription: null | {
    id: string;
    status: string;
    providerReference: string | null;
    effectiveFrom?: string;
    graceUntil?: string;
    lastProviderSyncAt?: string;
    providerHealth: string;
  };
  entitlements: readonly {
    id: string;
    capability: string;
    quantity: number;
    used: number;
    remaining: number;
    capacityExceeded: boolean;
  }[];
  readiness: {
    eligible: boolean;
    blockers: readonly string[];
    organizations: number;
    readyOrganizations: number;
  };
};

export type ImpactPreview = {
  currentState: string;
  proposedState: string;
  impact: string;
  accessTruthPreserved: boolean;
  affectedCapabilities: readonly string[];
};

export type SupportSession = {
  id: string;
  tenantId: string;
  platformActorId: string;
  purpose: string;
  scope: readonly string[];
  allowedActions: readonly string[];
  requestedAt: string;
  expiresAt: string;
  status: string;
  approvedBy?: string;
  approvedAt?: string;
  endedAt?: string;
  endReason?: string;
  extendsSessionId?: string;
};

export type AuditEvent = {
  id: string;
  tenantId: string;
  actorId: string;
  action: string;
  target: string;
  outcome: string;
  occurredAt: string;
  correlationId: string;
};

export type PlatformAnalytics = {
  scope: { from: string; to: string; tenantId?: string; timezone: 'UTC' };
  totals: {
    clients: number;
    activeClients: number;
    organizations: number;
    accounts: number;
    identities: number;
    invitations: number;
    qrPasses: number;
    activePasses: number;
    scanAttempts: number;
    allowScans: number;
    denyScans: number;
    reviewScans: number;
    entries: number;
    exits: number;
    offlineMovements: number;
    activeDevices: number;
    allowRate: number;
    movementConfirmationRate: number;
  };
  clients: readonly {
    tenantId: string;
    reference: string;
    name: string;
    lifecycle: string;
    supportTier: string;
    subscriptionStatus: string;
    organizations: number;
    accounts: number;
    identities: number;
    invitations: number;
    qrPasses: number;
    activePasses: number;
    scanAttempts: number;
    allowScans: number;
    denyScans: number;
    reviewScans: number;
    allowRate: number;
    entries: number;
    exits: number;
    offlineMovements: number;
    activeDevices: number;
    lastActivityAt?: string;
  }[];
  trend: readonly {
    date: string;
    qrPasses: number;
    scanAttempts: number;
    allowScans: number;
    denyScans: number;
    entries: number;
    exits: number;
  }[];
  privacy: {
    aggregateOnly: true;
    personalDataIncluded: false;
    credentialMaterialIncluded: false;
  };
  metricDefinitionVersion: string;
  generatedAt: string;
};

export type PlatformIntelligence = {
  health: {
    api: string;
    database: string;
    notificationDeliveryRate: number;
    notifications: { total: number; delivered: number; failed: number; deadLetter: number };
    outbox: { pending: number; failed: number; oldestPendingAt?: string };
    devices: { healthy: number; degraded: number; unavailable: number };
    subscriptionsInGrace: number;
    activeSupportSessions: number;
  };
  onboarding: readonly {
    tenantId: string;
    name: string;
    lifecycle: string;
    createdAt: string;
    progress: number;
    facts: Record<string, boolean>;
  }[];
  security: {
    openIncidents: number;
    criticalIncidents: number;
    activeRestrictions: number;
    pendingReviews: number;
    deniedOrFailedActions24h: number;
    failedDeviceIntegrity: number;
  };
  finance: {
    totalsByCurrency: readonly {
      currency: string;
      recurringMinor: number;
      outstandingMinor: number;
      paidMinor: number;
    }[];
    profiles: readonly {
      tenantId: string;
      tenantName: string;
      currency: string;
      billingCycle: string;
      basePriceMinor: number;
      passUnitPriceMinor: number;
      scanUnitPriceMinor: number;
      taxBasisPoints: number;
    }[];
    invoices: readonly {
      id: string;
      tenantId: string;
      tenantName: string;
      periodStart: string;
      periodEnd: string;
      currency: string;
      status: string;
      totalMinor: number;
      dueAt?: string;
    }[];
  };
  schedules: readonly {
    id: string;
    name: string;
    tenantId?: string;
    cadence: string;
    format: string;
    recipients: readonly string[];
    status: string;
    nextRunAt: string;
  }[];
  exportRuns: readonly {
    id: string;
    tenantId?: string;
    format: string;
    status: string;
    periodStart: string;
    periodEnd: string;
    requestedAt: string;
    completedAt?: string;
  }[];
  generatedAt: string;
};

export function createPlatformApi(accessToken: string) {
  const baseUrl = required('VITE_PASSOS_PLATFORM_API_URL');
  async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
    const response = await fetch(new URL(path, baseUrl), {
      ...init,
      headers: {
        accept: 'application/json',
        authorization: `Bearer ${accessToken}`,
        ...(init.body === undefined ? {} : { 'content-type': 'application/json' }),
        ...init.headers,
      },
    });
    const body = (await response.json()) as {
      success?: boolean;
      data?: T;
      errors?: readonly { code?: string }[];
    };
    if (!response.ok || body.success !== true || body.data === undefined) {
      throw new Error(body.errors?.[0]?.code ?? 'PLATFORM_API_REJECTED');
    }
    return body.data;
  }
  const tenantPath = (tenantId: string) =>
    `/v1/platform/commercial/tenants/${encodeURIComponent(tenantId)}`;
  return {
    session: () => request<PlatformSession>('/v1/auth/session'),
    tenants: () => request<readonly TenantSummary[]>('/v1/tenants'),
    createTenant: (input: {
      reference: string;
      name: string;
      administratorSubject: string;
      compound: { reference: string; name: string };
      site: { reference: string; name: string };
      gate: { reference: string; name: string };
      timezone: string;
    }) =>
      request<TenantSummary>('/v1/tenants', {
        method: 'POST',
        body: JSON.stringify(input),
      }),
    commercialSummary: (tenantId: string) =>
      request<CommercialSummary>(`${tenantPath(tenantId)}/summary`),
    configurePackage: (
      tenantId: string,
      input: {
        supportTier: 'standard' | 'priority' | 'enterprise';
        providerReference?: string;
        packageLines: readonly { capability: string; quantity: number }[];
      },
    ) =>
      request<CommercialSummary>(`${tenantPath(tenantId)}/provision`, {
        method: 'POST',
        body: JSON.stringify(input),
      }),
    previewLifecycle: (tenantId: string, state: string) =>
      request<ImpactPreview>(`${tenantPath(tenantId)}/impact-preview`, {
        method: 'POST',
        body: JSON.stringify({ state }),
      }),
    applyLifecycle: (tenantId: string, state: string, reasonCode: string) =>
      request(`${tenantPath(tenantId)}/lifecycle/${encodeURIComponent(state)}`, {
        method: 'POST',
        body: JSON.stringify({ reasonCode }),
      }),
    updateProvider: (
      tenantId: string,
      input: { status: string; providerReference?: string; graceUntil?: string },
    ) =>
      request(`${tenantPath(tenantId)}/provider-state`, {
        method: 'POST',
        body: JSON.stringify(input),
      }),
    supportSessions: (tenantId: string) =>
      request<readonly SupportSession[]>(
        `/v1/platform/support-sessions?tenantId=${encodeURIComponent(tenantId)}`,
      ),
    requestSupport: (input: {
      tenantId: string;
      purpose: string;
      scope: readonly string[];
      allowedActions: readonly string[];
      durationMinutes: number;
    }) =>
      request<SupportSession>('/v1/platform/support-sessions', {
        method: 'POST',
        body: JSON.stringify(input),
      }),
    extendSupport: (sessionId: string, durationMinutes: number) =>
      request<SupportSession>(
        `/v1/platform/support-sessions/${encodeURIComponent(sessionId)}/extend`,
        { method: 'POST', body: JSON.stringify({ durationMinutes }) },
      ),
    endSupport: (sessionId: string) =>
      request<SupportSession>(
        `/v1/platform/support-sessions/${encodeURIComponent(sessionId)}/end`,
        { method: 'POST', body: '{}' },
      ),
    audit: (tenantId?: string) =>
      request<readonly AuditEvent[]>(
        `/v1/platform/commercial/audit${
          tenantId === undefined ? '' : `?tenantId=${encodeURIComponent(tenantId)}`
        }`,
      ),
    analytics: (input: { from: string; to: string; tenantId?: string }) => {
      const query = new URLSearchParams({ from: input.from, to: input.to });
      if (input.tenantId !== undefined) query.set('tenantId', input.tenantId);
      return request<PlatformAnalytics>(`/v1/platform/analytics/overview?${query.toString()}`);
    },
    intelligence: () => request<PlatformIntelligence>('/v1/platform/intelligence/overview'),
    configureBilling: (
      tenantId: string,
      input: {
        currency: string;
        billingCycle: 'monthly' | 'annual';
        basePriceMinor: number;
        passUnitPriceMinor: number;
        scanUnitPriceMinor: number;
        taxBasisPoints: number;
      },
    ) =>
      request(`/v1/platform/intelligence/billing/tenants/${encodeURIComponent(tenantId)}/profile`, {
        method: 'POST',
        body: JSON.stringify(input),
      }),
    createInvoice: (
      tenantId: string,
      input: { periodStart: string; periodEnd: string; issue: boolean },
    ) =>
      request(
        `/v1/platform/intelligence/billing/tenants/${encodeURIComponent(tenantId)}/invoices`,
        {
          method: 'POST',
          body: JSON.stringify(input),
        },
      ),
    createAnalyticsSchedule: (input: {
      name: string;
      tenantId?: string;
      cadence: 'daily' | 'weekly' | 'monthly';
      format: 'csv' | 'json';
      recipients: readonly string[];
    }) =>
      request('/v1/platform/intelligence/analytics-schedules', {
        method: 'POST',
        body: JSON.stringify(input),
      }),
    setAnalyticsScheduleStatus: (scheduleId: string, status: 'active' | 'paused') =>
      request(
        `/v1/platform/intelligence/analytics-schedules/${encodeURIComponent(scheduleId)}/${status}`,
        { method: 'POST', body: '{}' },
      ),
    runAnalyticsExport: (input: { tenantId?: string; format: 'csv' | 'json' }) =>
      request('/v1/platform/intelligence/analytics-exports', {
        method: 'POST',
        body: JSON.stringify(input),
      }),
  };
}

function required(name: string): string {
  const value = (import.meta.env as Record<string, unknown>)[name];
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new Error(`${name}_REQUIRED`);
  }
  return value.trim();
}
