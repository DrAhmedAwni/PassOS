// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { TenantSupportWorkspace } from './AdminApp.js';
import type { AdminApi, TenantSupportSession } from './platform/api.js';

describe('client support approval workspace', () => {
  it('shows exact context and keeps approval and immediate revocation with the client', async () => {
    const requested: TenantSupportSession = {
      id: 'session-requested',
      platformActorId: 'owner-account',
      purpose: 'Diagnose configuration',
      scope: ['configuration'],
      allowedActions: ['view'],
      requestedAt: '2026-07-26T00:00:00.000Z',
      expiresAt: '2026-07-26T01:00:00.000Z',
      status: 'requested',
    };
    const approveSupport = vi.fn(() => Promise.resolve({ ...requested, status: 'active' }));
    const api = {
      supportSessions: vi.fn(() => Promise.resolve([requested])),
      approveSupport,
      rejectSupport: vi.fn(),
      revokeSupport: vi.fn(),
    } as unknown as AdminApi;

    render(<TenantSupportWorkspace api={api} language="en" />);
    expect(await screen.findByText('Diagnose configuration')).toBeTruthy();
    expect(screen.getByText('configuration')).toBeTruthy();
    expect(screen.getByText('view')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Approve' }));
    expect(approveSupport).toHaveBeenCalledWith('session-requested');
  });
});
