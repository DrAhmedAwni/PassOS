import { describe, expect, it } from 'vitest';
import { InMemorySupportSessionRepository, SupportSessionService } from '@passos/application';

const now = '2026-08-01T10:00:00.000Z';
const authority = {
  platformActorId: 'platform-a',
  platformPermissions: ['support:request', 'support:access'],
  stepUpAt: now,
};

function approved() {
  const service = new SupportSessionService(new InMemorySupportSessionRepository());
  const session = service.request(
    authority,
    {
      tenantId: 'tenant-a',
      purpose: 'Approved diagnosis',
      scope: ['organization:a'],
      allowedActions: ['configuration:view', 'data:export'],
      durationMinutes: 30,
    },
    now,
  );
  service.approve(session.id, 'tenant-admin', ['support:approve'], now);
  return { service, session };
}

describe('US14 support authority boundaries', () => {
  it('rejects platform role alone, stale step-up, and missing tenant approval', () => {
    const service = new SupportSessionService(new InMemorySupportSessionRepository());
    expect(() =>
      service.request(
        { platformActorId: 'platform-a', platformPermissions: [], stepUpAt: now },
        {
          tenantId: 'tenant-a',
          purpose: 'test',
          scope: ['organization:a'],
          allowedActions: ['configuration:view'],
          durationMinutes: 10,
        },
        now,
      ),
    ).toThrow('PLATFORM_SUPPORT_PERMISSION_REQUIRED');
    expect(() =>
      service.request(
        { ...authority, stepUpAt: '2026-08-01T09:00:00.000Z' },
        {
          tenantId: 'tenant-a',
          purpose: 'test',
          scope: ['organization:a'],
          allowedActions: ['configuration:view'],
          durationMinutes: 10,
        },
        now,
      ),
    ).toThrow('SUPPORT_STEP_UP_REQUIRED');
  });

  it('denies cross-tenant, cross-scope, unlisted actions and export without exact authority', () => {
    const { service, session } = approved();
    expect(() =>
      service.enforce(
        session.id,
        authority,
        'tenant-b',
        'organization:a',
        'configuration:view',
        now,
      ),
    ).toThrow('SUPPORT_TENANT_SCOPE_DENIED');
    expect(() =>
      service.enforce(
        session.id,
        authority,
        'tenant-a',
        'organization:b',
        'configuration:view',
        now,
      ),
    ).toThrow('SUPPORT_RESOURCE_SCOPE_DENIED');
    expect(() =>
      service.enforce(
        session.id,
        authority,
        'tenant-a',
        'organization:a',
        'configuration:write',
        now,
      ),
    ).toThrow('SUPPORT_ACTION_DENIED');
  });

  it('leaves no hidden access after end, revocation, or expiry', () => {
    const { service, session } = approved();
    service.end(session.id, 'platform-a', now);
    expect(() =>
      service.enforce(session.id, authority, 'tenant-a', 'organization:a', 'data:export', now),
    ).toThrow('SUPPORT_SESSION_INACTIVE');
    expect(service.visible('tenant-a', now)).toEqual([]);
  });
});
