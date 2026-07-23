import { describe, expect, it } from 'vitest';

import {
  ConfigurationGovernanceService,
  InMemoryConfigurationRepository,
  resolveConfiguration,
} from '@passos/application';

const tenantA = '11111111-1111-4111-8111-111111111111';
const actor = {
  actorId: 'admin-a',
  effectiveAuthority: 'organization.configure',
  correlationId: 'correlation-us1-a',
};

function service() {
  return new ConfigurationGovernanceService(new InMemoryConfigurationRepository());
}

describe('US1 configuration governance', () => {
  it('resolves platform through access-point inheritance without weakening floors', () => {
    const resolved = resolveConfiguration(
      [
        { scope: 'platform', values: { mfaRequired: true, locale: 'en', passHours: 8 } },
        { scope: 'tenant', values: { locale: 'ar', passHours: 6 } },
        { scope: 'site', values: { passHours: 4 } },
        { scope: 'access-point', values: { mfaRequired: false } },
      ],
      { mfaRequired: true, auditEnabled: true },
    );

    expect(resolved.values).toMatchObject({
      mfaRequired: true,
      auditEnabled: true,
      locale: 'ar',
      passHours: 4,
    });
    expect(resolved.blockers).toContain('SECURITY_FLOOR_MFA_REQUIRED');
  });

  it('publishes immutably and rolls back by creating a new version', () => {
    const governance = service();
    const draft = governance.createDraft({
      tenantId: tenantA,
      scope: { kind: 'tenant', id: tenantA },
      schemaId: 'pilot-access',
      schemaVersion: 1,
      payload: { mfaRequired: true, auditEnabled: true, locale: 'en' },
      expectedParentVersion: 0,
      ...actor,
    });
    const approved = governance.approve(
      governance.submitForReview(governance.validate(draft.id, tenantA, actor), actor),
      actor,
    );
    const published = governance.publish(approved.id, tenantA, actor);

    expect(() =>
      governance.updateDraft(published.id, tenantA, published.version, { locale: 'ar' }, actor),
    ).toThrowError('PUBLISHED_CONFIGURATION_IMMUTABLE');

    const rollback = governance.rollback(published.id, tenantA, actor);
    expect(rollback.id).not.toBe(published.id);
    expect(rollback.status).toBe('published');
    expect(rollback.rollbackOf).toBe(published.id);
    expect(rollback.version).toBe(published.version + 1);
  });

  it('rejects stale optimistic-concurrency updates', () => {
    const governance = service();
    const draft = governance.createDraft({
      tenantId: tenantA,
      scope: { kind: 'tenant', id: tenantA },
      schemaId: 'pilot-access',
      schemaVersion: 1,
      payload: { mfaRequired: true, auditEnabled: true },
      expectedParentVersion: 0,
      ...actor,
    });

    expect(() =>
      governance.updateDraft(draft.id, tenantA, 99, { locale: 'ar' }, actor),
    ).toThrowError('VERSION_CONFLICT');
  });
});
