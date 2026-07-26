export type OfflineDecision = {
  mode: 'OFFLINE';
  outcome: 'ALLOW' | 'DENY' | 'ERROR';
  reasonCode: string;
  confirmationRequired: boolean;
};

export function evaluateOffline(input: {
  offlineEnabled: boolean;
  bundleSignatureValid: boolean;
  bundleExpiresAt: number;
  now: number;
  lastTrustedWallTime: number;
  monotonicElapsed: number;
  lastMonotonicElapsed: number;
  riskTier: 'low' | 'high';
  deviceApproved: boolean;
  operatorRecognized: boolean;
  shiftActive: boolean;
  credentialStatus: 'active' | 'revoked' | 'expired' | 'unknown';
  directionAllowed: boolean;
}): OfflineDecision {
  if (!input.offlineEnabled) return error('OFFLINE_DISABLED');
  if (!input.deviceApproved) return error('OFFLINE_DEVICE_NOT_AUTHORIZED');
  if (!input.operatorRecognized || !input.shiftActive)
    return error('OFFLINE_OPERATOR_NOT_AUTHORIZED');
  if (!input.bundleSignatureValid) return error('OFFLINE_BUNDLE_INVALID');
  if (input.bundleExpiresAt <= input.now)
    return error('OFFLINE_BUNDLE_EXPIRED');
  if (
    input.now < input.lastTrustedWallTime ||
    input.monotonicElapsed < input.lastMonotonicElapsed
  ) {
    return error('OFFLINE_CLOCK_ROLLBACK');
  }
  if (input.riskTier !== 'low') return error('OFFLINE_HIGH_RISK_ONLINE_ONLY');
  if (input.credentialStatus !== 'active') {
    return deny(
      input.credentialStatus === 'revoked'
        ? 'OFFLINE_CREDENTIAL_REVOKED'
        : 'OFFLINE_CREDENTIAL_UNAVAILABLE',
    );
  }
  if (!input.directionAllowed) return deny('OFFLINE_DIRECTION_NOT_ALLOWED');
  return {
    mode: 'OFFLINE',
    outcome: 'ALLOW',
    reasonCode: 'OFFLINE_ACCESS_ALLOWED',
    confirmationRequired: true,
  };
}

function deny(reasonCode: string): OfflineDecision {
  return {
    mode: 'OFFLINE',
    outcome: 'DENY',
    reasonCode,
    confirmationRequired: false,
  };
}

function error(reasonCode: string): OfflineDecision {
  return {
    mode: 'OFFLINE',
    outcome: 'ERROR',
    reasonCode,
    confirmationRequired: false,
  };
}
