import { describe, expect, it } from 'vitest';

import {
  CredentialTokenService,
  InMemoryCredentialRepository,
  InMemoryPassRepository,
  InMemoryScanDecisionRepository,
  ScannerSecurityDirectory,
  ScanPolicyContextProvider,
  ValidatePresentationUseCase,
} from '@passos/application';

const tenantId = '11111111-1111-4111-8111-111111111111';
const accessPointId = 'abababab-abab-4bab-8bab-abababababab';
const shiftId = '56565656-5656-4656-8656-565656565656';
const deviceProof = 'device-proof-with-sufficient-entropy';

function fixture(overrides?: {
  readonly deviceApproved?: boolean;
  readonly operatorAuthorized?: boolean;
  readonly dependencyHealthy?: boolean;
  readonly configurationValid?: boolean;
}) {
  const tokens = new CredentialTokenService(
    [{ id: 'online-v1', secret: Buffer.alloc(32, 19), state: 'active' }],
    'online-v1',
  );
  const scans = new InMemoryScanDecisionRepository();
  const security = new ScannerSecurityDirectory();
  security.configure({
    tenantId,
    organizationId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    siteId: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
    accessPointId,
    direction: 'entry',
    deviceId: '12121212-1212-4212-8212-121212121212',
    operatorId: '34343434-3434-4434-8434-343434343434',
    operatorShiftId: shiftId,
    deviceProof,
    deviceApproved: overrides?.deviceApproved ?? true,
    operatorAuthorized: overrides?.operatorAuthorized ?? true,
    shiftActive: true,
  });
  const policy = new ScanPolicyContextProvider();
  policy.setSystemHealth({
    dependencyHealthy: overrides?.dependencyHealthy ?? true,
    configurationValid: overrides?.configurationValid ?? true,
  });
  const service = new ValidatePresentationUseCase(
    tokens,
    new InMemoryCredentialRepository(),
    new InMemoryPassRepository(),
    scans,
    security,
    policy,
  );
  return { scans, service };
}

function command(presentation: string, suffix: string) {
  return {
    tenantId,
    presentation,
    accessPointId,
    operatorShiftId: shiftId,
    clientAttemptId: `security-attempt-${suffix}`,
    deviceProof,
    direction: 'entry' as const,
    capturedAt: '2026-08-01T09:05:00.000Z',
    correlationId: `correlation-security-${suffix}`,
    now: new Date('2026-08-01T09:05:00.000Z'),
  };
}

describe('US5 fail-secure scan behavior', () => {
  it.each([
    [{ dependencyHealthy: false }, 'DEPENDENCY_UNAVAILABLE'],
    [{ configurationValid: false }, 'CONFIGURATION_INVALID'],
    [{ deviceApproved: false }, 'DEVICE_NOT_AUTHORIZED'],
    [{ operatorAuthorized: false }, 'OPERATOR_NOT_AUTHORIZED'],
  ] as const)('returns ERROR for %j', async (overrides, reasonCode) => {
    const { scans, service } = fixture(overrides);
    const result = await service.validate(command('A'.repeat(43), reasonCode));
    expect(result).toMatchObject({
      outcome: 'ERROR',
      reasonCode,
      confirmationRequired: false,
    });
    expect(scans.reservations(tenantId)).toEqual([]);
    expect(scans.movements(tenantId)).toEqual([]);
  });

  it('keeps unreadable input ERROR and an unknown canonical credential DENY', async () => {
    const { scans, service } = fixture();
    const unreadable = await service.validate(command('damaged-qr', 'unreadable'));
    const unknown = await service.validate(command('A'.repeat(43), 'unknown-readable'));

    expect(unreadable).toMatchObject({
      outcome: 'ERROR',
      reasonCode: 'PRESENTATION_UNREADABLE',
    });
    expect(unknown).toMatchObject({ outcome: 'DENY', reasonCode: 'CREDENTIAL_UNKNOWN' });
    expect(scans.attempts(tenantId).map((attempt) => attempt.captureResult)).toEqual([
      'unreadable',
      'unknown',
    ]);
  });

  it('never records raw presentations in attempts, decisions, audit, outbox, or errors', async () => {
    const { scans, service } = fixture();
    const presentation = 'Z'.repeat(43);
    await service.validate(command(presentation, 'redaction'));
    expect(JSON.stringify(scans)).not.toContain(presentation);
    expect(JSON.stringify(scans.attempts(tenantId))).not.toContain(presentation);
    expect(JSON.stringify(scans.auditEvents(tenantId))).not.toContain(presentation);
    expect(JSON.stringify(scans.outboxEvents(tenantId))).not.toContain(presentation);
  });
});
