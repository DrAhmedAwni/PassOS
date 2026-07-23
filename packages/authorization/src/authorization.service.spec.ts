import { describe, expect, it } from 'vitest';

import {
  AuthorizationService,
  type AuthorizationContext,
  type AuthorizationDenialReason,
} from './index.js';

const allowedContext: AuthorizationContext = {
  principal: { id: 'account-1', kind: 'account', active: true },
  tenant: { id: 'tenant-1', active: true },
  organization: { id: 'organization-1', active: true },
  permission: { required: 'invitation.create', granted: true },
  authority: { active: true, inScope: true, actionAllowed: true },
  entitlement: { required: 'visitor-access', active: true },
  lifecycle: { resourceActive: true },
  relationship: { required: true, eligible: true },
  assurance: { stepUpRequired: true, stepUpSatisfied: true },
  purpose: { required: true, supplied: true },
};

describe('AuthorizationService', () => {
  const service = new AuthorizationService();

  it('allows only when every independent authorization input passes', () => {
    expect(service.decide(allowedContext)).toEqual({ allowed: true, reasons: [] });
  });

  it.each<[string, AuthorizationDenialReason, AuthorizationContext]>([
    [
      'tenant',
      'TENANT_INACTIVE',
      { ...allowedContext, tenant: { ...allowedContext.tenant, active: false } },
    ],
    [
      'permission',
      'PERMISSION_MISSING',
      { ...allowedContext, permission: { ...allowedContext.permission, granted: false } },
    ],
    [
      'authority',
      'AUTHORITY_OUT_OF_SCOPE',
      { ...allowedContext, authority: { ...allowedContext.authority, inScope: false } },
    ],
    [
      'entitlement',
      'ENTITLEMENT_INACTIVE',
      { ...allowedContext, entitlement: { ...allowedContext.entitlement, active: false } },
    ],
    [
      'relationship',
      'RELATIONSHIP_INELIGIBLE',
      { ...allowedContext, relationship: { required: true, eligible: false } },
    ],
    ['lifecycle', 'RESOURCE_INACTIVE', { ...allowedContext, lifecycle: { resourceActive: false } }],
    [
      'purpose',
      'PURPOSE_REQUIRED',
      { ...allowedContext, purpose: { required: true, supplied: false } },
    ],
    [
      'step-up',
      'STEP_UP_REQUIRED',
      { ...allowedContext, assurance: { stepUpRequired: true, stepUpSatisfied: false } },
    ],
  ])('denies when %s fails', (_name, reason, context) => {
    expect(service.decide(context)).toMatchObject({ allowed: false, reasons: [reason] });
  });
});
