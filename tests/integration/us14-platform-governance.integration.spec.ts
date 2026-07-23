import { describe, expect, it } from 'vitest';
import {
  CommercialGovernanceService,
  InMemoryCommercialRepository,
  InMemorySupportSessionRepository,
  SupportSessionService,
} from '@passos/application';

const now = '2026-08-01T10:00:00.000Z';

function commercialFixture() {
  const repository = new InMemoryCommercialRepository();
  const service = new CommercialGovernanceService(repository);
  service.provision({
    tenantId: 'tenant-a',
    supportTier: 'priority',
    packageLines: [
      { capability: 'invitations:create', quantity: 2 },
      { capability: 'reports:export', quantity: 1 },
    ],
    providerReference: 'provider-a',
    now,
  });
  return { repository, service };
}

describe('US14 package, capacity and lifecycle integration', () => {
  it('resolves packages, meters idempotently, corrects, and limits only commercial operations', () => {
    const { service } = commercialFixture();
    const event = service.meter('tenant-a', 'invitations:create', 2, 'usage-1', now);
    expect(service.meter('tenant-a', 'invitations:create', 2, 'usage-1', now)).toBe(event);
    expect(service.capability('tenant-a', 'invitations:create', now)).toMatchObject({
      allowed: false,
      reason: 'CAPACITY_EXCEEDED',
    });
    service.meter('tenant-a', 'invitations:create', -1, 'correction-1', now, event.id);
    expect(service.capability('tenant-a', 'invitations:create', now).allowed).toBe(true);
    service.transition('tenant-a', 'limited', 'PAYMENT_REVIEW', 'platform-a', now);
    expect(service.capability('tenant-a', 'invitations:create', now).allowed).toBe(false);
    expect(service.capability('tenant-a', 'scans:decide', now)).toMatchObject({
      allowed: true,
      authority: 'access-policy',
      commercialStateIgnored: true,
    });
  });

  it('uses bounded provider grace and establishes an explicit offboarding state', () => {
    const { service } = commercialFixture();
    expect(service.providerFailure('tenant-a', now)).toMatchObject({
      status: 'grace',
      graceUntil: '2026-08-04T10:00:00.000Z',
    });
    expect(
      service.transition('tenant-a', 'offboarding', 'CONTRACT_ENDED', 'platform-a', now),
    ).toMatchObject({ state: 'offboarding', reasonCode: 'CONTRACT_ENDED' });
  });
});

describe('US14 support lifecycle integration', () => {
  it('approves, exposes, extends, revokes and expires sessions', () => {
    const service = new SupportSessionService(new InMemorySupportSessionRepository());
    const authority = {
      platformActorId: 'platform-a',
      platformPermissions: ['support:request', 'support:access'],
      stepUpAt: now,
    };
    const requested = service.request(
      authority,
      {
        tenantId: 'tenant-a',
        purpose: 'Investigate delivery failure',
        scope: ['site:1'],
        allowedActions: ['notifications:view'],
        durationMinutes: 30,
      },
      now,
    );
    service.approve(requested.id, 'tenant-admin', ['support:approve'], now);
    expect(service.visible('tenant-a', now)).toHaveLength(1);
    expect(
      service.enforce(requested.id, authority, 'tenant-a', 'site:1', 'notifications:view', now),
    ).toMatchObject({ visible: true });
    expect(
      service.extend(requested.id, authority, 'tenant-admin', ['support:approve'], 60, now)
        .expiresAt,
    ).toBe('2026-08-01T11:00:00.000Z');
    service.revoke(requested.id, 'tenant-admin', now);
    expect(service.visible('tenant-a', now)).toHaveLength(0);
  });
});
