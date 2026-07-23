import { createHash } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import {
  ChangePassUseCase,
  CredentialTokenService,
  InMemoryCredentialRepository,
  InMemoryInvitationRepository,
  InMemoryPassChangeNotifications,
  InMemoryPassRepository,
  InMemoryPublicPassLinkRepository,
  PassIssuanceService,
} from '@passos/application';

export function passChangeFixture() {
  const passes = new InMemoryPassRepository();
  const credentials = new InMemoryCredentialRepository();
  const links = new InMemoryPublicPassLinkRepository();
  const tokens = new CredentialTokenService(
    [{ id: 'test-key', secret: createHash('sha256').update('us9-test').digest(), state: 'active' }],
    'test-key',
  );
  const issuance = new PassIssuanceService(
    new InMemoryInvitationRepository(),
    passes,
    credentials,
    links,
    tokens,
  );
  const pass = passes.save({
    id: 'pass-1',
    tenantId: 'tenant-1',
    organizationId: 'org-1',
    invitationId: 'invitation-1',
    hostIdentityId: 'host-1',
    visitorIdentityId: 'visitor-1',
    siteId: 'site-1',
    accessPointId: 'access-1',
    templateVersion: 'v1',
    validFrom: '2026-08-01T10:00:00.000Z',
    validUntil: '2026-08-01T12:00:00.000Z',
    directions: ['entry', 'exit'],
    status: 'active',
    usageLimit: 2,
    usageCount: 0,
    activeCredentialId: 'credential-1',
    version: 1,
    auditTrail: [],
    createdAt: '2026-08-01T09:00:00.000Z',
  });
  credentials.save({
    id: 'credential-1',
    tenantId: pass.tenantId,
    passId: pass.id,
    credentialVersion: 1,
    lookupDigest: 'digest-old',
    keyProfileId: 'test-key',
    validFrom: pass.validFrom,
    validUntil: pass.validUntil,
    status: 'active',
    usageLimit: 2,
    usageCount: 0,
    issuedAt: pass.createdAt,
  });
  const notifications = new InMemoryPassChangeNotifications();
  const service = new ChangePassUseCase(passes, credentials, issuance, notifications);
  return { service, passes, credentials, tokens };
}

const admin = {
  tenantId: 'tenant-1',
  actorId: 'admin-1',
  role: 'administrator' as const,
  organizationIds: ['org-1'],
  stepUpAt: new Date().toISOString(),
};

describe('US9 pass change lifecycle', () => {
  it('rotates credentials atomically and keeps delivery failure isolated', () => {
    const { service, credentials } = passChangeFixture();
    const preview = service.preview(admin, {
      passId: 'pass-1',
      validFrom: '2026-08-01T10:15:00.000Z',
      validUntil: '2026-08-01T11:45:00.000Z',
      siteId: 'site-1',
      accessPointId: 'access-1',
      riskTier: 'low',
    });
    const result = service.reschedule(admin, {
      passId: 'pass-1',
      validFrom: '2026-08-01T10:15:00.000Z',
      validUntil: '2026-08-01T11:45:00.000Z',
      siteId: 'site-1',
      accessPointId: 'access-1',
      riskTier: 'low',
      expectedVersion: preview.expectedVersion,
      reason: 'Visitor requested a later arrival.',
      idempotencyKey: 'reschedule-idempotency-0001',
      correlationId: 'correlation-1',
      now: '2026-08-01T10:01:00.000Z',
    });
    expect(credentials.get('tenant-1', 'credential-1').status).toBe('replaced');
    expect(result).toMatchObject({
      reapprovalRequired: false,
      credential: { status: 'active', credentialVersion: 2 },
      notification: { status: 'queued' },
    });
    expect(result.pass.auditTrail.at(-2)).toMatchObject({ action: 'pass.rescheduled' });
  });

  it('requires reapproval for expanded scope and invalidates old access', () => {
    const { service, credentials, passes } = passChangeFixture();
    const result = service.reschedule(admin, {
      passId: 'pass-1',
      validFrom: '2026-08-01T09:30:00.000Z',
      validUntil: '2026-08-01T12:30:00.000Z',
      siteId: 'site-2',
      riskTier: 'low',
      expectedVersion: 1,
      reason: 'Destination and visit window changed.',
      idempotencyKey: 'reschedule-idempotency-0002',
      correlationId: 'correlation-2',
      now: '2026-08-01T10:01:00.000Z',
    });
    expect(result).toMatchObject({ reapprovalRequired: true, pass: { status: 'pending' } });
    expect(credentials.get('tenant-1', 'credential-1').status).toBe('revoked');
    expect(passes.get('tenant-1', 'pass-1').activeCredentialId).toBeUndefined();
  });

  it('revokes once and preserves lifecycle history', () => {
    const { service, credentials } = passChangeFixture();
    const input = {
      passId: 'pass-1',
      expectedVersion: 1,
      reason: 'Host cancelled the visit.',
      idempotencyKey: 'revoke-idempotency-0001',
      correlationId: 'correlation-3',
      now: '2026-08-01T10:01:00.000Z',
      riskTier: 'low' as const,
    };
    const first = service.revoke(admin, input);
    expect(service.revoke(admin, input)).toEqual(first);
    expect(first.pass).toMatchObject({ status: 'revoked', version: 2 });
    expect(credentials.get('tenant-1', 'credential-1').status).toBe('revoked');
  });
});
