import { evaluateOffline } from '../offline/offline-policy';

const valid = {
  offlineEnabled: true,
  bundleSignatureValid: true,
  bundleExpiresAt: 20_000,
  now: 10_000,
  lastTrustedWallTime: 9_000,
  monotonicElapsed: 5_000,
  lastMonotonicElapsed: 4_000,
  riskTier: 'low' as const,
  deviceApproved: true,
  operatorRecognized: true,
  shiftActive: true,
  credentialStatus: 'active' as const,
  directionAllowed: true,
};

describe('equivalent Android and iPhone offline policy', () => {
  it('allows only a signed, fresh, low-risk bundle in an authorized staff context', () => {
    expect(evaluateOffline(valid)).toMatchObject({
      outcome: 'ALLOW',
      confirmationRequired: true,
    });
  });

  it.each([
    ['bundleSignatureValid', false, 'OFFLINE_BUNDLE_INVALID'],
    ['deviceApproved', false, 'OFFLINE_DEVICE_NOT_AUTHORIZED'],
    ['shiftActive', false, 'OFFLINE_OPERATOR_NOT_AUTHORIZED'],
    ['riskTier', 'high', 'OFFLINE_HIGH_RISK_ONLINE_ONLY'],
  ] as const)('fails closed for %s', (field, value, reasonCode) => {
    expect(evaluateOffline({ ...valid, [field]: value })).toMatchObject({
      outcome: 'ERROR',
      reasonCode,
    });
  });

  it('detects wall-clock and monotonic rollback', () => {
    expect(evaluateOffline({ ...valid, now: 8_000 })).toMatchObject({
      reasonCode: 'OFFLINE_CLOCK_ROLLBACK',
    });
    expect(
      evaluateOffline({ ...valid, monotonicElapsed: 3_000 }),
    ).toMatchObject({
      reasonCode: 'OFFLINE_CLOCK_ROLLBACK',
    });
  });

  it('denies known revoked credentials without offering offline override', () => {
    expect(evaluateOffline({ ...valid, credentialStatus: 'revoked' })).toEqual({
      mode: 'OFFLINE',
      outcome: 'DENY',
      reasonCode: 'OFFLINE_CREDENTIAL_REVOKED',
      confirmationRequired: false,
    });
  });
});
