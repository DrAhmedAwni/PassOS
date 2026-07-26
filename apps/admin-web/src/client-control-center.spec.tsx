// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AdminApp } from './AdminApp.js';

vi.mock('./platform/auth.js', () => ({
  adminAuthConfigured: () => true,
  restoreAdminUser: () => Promise.resolve({ access_token: 'client-token' }),
  resetAdminAuthentication: vi.fn(),
  signInAdmin: vi.fn(),
  signOutAdmin: vi.fn(),
}));

const dashboard = {
  tenant: {
    id: '10000000-0000-4000-8000-000000000001',
    reference: 'green-valley',
    name: 'Green Valley Client',
    lifecycle: 'active',
    subscriptionStatus: 'active',
    supportTier: 'priority',
  },
  properties: [
    {
      id: '20000000-0000-4000-8000-000000000001',
      name: 'Green Valley Compound',
      lifecycle: 'active',
      readiness: 'draft',
      sites: [
        {
          id: '30000000-0000-4000-8000-000000000001',
          name: 'Main Building',
          lifecycle: 'active',
          accessPoints: [
            {
              id: '40000000-0000-4000-8000-000000000001',
              name: 'Main Gate',
              lifecycle: 'active',
            },
          ],
        },
      ],
    },
  ],
  metrics: {
    accounts: 3,
    users: 1,
    staff: 1,
    approvedDevices: 1,
    passes: 4,
    activePasses: 2,
    scans30d: 10,
    allowScans30d: 8,
    denyScans30d: 2,
    entries30d: 6,
    exits30d: 4,
    pendingSupport: 0,
    activeSupport: 0,
  },
  privacy: { aggregateOnly: true, personalDataIncluded: false },
  generatedAt: '2026-07-26T00:00:00.000Z',
};
const assignedProperty = dashboard.properties[0]!;
const assignedSite = assignedProperty.sites[0]!;

describe('finalized Client Control Center', () => {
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
                subject: 'client-admin-local',
                memberships: [
                  {
                    accountId: 'client-admin-account',
                    tenantId: dashboard.tenant.id,
                    organizationIds: [assignedProperty.id],
                    roleCode: 'client-admin',
                    permissions: [
                      'authenticated',
                      'accounts:manage',
                      'scanner-devices:manage',
                      'operator-assignments:manage',
                      'invitations:approve',
                      'passes:view',
                      'reports:view',
                      'support:view',
                    ],
                  },
                ],
              }
            : path === '/v1/client/dashboard'
              ? dashboard
              : path === '/v1/organizations'
                ? dashboard.properties.map((property) => ({
                    id: property.id,
                    name: property.name,
                    lifecycle: property.lifecycle,
                  }))
                : path === '/v1/sites'
                  ? assignedProperty.sites
                  : path.endsWith('/access-points')
                    ? assignedSite.accessPoints
                    : path === '/v1/access-admin/accounts'
                      ? []
                      : path === '/v1/scanner-devices/enrollments'
                        ? []
                        : path === '/v1/scanner-devices'
                          ? []
                          : path === '/v1/passes'
                            ? []
                            : path === '/v1/approvals'
                              ? []
                              : path === '/v1/tenant/support-sessions'
                                ? []
                                : [];
        return Promise.resolve(
          new Response(JSON.stringify({ success: true, data }), {
            status: 200,
            headers: { 'content-type': 'application/json' },
          }),
        );
      }),
    );
  });

  it('keeps properties read-only and exposes users, staff, activity, support, and Arabic', async () => {
    render(<AdminApp />);
    await screen.findByRole('heading', { name: 'Green Valley Client' });
    expect(screen.getByText('Green Valley Compound')).toBeTruthy();
    expect(screen.getByText('Main Gate')).toBeTruthy();
    expect(screen.getByText('Read only')).toBeTruthy();
    expect(screen.queryByText('Create compound setup')).toBeNull();
    expect(screen.queryByText('Create and issue pass')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Users & staff' }));
    await screen.findByRole('heading', { name: 'Users and staff accounts' });
    expect(screen.getByRole('button', { name: 'Create account' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Staff devices' }));
    await screen.findByRole('heading', { name: 'Staff phones and gate assignment' });
    expect(screen.getByRole('button', { name: 'Create code' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Visitor approvals' }));
    await screen.findByRole('heading', { name: 'Visitor approvals' });
    expect(screen.getByText('No visitor requests are waiting.')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Access activity' }));
    await screen.findByRole('heading', { name: 'Pass and scan activity' });
    expect(screen.getByText(/Residents create visitor invitations/u)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Support access' }));
    await screen.findByRole('heading', { name: 'Support access approvals' });

    fireEvent.click(screen.getByRole('button', { name: 'العربية' }));
    expect(screen.getByRole('button', { name: 'المستخدمون والموظفون' })).toBeTruthy();
  });
});
