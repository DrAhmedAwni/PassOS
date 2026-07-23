export interface OfflineEvaluation {
  readonly mode: 'OFFLINE';
  readonly outcome: 'ALLOW' | 'DENY' | 'ERROR';
  readonly reasonCode: string;
  readonly confirmationRequired: boolean;
}

export class OfflineEvaluator {
  evaluate(input: {
    readonly offlineEnabled: boolean;
    readonly bundleValid: boolean;
    readonly bundleExpiresAt: number;
    readonly now: number;
    readonly riskTier: 'low' | 'high';
    readonly deviceApproved: boolean;
    readonly operatorRecognized: boolean;
    readonly directionAllowed: boolean;
    readonly credentialStatus: 'active' | 'revoked' | 'expired' | 'unknown';
  }): OfflineEvaluation {
    if (!input.offlineEnabled) return error('OFFLINE_DISABLED');
    if (!input.deviceApproved) return error('OFFLINE_DEVICE_NOT_AUTHORIZED');
    if (!input.operatorRecognized) return error('OFFLINE_OPERATOR_NOT_RECOGNIZED');
    if (!input.bundleValid) return error('OFFLINE_BUNDLE_INVALID');
    if (input.bundleExpiresAt <= input.now) return error('OFFLINE_BUNDLE_EXPIRED');
    if (input.riskTier !== 'low') return error('OFFLINE_HIGH_RISK_ONLINE_ONLY');
    if (input.credentialStatus !== 'active') {
      return {
        mode: 'OFFLINE',
        outcome: 'DENY',
        reasonCode:
          input.credentialStatus === 'revoked'
            ? 'OFFLINE_CREDENTIAL_REVOKED'
            : 'OFFLINE_CREDENTIAL_UNAVAILABLE',
        confirmationRequired: false,
      };
    }
    if (!input.directionAllowed) {
      return {
        mode: 'OFFLINE',
        outcome: 'DENY',
        reasonCode: 'OFFLINE_DIRECTION_NOT_ALLOWED',
        confirmationRequired: false,
      };
    }
    return {
      mode: 'OFFLINE',
      outcome: 'ALLOW',
      reasonCode: 'OFFLINE_ACCESS_ALLOWED',
      confirmationRequired: true,
    };
  }
}

function error(reasonCode: string): OfflineEvaluation {
  return {
    mode: 'OFFLINE',
    outcome: 'ERROR',
    reasonCode,
    confirmationRequired: false,
  };
}
