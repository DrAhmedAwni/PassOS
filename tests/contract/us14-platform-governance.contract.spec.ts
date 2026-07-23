import { describe, expect, it } from 'vitest';
import { commercialContracts } from '../../apps/api/src/modules/commercial/contracts.js';
import { supportContracts } from '../../apps/api/src/modules/support/contracts.js';

describe('US14 platform governance contracts', () => {
  it('keeps effective commercial state and append-only usage separate from access truth', () => {
    expect(commercialContracts.subscription).toMatchObject({
      effectiveTime: true,
      providerStateSeparated: true,
    });
    expect(commercialContracts.entitlement.accessTruthExcluded).toBe(true);
    expect(commercialContracts.usage).toMatchObject({
      appendOnly: true,
      idempotencyRequired: true,
      correctionsReferenceOriginal: true,
    });
    expect(commercialContracts.lifecycle.accessTruthImmutable).toBe(true);
  });

  it('requires visible, scoped, time-bound, tenant-approved support', () => {
    expect(supportContracts.request).toMatchObject({
      purposeRequired: true,
      scopeRequired: true,
      actionsRequired: true,
      stepUpRequired: true,
    });
    expect(supportContracts.approval).toMatchObject({
      tenantAuthorityRequired: true,
      platformRoleInsufficient: true,
    });
    expect(supportContracts.session).toMatchObject({
      visible: true,
      timeBound: true,
      extensionReapproval: true,
      immediateRevocation: true,
      auditEveryAction: true,
    });
  });
});
