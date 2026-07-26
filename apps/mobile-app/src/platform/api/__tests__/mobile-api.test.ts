import {
  acknowledgeDeliveredPass,
  activateDeliveredPass,
  createMobileIncident,
  createMobileVisitorInvitation,
  endMobileOperatorShift,
  getMobileSessionContext,
  getMobileHostContext,
  handoffMobileOperatorShift,
} from '../mobile-api';

describe('PassOS Mobile API', () => {
  it('opens a delivered Pass without sending the QR credential to the API', async () => {
    const fetchImplementation = successFetch(true);
    const credential = 'C'.repeat(43);
    const pass = await activateDeliveredPass(
      {
        baseUrl: new URL('https://api.passos.example/'),
        fetchImplementation,
        language: 'en',
      },
      { kind: 'pass', linkToken: 'L'.repeat(43), credential },
    );

    expect(pass).toMatchObject({
      id: 'pass-1',
      reference: 'PASS-000001',
      credential,
      status: 'active',
      acknowledgmentRequired: true,
      acknowledgmentVersion: 'visitor-instructions-v1',
      acknowledged: false,
    });
    const request = JSON.stringify(fetchImplementation.mock.calls);
    expect(request).not.toContain(credential);
    expect(request).toContain(`/v1/public/pass-links/${'L'.repeat(43)}`);
  });

  it('records instruction acknowledgment without sending a QR credential', async () => {
    const fetchImplementation = successFetch(true);
    await acknowledgeDeliveredPass(
      {
        baseUrl: new URL('https://api.passos.example/'),
        fetchImplementation,
        language: 'ar',
      },
      'L'.repeat(43),
      'visitor-instructions-v1',
    );
    expect(fetchImplementation).toHaveBeenCalledWith(
      new URL(
        `https://api.passos.example/v1/public/pass-links/${'L'.repeat(
          43,
        )}/acknowledgments`,
      ),
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          acknowledgmentVersion: 'visitor-instructions-v1',
        }),
      }),
    );
  });

  it('loads workforce context only with a bearer access token', async () => {
    const fetchImplementation = jest.fn(() =>
      Promise.resolve({
        ok: true,
        json: () =>
          Promise.resolve({
            success: true,
            data: {
              subject: 'owner-subject',
              expiresAt: '2026-07-25T00:00:00.000Z',
              assurance: ['mfa'],
              memberships: [
                {
                  accountId: 'account-1',
                  tenantId: 'tenant-1',
                  organizationIds: [],
                  roleCode: 'owner',
                  permissions: ['*'],
                  authority: {
                    active: true,
                    organizationIds: [],
                    permissions: ['*'],
                  },
                  entitlements: [
                    {
                      capability: 'scans:decide',
                      active: true,
                      source: 'access-truth',
                    },
                  ],
                  staffContexts: [],
                },
              ],
            },
          }),
      }),
    ) as unknown as jest.MockedFunction<typeof fetch>;
    const token = 'verified_access_token_0123456789';
    await expect(
      getMobileSessionContext(
        {
          baseUrl: new URL('https://api.passos.example'),
          fetchImplementation,
          language: 'en',
        },
        token,
      ),
    ).resolves.toMatchObject({ subject: 'owner-subject' });
    expect(fetchImplementation.mock.calls[0]?.[0]).toEqual(
      new URL('https://api.passos.example/v1/auth/session'),
    );
    expect(JSON.stringify(fetchImplementation.mock.calls[0]?.[1])).toContain(
      `"authorization":"Bearer ${token}"`,
    );
  });

  it('never enables a QR when the server says the credential is unusable', async () => {
    const pass = await activateDeliveredPass(
      {
        baseUrl: new URL('https://api.passos.example/'),
        fetchImplementation: successFetch(false),
        language: 'en',
      },
      {
        kind: 'pass',
        linkToken: 'L'.repeat(43),
        credential: 'C'.repeat(43),
      },
    );
    expect(pass).toMatchObject({ status: 'unavailable' });
    expect(pass).not.toHaveProperty('credential');
  });

  it('loads only the signed-in resident destinations and submits a visitor request', async () => {
    const hostFetch = jest.fn(() =>
      Promise.resolve({
        ok: true,
        json: () =>
          Promise.resolve({
            success: true,
            data: {
              identityId: 'identity-1',
              destinations: [
                {
                  organizationId: 'organization-1',
                  organizationName: 'Palm Compound',
                  siteId: 'site-1',
                  siteName: 'North Residence',
                  accessPointId: 'gate-1',
                  accessPointName: 'Main Gate',
                },
              ],
            },
          }),
      }),
    ) as unknown as jest.MockedFunction<typeof fetch>;
    await expect(
      getMobileHostContext(
        {
          baseUrl: new URL('https://api.passos.example/'),
          fetchImplementation: hostFetch,
          language: 'en',
        },
        { accessToken: 'resident_access_token', tenantId: 'tenant-1' },
      ),
    ).resolves.toMatchObject({ identityId: 'identity-1' });

    const invitationFetch = jest
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve({
            success: true,
            data: { id: 'invitation-1', version: 1 },
          }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve({
            success: true,
            data: { approval: { id: 'approval-1' } },
          }),
      }) as unknown as jest.MockedFunction<typeof fetch>;
    await expect(
      createMobileVisitorInvitation(
        {
          baseUrl: new URL('https://api.passos.example/'),
          fetchImplementation: invitationFetch,
          language: 'en',
        },
        {
          accessToken: 'resident_access_token',
          tenantId: 'tenant-1',
          hostIdentityId: 'identity-1',
          organizationId: 'organization-1',
          siteId: 'site-1',
          accessPointId: 'gate-1',
          visitorName: 'Visitor One',
          visitorEmail: 'visitor@example.com',
          validFrom: '2026-07-26T10:00:00.000Z',
          validUntil: '2026-07-26T13:00:00.000Z',
          purpose: 'Family visit',
        },
      ),
    ).resolves.toEqual({
      invitationId: 'invitation-1',
      status: 'pending-approval',
    });
    expect(invitationFetch).toHaveBeenCalledTimes(2);
    expect(invitationFetch.mock.calls[0]?.[0]).toEqual(
      new URL('https://api.passos.example/v1/invitations'),
    );
    expect(invitationFetch.mock.calls[1]?.[0]).toEqual(
      new URL('https://api.passos.example/v1/invitations/invitation-1/submit'),
    );
  });

  it('ends only the authenticated operator shift in the active tenant', async () => {
    const fetchImplementation = jest.fn(() =>
      Promise.resolve({
        ok: true,
        json: () =>
          Promise.resolve({
            success: true,
            data: {
              id: 'shift-1',
              status: 'ended',
              sessionExpiresAt: '2026-07-25T00:00:00.000Z',
            },
          }),
      }),
    ) as unknown as jest.MockedFunction<typeof fetch>;
    await expect(
      endMobileOperatorShift(
        {
          baseUrl: new URL('https://api.passos.example/'),
          fetchImplementation,
          language: 'en',
        },
        {
          accessToken: 'verified_access_token',
          tenantId: 'tenant-1',
          shiftId: 'shift-1',
          reason: 'Ended by assigned operator.',
        },
      ),
    ).resolves.toMatchObject({ id: 'shift-1', status: 'ended' });
    const request = fetchImplementation.mock.calls[0];
    expect(request?.[0]).toEqual(
      new URL('https://api.passos.example/v1/operator-shifts/shift-1/end'),
    );
    expect(request?.[1]?.method).toBe('POST');
    const headers = new Headers(request?.[1]?.headers);
    expect(headers.get('authorization')).toBe('Bearer verified_access_token');
    expect(headers.get('x-tenant-id')).toBe('tenant-1');
  });

  it('hands a shift to a freshly authenticated receiving staff member', async () => {
    const fetchImplementation = jest.fn(() =>
      Promise.resolve({
        ok: true,
        json: () =>
          Promise.resolve({
            success: true,
            data: {
              outgoing: {
                id: 'shift-outgoing',
                status: 'handed-off',
                sessionExpiresAt: '2026-07-25T00:00:00.000Z',
              },
              receiving: {
                id: 'shift-receiving',
                status: 'active',
                sessionExpiresAt: '2026-07-25T00:00:00.000Z',
              },
            },
          }),
      }),
    ) as unknown as jest.MockedFunction<typeof fetch>;
    await expect(
      handoffMobileOperatorShift(
        {
          baseUrl: new URL('https://api.passos.example/'),
          fetchImplementation,
          language: 'en',
        },
        {
          accessToken: 'receiving_staff_access_token',
          tenantId: 'tenant-1',
          outgoingShiftId: 'shift-outgoing',
          receivingAssignmentId: 'assignment-receiving',
          deviceId: 'device-1',
          deviceProof: 'signed-device-proof',
          organizationId: 'organization-1',
          siteId: 'site-1',
          accessPointId: 'gate-1',
          direction: 'entry',
        },
      ),
    ).resolves.toMatchObject({
      outgoing: { status: 'handed-off' },
      receiving: { status: 'active' },
    });
    const request = fetchImplementation.mock.calls[0];
    expect(request?.[0]).toEqual(
      new URL(
        'https://api.passos.example/v1/operator-shifts/shift-outgoing/handoff',
      ),
    );
    const headers = new Headers(request?.[1]?.headers);
    expect(headers.get('authorization')).toBe(
      'Bearer receiving_staff_access_token',
    );
    expect(headers.get('x-device-proof')).toBe('signed-device-proof');
  });

  it('creates an incident using references instead of QR presentation data', async () => {
    const fetchImplementation = jest.fn(() =>
      Promise.resolve({
        ok: true,
        json: () =>
          Promise.resolve({
            success: true,
            data: {
              id: 'incident-1',
              status: 'open',
              severity: 'medium',
              createdAt: '2026-07-24T12:00:00.000Z',
            },
          }),
      }),
    ) as unknown as jest.MockedFunction<typeof fetch>;
    await expect(
      createMobileIncident(
        {
          baseUrl: new URL('https://api.passos.example/'),
          fetchImplementation,
          language: 'en',
        },
        {
          accessToken: 'verified_access_token',
          tenantId: 'tenant-1',
          organizationId: 'organization-1',
          siteId: 'site-1',
          accessPointId: 'gate-1',
          deviceId: 'device-1',
          shiftId: 'shift-1',
          operatorId: 'operator-1',
          category: 'scan-review',
          severity: 'medium',
          summary: 'Scan review requires staff follow-up.',
          evidence: [
            {
              id: 'evidence-1',
              kind: 'decision',
              reference: 'decision-1',
              capturedAt: '2026-07-24T12:00:00.000Z',
            },
          ],
        },
      ),
    ).resolves.toMatchObject({ id: 'incident-1', status: 'open' });
    const body = fetchImplementation.mock.calls[0]?.[1]?.body;
    if (typeof body !== 'string') throw new Error('Expected JSON request body');
    expect(body).toContain('decision-1');
    expect(body.toLowerCase()).not.toContain('presentation');
  });
});

function successFetch(qrUsable: boolean): jest.MockedFunction<typeof fetch> {
  return jest.fn(() =>
    Promise.resolve({
      ok: true,
      json: () =>
        Promise.resolve({
          success: true,
          data: {
            passId: 'pass-1',
            reference: 'PASS-000001',
            status: 'active',
            locale: 'en',
            validFrom: '2026-07-24T00:00:00.000Z',
            validUntil: '2026-07-25T00:00:00.000Z',
            siteId: 'site-1',
            accessPointId: 'gate-1',
            qrUsable,
            acknowledgmentVersion: 'visitor-instructions-v1',
            acknowledged: false,
          },
          meta: { correlationId: 'correlation-1' },
          errors: [],
        }),
    }),
  ) as unknown as jest.MockedFunction<typeof fetch>;
}
