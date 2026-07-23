import { describe, expect, it } from 'vitest';

import { InMemoryReconciliationRepository, ReconciliationService } from '@passos/application';

function fixture() {
  const service = new ReconciliationService(new InMemoryReconciliationRepository());
  const [item] = service.detect({
    tenantId: 'tenant-a',
    organizationId: 'org-a',
    siteId: 'site-a',
    detectedAt: '2026-08-01T10:00:00.000Z',
    evidence: [{ id: 'exit-only', kind: 'movement', direction: 'EXIT', passId: 'pass-1' }],
  });
  return { service, item: item! };
}

describe('US8 reconciliation authorization', () => {
  it.each([
    [{ tenantId: 'tenant-b' }, 'RECONCILIATION_CROSS_TENANT_DENIED'],
    [{ siteIds: ['site-b'] }, 'RECONCILIATION_SITE_SCOPE_DENIED'],
    [{ permissions: [] }, 'RECONCILIATION_AUTHORITY_REQUIRED'],
    [{ stepUpAt: '2026-08-01T09:40:00.000Z' }, 'RECONCILIATION_STEP_UP_REQUIRED'],
  ])('denies unsafe authority context %j', (override, code) => {
    const { service, item } = fixture();
    const actor = {
      tenantId: 'tenant-a',
      actorId: 'actor-a',
      siteIds: ['site-a'],
      permissions: ['reconciliation:correct'],
      stepUpAt: '2026-08-01T09:59:00.000Z',
      ...override,
    };
    expect(() => service.preview(actor, item.id, 'append-entry')).toThrow(code);
  });

  it('denies a stale preview and never exposes sensitive evidence payloads', () => {
    const { service, item } = fixture();
    const actor = {
      tenantId: 'tenant-a',
      actorId: 'actor-a',
      siteIds: ['site-a'],
      permissions: ['reconciliation:correct'],
      stepUpAt: '2026-08-01T09:59:00.000Z',
    };
    expect(JSON.stringify(service.list(actor, { siteId: 'site-a' }))).not.toContain('presentation');
    expect(() =>
      service.correct(actor, {
        caseId: item.id,
        action: 'append-entry',
        reasonCode: 'VERIFIED',
        rationale: 'Verified evidence.',
        previewVersion: 0,
        idempotencyKey: 'correction-idempotency-0001',
        occurredAt: '2026-08-01T09:55:00.000Z',
        now: '2026-08-01T10:01:00.000Z',
      }),
    ).toThrow('RECONCILIATION_STALE_CONTEXT');
  });
});
