import { describe, expect, it } from 'vitest';

import { passChangeFixture } from '../integration/us9-pass-change.integration.spec.js';

const previewInput = {
  passId: 'pass-1',
  validFrom: '2026-08-01T10:15:00.000Z',
  validUntil: '2026-08-01T11:45:00.000Z',
  siteId: 'site-1',
  accessPointId: 'access-1',
  riskTier: 'low' as const,
};

describe('US9 pass change authorization and races', () => {
  it('allows the owning host and denies unrelated/cross-tenant actors', () => {
    const { service } = passChangeFixture();
    expect(
      service.preview(
        {
          tenantId: 'tenant-1',
          actorId: 'host-1',
          role: 'host',
          hostIdentityId: 'host-1',
          organizationIds: [],
        },
        previewInput,
      ),
    ).toMatchObject({ expectedVersion: 1 });
    expect(() =>
      service.preview(
        {
          tenantId: 'tenant-1',
          actorId: 'host-x',
          role: 'host',
          hostIdentityId: 'host-x',
          organizationIds: [],
        },
        previewInput,
      ),
    ).toThrow('PASS_CHANGE_SCOPE_DENIED');
    expect(() =>
      service.preview(
        {
          tenantId: 'tenant-2',
          actorId: 'admin',
          role: 'administrator',
          organizationIds: ['org-1'],
        },
        previewInput,
      ),
    ).toThrow('PASS_NOT_AVAILABLE');
  });

  it('requires recent step-up for high risk and rejects intervening version changes', () => {
    const { service, passes } = passChangeFixture();
    expect(() =>
      service.preview(
        {
          tenantId: 'tenant-1',
          actorId: 'admin',
          role: 'administrator',
          organizationIds: ['org-1'],
        },
        { ...previewInput, riskTier: 'high' },
      ),
    ).toThrow('PASS_CHANGE_STEP_UP_REQUIRED');
    const original = passes.get('tenant-1', 'pass-1');
    passes.save({ ...original, usageCount: 1, version: 2 });
    expect(() =>
      service.reschedule(
        {
          tenantId: 'tenant-1',
          actorId: 'admin',
          role: 'administrator',
          organizationIds: ['org-1'],
        },
        {
          ...previewInput,
          expectedVersion: 1,
          reason: 'Requested time adjustment.',
          idempotencyKey: 'race-idempotency-0001',
          correlationId: 'race-1',
          now: '2026-08-01T10:01:00.000Z',
        },
      ),
    ).toThrow('PASS_CHANGE_CONFLICT');
  });
});
