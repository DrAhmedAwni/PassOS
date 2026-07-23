import { describe, expect, it } from 'vitest';

import {
  CredentialTokenService,
  InMemoryCredentialRepository,
  InMemoryInvitationRepository,
  InMemoryPassRepository,
  InMemoryPublicPassLinkRepository,
  PassIssuanceService,
  PublicPassRateLimiter,
} from '@passos/application';
import { createStructuredLog, redactTelemetry } from '@passos/observability';

const tenantId = '11111111-1111-4111-8111-111111111111';

function fixture() {
  const invitations = new InMemoryInvitationRepository();
  const invitation = invitations.save({
    id: '99999999-9999-4999-8999-999999999999',
    tenantId,
    organizationId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    hostIdentityId: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    visitorIdentityId: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
    siteId: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
    validFrom: '2026-08-01T08:00:00.000Z',
    validUntil: '2026-08-01T12:00:00.000Z',
    purpose: 'Community visit',
    details: {},
    status: 'authorized',
    version: 3,
    deliveryAttempts: [],
    auditTrail: [],
    createdAt: '2026-07-30T12:00:00.000Z',
  });
  const service = new PassIssuanceService(
    invitations,
    new InMemoryPassRepository(),
    new InMemoryCredentialRepository(),
    new InMemoryPublicPassLinkRepository(),
    new CredentialTokenService(
      [{ id: 'online-v1', secret: Buffer.alloc(32, 11), state: 'active' }],
      'online-v1',
    ),
    new PublicPassRateLimiter(3, 60_000),
  );
  const issued = service.issue({
    tenantId,
    invitationId: invitation.id,
    idempotencyKey: 'issue-security-pass-001',
    actorId: 'approval-service',
    correlationId: 'correlation-us4-security',
    now: new Date('2026-08-01T09:00:00.000Z'),
  });
  return { issued, service };
}

describe('US4 accountless public Pass security', () => {
  it('uses generic denial for malformed, enumerated, unknown, and expired links', () => {
    const { issued, service } = fixture();
    for (const token of ['short', `${issued.publicLinkToken.slice(0, -1)}A`, 'A'.repeat(43)]) {
      expect(() =>
        service.openPublicPass({
          linkToken: token,
          clientKey: 'enumeration-client',
          locale: 'en',
          now: new Date('2026-08-01T09:05:00.000Z'),
        }),
      ).toThrowError('PUBLIC_PASS_NOT_AVAILABLE');
    }
    expect(() =>
      service.openPublicPass({
        linkToken: issued.publicLinkToken,
        clientKey: 'expired-link-client',
        locale: 'en',
        now: new Date('2026-08-02T13:00:00.000Z'),
      }),
    ).toThrowError('PUBLIC_PASS_NOT_AVAILABLE');
  });

  it('rate limits repeated public-link use without using the raw token as a key', () => {
    const { issued, service } = fixture();
    for (let attempt = 0; attempt < 3; attempt += 1) {
      service.openPublicPass({
        linkToken: issued.publicLinkToken,
        clientKey: 'abusive-client',
        locale: 'en',
        now: new Date('2026-08-01T09:05:00.000Z'),
      });
    }
    expect(() =>
      service.openPublicPass({
        linkToken: issued.publicLinkToken,
        clientKey: 'abusive-client',
        locale: 'en',
        now: new Date('2026-08-01T09:05:00.000Z'),
      }),
    ).toThrowError('PUBLIC_PASS_RATE_LIMITED');
  });

  it('redacts credential and link material from nested logs and cacheable output', () => {
    const { issued } = fixture();
    const attributes = redactTelemetry({
      credentialPresentation: issued.credentialPresentation,
      linkToken: issued.publicLinkToken,
      nested: { qrPresentation: issued.credentialPresentation },
    });
    expect(JSON.stringify(attributes)).not.toContain(issued.credentialPresentation);
    expect(JSON.stringify(attributes)).not.toContain(issued.publicLinkToken);
    const log = createStructuredLog('info', 'public.pass.opened', 'correlation-us4', attributes);
    expect(JSON.stringify(log)).not.toContain(issued.credentialPresentation);
  });
});
