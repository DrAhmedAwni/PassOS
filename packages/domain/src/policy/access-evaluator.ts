import type { QrCredentialStatus } from '../credentials/models.js';
import type { PassStatus } from '../passes/models.js';
import type { AccessDecisionOutcome } from '../scanning/models.js';

export interface AccessEvaluationInput {
  readonly configurationValid: boolean;
  readonly dependencyHealthy: boolean;
  readonly presentationReadable: boolean;
  readonly credentialKnown: boolean;
  readonly credentialStatus: QrCredentialStatus;
  readonly passStatus: PassStatus;
  readonly identityActive: boolean;
  readonly relationshipActive: boolean;
  readonly restriction: 'none' | 'deny' | 'review' | 'warning';
  readonly locationAllowed: boolean;
  readonly timeAllowed: boolean;
  readonly directionAllowed: boolean;
  readonly deviceApproved: boolean;
  readonly operatorAuthorized: boolean;
  readonly shiftActive: boolean;
  readonly usageAvailable: boolean;
  readonly policyActive: boolean;
}

export interface AccessEvaluationResult {
  readonly outcome: AccessDecisionOutcome;
  readonly reasonCode: string;
  readonly operatorMessageKey: string;
  readonly confirmationRequired: boolean;
}

export function evaluateAccess(input: AccessEvaluationInput): AccessEvaluationResult {
  if (!input.configurationValid) return result('ERROR', 'CONFIGURATION_INVALID');
  if (!input.dependencyHealthy) return result('ERROR', 'DEPENDENCY_UNAVAILABLE');
  if (!input.presentationReadable) return result('ERROR', 'PRESENTATION_UNREADABLE');
  if (!input.deviceApproved) return result('ERROR', 'DEVICE_NOT_AUTHORIZED');
  if (!input.operatorAuthorized) return result('ERROR', 'OPERATOR_NOT_AUTHORIZED');
  if (!input.shiftActive) return result('ERROR', 'SHIFT_NOT_ACTIVE');
  if (!input.policyActive) return result('ERROR', 'POLICY_NOT_ACTIVE');
  if (!input.credentialKnown) return result('DENY', 'CREDENTIAL_UNKNOWN');
  if (input.credentialStatus === 'revoked' || input.credentialStatus === 'replaced') {
    return result('DENY', 'CREDENTIAL_REVOKED');
  }
  if (input.credentialStatus === 'expired') return result('DENY', 'CREDENTIAL_EXPIRED');
  if (input.credentialStatus === 'fully-used') return result('DENY', 'USAGE_LIMIT_REACHED');
  if (input.passStatus === 'revoked' || input.passStatus === 'cancelled') {
    return result('DENY', 'PASS_REVOKED');
  }
  if (input.passStatus === 'expired') return result('DENY', 'PASS_EXPIRED');
  if (input.passStatus === 'fully-used') return result('DENY', 'PASS_FULLY_USED');
  if (input.passStatus !== 'active') return result('DENY', 'PASS_NOT_ACTIVE');
  if (!input.locationAllowed) return result('DENY', 'WRONG_ACCESS_POINT');
  if (!input.timeAllowed) return result('DENY', 'OUTSIDE_VALID_TIME');
  if (!input.directionAllowed) return result('DENY', 'WRONG_DIRECTION');
  if (!input.usageAvailable) return result('DENY', 'USAGE_LIMIT_REACHED');
  if (input.restriction === 'deny') return result('DENY', 'ACCESS_NOT_AVAILABLE');
  if (!input.identityActive) return result('REVIEW', 'IDENTITY_REVIEW_REQUIRED');
  if (!input.relationshipActive) return result('REVIEW', 'RELATIONSHIP_REVIEW_REQUIRED');
  if (input.restriction === 'review') return result('REVIEW', 'RESTRICTION_REVIEW_REQUIRED');
  if (input.restriction === 'warning') {
    return result('WARNING', 'RESTRICTION_WARNING', true);
  }
  return result('ALLOW', 'ACCESS_ALLOWED', true);
}

function result(
  outcome: AccessDecisionOutcome,
  reasonCode: string,
  confirmationRequired = false,
): AccessEvaluationResult {
  return Object.freeze({
    outcome,
    reasonCode,
    operatorMessageKey: `scan.reason.${reasonCode.toLowerCase()}`,
    confirmationRequired,
  });
}
