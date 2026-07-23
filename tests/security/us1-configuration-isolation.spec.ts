import { describe, expect, it } from 'vitest';

import {
  ConfigurationGovernanceService,
  InMemoryConfigurationRepository,
} from '@passos/application';

const tenantA = '11111111-1111-4111-8111-111111111111';
const tenantB = '22222222-2222-4222-8222-222222222222';
const actor = {
  actorId: 'admin-a',
  effectiveAuthority: 'organization.configure',
  correlationId: 'correlation-us1-isolation',
};

describe('US1 tenant isolation', () => {
  it('denies reads and mutations after a tenant context switch', () => {
    const governance = new ConfigurationGovernanceService(new InMemoryConfigurationRepository());
    const draft = governance.createDraft({
      tenantId: tenantA,
      scope: { kind: 'tenant', id: tenantA },
      schemaId: 'pilot-access',
      schemaVersion: 1,
      payload: { mfaRequired: true, auditEnabled: true },
      expectedParentVersion: 0,
      ...actor,
    });

    expect(() => governance.get(draft.id, tenantB)).toThrowError('CONFIGURATION_NOT_FOUND');
    expect(() =>
      governance.updateDraft(draft.id, tenantB, draft.version, { locale: 'ar' }, actor),
    ).toThrowError('CONFIGURATION_NOT_FOUND');
    expect(governance.list(tenantB)).toEqual([]);
  });
});
