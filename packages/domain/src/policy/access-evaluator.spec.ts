import { describe, expect, it } from 'vitest';

import { evaluateAccess, type AccessEvaluationInput } from './access-evaluator.js';

const eligible: AccessEvaluationInput = {
  configurationValid: true,
  dependencyHealthy: true,
  presentationReadable: true,
  credentialKnown: true,
  credentialStatus: 'active',
  passStatus: 'active',
  identityActive: true,
  relationshipActive: true,
  restriction: 'none',
  locationAllowed: true,
  timeAllowed: true,
  directionAllowed: true,
  deviceApproved: true,
  operatorAuthorized: true,
  shiftActive: true,
  usageAvailable: true,
  policyActive: true,
};

describe('US5 central access decision table', () => {
  it('allows only the complete eligible evidence set', () => {
    expect(evaluateAccess(eligible)).toMatchObject({
      outcome: 'ALLOW',
      reasonCode: 'ACCESS_ALLOWED',
      confirmationRequired: true,
    });
  });

  it.each([
    ['credentialStatus', 'revoked', 'CREDENTIAL_REVOKED'],
    ['credentialStatus', 'expired', 'CREDENTIAL_EXPIRED'],
    ['passStatus', 'revoked', 'PASS_REVOKED'],
    ['passStatus', 'expired', 'PASS_EXPIRED'],
    ['passStatus', 'fully-used', 'PASS_FULLY_USED'],
    ['locationAllowed', false, 'WRONG_ACCESS_POINT'],
    ['timeAllowed', false, 'OUTSIDE_VALID_TIME'],
    ['directionAllowed', false, 'WRONG_DIRECTION'],
    ['usageAvailable', false, 'USAGE_LIMIT_REACHED'],
  ] as const)('denies when %s is %s', (field, value, reasonCode) => {
    expect(evaluateAccess({ ...eligible, [field]: value })).toMatchObject({
      outcome: 'DENY',
      reasonCode,
      confirmationRequired: false,
    });
  });

  it.each([
    ['identityActive', false, 'IDENTITY_REVIEW_REQUIRED'],
    ['relationshipActive', false, 'RELATIONSHIP_REVIEW_REQUIRED'],
    ['restriction', 'review', 'RESTRICTION_REVIEW_REQUIRED'],
  ] as const)('routes %s=%s to review', (field, value, reasonCode) => {
    expect(evaluateAccess({ ...eligible, [field]: value })).toMatchObject({
      outcome: 'REVIEW',
      reasonCode,
      confirmationRequired: false,
    });
  });

  it('keeps a policy warning distinct and confirmation-bound', () => {
    expect(evaluateAccess({ ...eligible, restriction: 'warning' })).toMatchObject({
      outcome: 'WARNING',
      reasonCode: 'RESTRICTION_WARNING',
      confirmationRequired: true,
    });
  });

  it.each([
    ['configurationValid', false, 'CONFIGURATION_INVALID'],
    ['dependencyHealthy', false, 'DEPENDENCY_UNAVAILABLE'],
    ['presentationReadable', false, 'PRESENTATION_UNREADABLE'],
    ['deviceApproved', false, 'DEVICE_NOT_AUTHORIZED'],
    ['operatorAuthorized', false, 'OPERATOR_NOT_AUTHORIZED'],
    ['shiftActive', false, 'SHIFT_NOT_ACTIVE'],
    ['policyActive', false, 'POLICY_NOT_ACTIVE'],
  ] as const)('fails securely when %s is %s', (field, value, reasonCode) => {
    expect(evaluateAccess({ ...eligible, [field]: value })).toMatchObject({
      outcome: 'ERROR',
      reasonCode,
      confirmationRequired: false,
    });
  });

  it('uses a safe denial for an unknown but readable credential', () => {
    expect(evaluateAccess({ ...eligible, credentialKnown: false })).toMatchObject({
      outcome: 'DENY',
      reasonCode: 'CREDENTIAL_UNKNOWN',
    });
  });
});
