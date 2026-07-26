// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { App } from './main.js';

vi.mock('./platform/auth.js', () => ({
  restorePlatformUser: vi.fn(() => Promise.resolve({ access_token: 'owner-token' })),
  signInPlatform: vi.fn(),
  signOutPlatform: vi.fn(),
}));

const tenant = {
  id: '00000000-0000-4000-8000-000000000002',
  reference: 'client-a',
  name: 'Client A',
  lifecycle: 'active',
  version: 1,
};

describe('runtime Platform Owner portal', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'fetch',
      vi.fn((input: URL | RequestInfo) => {
        const address =
          input instanceof URL ? input.href : input instanceof Request ? input.url : input;
        const path = new URL(address).pathname;
        const data =
          path === '/v1/auth/session'
            ? {
                subject: 'owner-local',
                memberships: [
                  {
                    accountId: 'owner-account',
                    tenantId: 'owner-tenant',
                    roleCode: 'owner',
                    permissions: ['*'],
                  },
                ],
              }
            : path === '/v1/tenants'
              ? [tenant]
              : path === '/v1/platform/analytics/overview'
                ? {
                    scope: {
                      from: '2026-06-26T00:00:00.000Z',
                      to: '2026-07-26T00:00:00.000Z',
                      timezone: 'UTC',
                    },
                    totals: {
                      clients: 1,
                      activeClients: 1,
                      organizations: 1,
                      accounts: 10,
                      identities: 100,
                      invitations: 50,
                      qrPasses: 40,
                      activePasses: 8,
                      scanAttempts: 70,
                      allowScans: 60,
                      denyScans: 10,
                      reviewScans: 0,
                      entries: 30,
                      exits: 25,
                      offlineMovements: 2,
                      activeDevices: 4,
                      allowRate: 85.7,
                      movementConfirmationRate: 91.7,
                    },
                    clients: [],
                    trend: [
                      {
                        date: '2026-07-25',
                        qrPasses: 4,
                        scanAttempts: 7,
                        allowScans: 6,
                        denyScans: 1,
                        entries: 3,
                        exits: 2,
                      },
                    ],
                    privacy: {
                      aggregateOnly: true,
                      personalDataIncluded: false,
                      credentialMaterialIncluded: false,
                    },
                    metricDefinitionVersion: '1.0.0',
                    generatedAt: '2026-07-26T00:00:00.000Z',
                  }
                : path === '/v1/platform/intelligence/overview'
                  ? {
                      health: {
                        api: 'healthy',
                        database: 'healthy',
                        notificationDeliveryRate: 98.5,
                        notifications: { total: 100, delivered: 98, failed: 1, deadLetter: 1 },
                        outbox: { pending: 0, failed: 0 },
                        devices: { healthy: 4, degraded: 1, unavailable: 0 },
                        subscriptionsInGrace: 0,
                        activeSupportSessions: 0,
                      },
                      onboarding: [
                        {
                          tenantId: tenant.id,
                          name: tenant.name,
                          lifecycle: 'active',
                          createdAt: '2026-07-01T00:00:00.000Z',
                          progress: 83,
                          facts: {
                            administrator: true,
                            organization: true,
                            location: true,
                            entitlement: true,
                            device: false,
                            readiness: true,
                          },
                        },
                      ],
                      security: {
                        openIncidents: 0,
                        criticalIncidents: 0,
                        activeRestrictions: 1,
                        pendingReviews: 0,
                        deniedOrFailedActions24h: 2,
                        failedDeviceIntegrity: 0,
                      },
                      finance: {
                        totalsByCurrency: [
                          {
                            currency: 'EGP',
                            recurringMinor: 100000,
                            outstandingMinor: 0,
                            paidMinor: 0,
                          },
                        ],
                        profiles: [],
                        invoices: [],
                      },
                      schedules: [],
                      exportRuns: [],
                      generatedAt: '2026-07-26T00:00:00.000Z',
                    }
                  : path.endsWith('/summary')
                    ? {
                        tenant,
                        account: {
                          id: 'account-a',
                          externalReference: 'provider-a',
                          supportTier: 'priority',
                        },
                        subscription: {
                          id: 'subscription-a',
                          status: 'active',
                          providerReference: 'provider-a',
                          providerHealth: 'healthy',
                        },
                        entitlements: [
                          {
                            id: 'entitlement-a',
                            capability: 'visitor-passes',
                            quantity: 1000,
                            used: 25,
                            remaining: 975,
                            capacityExceeded: false,
                          },
                        ],
                        readiness: {
                          eligible: true,
                          blockers: [],
                          organizations: 1,
                          readyOrganizations: 1,
                        },
                      }
                    : path === '/v1/platform/support-sessions'
                      ? []
                      : [];
        return Promise.resolve(
          new Response(JSON.stringify({ success: true, data, errors: [] }), {
            status: 200,
            headers: { 'content-type': 'application/json' },
          }),
        );
      }),
    );
  });

  it('renders real commercial, provider, lifecycle, support, audit, and Arabic navigation', async () => {
    render(<App />);
    await screen.findByRole('heading', { name: 'Platform Owner' });
    await screen.findByText('QR passes created');
    expect(screen.getByText('Scan attempts')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Daily usage trend' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Client usage comparison' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Entitlements & lifecycle' }));
    await screen.findByRole('heading', { name: 'Package, modules, and capacity' });
    expect(screen.getByRole('heading', { name: 'Provider sync and degradation' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Lifecycle impact preview' })).toBeTruthy();
    await waitFor(() => expect(screen.getByText('healthy')).toBeTruthy());

    fireEvent.click(screen.getByRole('button', { name: 'Support access' }));
    await screen.findByRole('heading', { name: 'Request scoped support access' });
    expect(screen.getByText(/client administrator must approve/u)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Audit evidence' }));
    await screen.findByRole('heading', { name: 'Platform action evidence' });

    fireEvent.click(screen.getByRole('button', { name: 'Platform health' }));
    await screen.findByText('Notification delivery (24h)');
    expect(screen.getByRole('heading', { name: 'Operational detail' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Client onboarding' }));
    await screen.findByRole('heading', { name: 'Client A' });
    expect(screen.getByText('Scanner')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Security & privacy' }));
    await screen.findByText('Open incidents');
    expect(screen.getByText('Failed device integrity')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Revenue & billing' }));
    await screen.findByRole('heading', { name: 'Client pricing' });
    expect(screen.getByRole('heading', { name: 'Invoice history' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Scheduled reports' }));
    await screen.findByRole('heading', { name: 'Create report schedule' });
    expect(screen.getByRole('button', { name: 'Run now' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'العربية' }));
    expect(screen.getByRole('button', { name: 'الباقات ودورة الحياة' })).toBeTruthy();
  });
});
