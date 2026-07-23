import { describe, expect, it } from 'vitest';

import {
  CredentialTokenService,
  InMemoryCredentialRepository,
  InMemoryInvitationRepository,
  InMemoryPassRepository,
  InMemoryPublicPassLinkRepository,
  InMemoryScanDecisionRepository,
  PassIssuanceService,
  ScannerSecurityDirectory,
  ScanPolicyContextProvider,
  ValidatePresentationUseCase,
} from '@passos/application';
import { credentialUsageLockSql } from '../../apps/api/src/adapters/postgresql/scan-decision.repository';

const tenantId = '11111111-1111-4111-8111-111111111111';
const accessPointId = 'abababab-abab-4bab-8bab-abababababab';
const deviceProof = 'device-proof-with-sufficient-entropy';

function fixture() {
  const invitations = new InMemoryInvitationRepository();
  const invitation = invitations.save({
    id: '99999999-9999-4999-8999-999999999999',
    tenantId,
    organizationId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    hostIdentityId: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    visitorIdentityId: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
    siteId: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
    accessPointId,
    validFrom: '2026-08-01T08:00:00.000Z',
    validUntil: '2026-08-01T12:00:00.000Z',
    purpose: 'Community visit',
    details: {},
    status: 'authorized',
    version: 3,
    deliveryAttempts: [],
    auditTrail: [],
    createdAt: '2026-07-30T12:00:00.000Z',
  });
  const passes = new InMemoryPassRepository();
  const credentials = new InMemoryCredentialRepository();
  const tokens = new CredentialTokenService(
    [{ id: 'online-v1', secret: Buffer.alloc(32, 17), state: 'active' }],
    'online-v1',
  );
  const issued = new PassIssuanceService(
    invitations,
    passes,
    credentials,
    new InMemoryPublicPassLinkRepository(),
    tokens,
  ).issue({
    tenantId,
    invitationId: invitation.id,
    idempotencyKey: 'issue-us5-pass-001',
    actorId: 'approval-service',
    correlationId: 'correlation-us5-issue',
    now: new Date('2026-08-01T09:00:00.000Z'),
  });
  passes.save({ ...issued.pass, usageLimit: 1 });
  credentials.save({ ...issued.credential, usageLimit: 1 });

  const scans = new InMemoryScanDecisionRepository();
  const security = new ScannerSecurityDirectory();
  security.configure({
    tenantId,
    organizationId: invitation.organizationId,
    siteId: invitation.siteId,
    accessPointId,
    direction: 'entry',
    deviceId: '12121212-1212-4212-8212-121212121212',
    operatorId: '34343434-3434-4434-8434-343434343434',
    operatorShiftId: '56565656-5656-4656-8656-565656565656',
    deviceProof,
    deviceApproved: true,
    operatorAuthorized: true,
    shiftActive: true,
  });
  const policy = new ScanPolicyContextProvider();
  policy.configure(tenantId, issued.pass.id, {
    policyVersionId: 'policy-v1',
    configurationVersionId: 'configuration-v1',
  });
  const service = new ValidatePresentationUseCase(
    tokens,
    credentials,
    passes,
    scans,
    security,
    policy,
  );
  return { credentials, issued, passes, scans, service };
}

function command(presentation: string, clientAttemptId: string) {
  return {
    tenantId,
    presentation,
    accessPointId,
    operatorShiftId: '56565656-5656-4656-8656-565656565656',
    clientAttemptId,
    deviceProof,
    direction: 'entry' as const,
    capturedAt: '2026-08-01T09:05:00.000Z',
    correlationId: `correlation-${clientAttemptId}`,
    now: new Date('2026-08-01T09:05:00.000Z'),
  };
}

describe('US5 atomic scan orchestration', () => {
  it('deduplicates one client attempt and records no Movement', async () => {
    const { issued, scans, service } = fixture();
    const input = command(issued.credentialPresentation, 'client-attempt-idempotent-001');
    const first = await service.validate(input);
    const duplicate = await service.validate(input);

    expect(duplicate.decisionId).toBe(first.decisionId);
    expect(scans.attempts(tenantId)).toHaveLength(1);
    expect(scans.decisions(tenantId)).toHaveLength(1);
    expect(scans.reservations(tenantId)).toHaveLength(1);
    expect(scans.movements(tenantId)).toEqual([]);
  });

  it('serializes concurrent single-use scans under one credential lock', async () => {
    expect(credentialUsageLockSql).toContain('FOR UPDATE');
    const { issued, scans, service } = fixture();
    const results = await Promise.all([
      service.validate(command(issued.credentialPresentation, 'concurrent-attempt-0001')),
      service.validate(command(issued.credentialPresentation, 'concurrent-attempt-0002')),
    ]);

    expect(results.map((result) => result.outcome).sort()).toEqual(['ALLOW', 'DENY']);
    expect(results.map((result) => result.reasonCode)).toContain('USAGE_LIMIT_REACHED');
    expect(scans.reservations(tenantId)).toHaveLength(1);
    expect(scans.lockAcquisitions()).toBe(2);
    expect(scans.movements(tenantId)).toEqual([]);
  });

  it('persists attempt, decision, reservation, audit, and outbox as one transaction bundle', async () => {
    const { issued, scans, service } = fixture();
    const result = await service.validate(
      command(issued.credentialPresentation, 'transaction-bundle-0001'),
    );

    expect(result).toMatchObject({
      outcome: 'ALLOW',
      confirmationRequired: true,
      policyVersionId: 'policy-v1',
    });
    expect(scans.transactionBundles()).toHaveLength(1);
    expect(scans.auditEvents(tenantId)[0]).toMatchObject({
      action: 'scan.decision.recorded',
      outcome: 'success',
    });
    expect(scans.outboxEvents(tenantId)[0]?.payload).toMatchObject({
      outcome: 'ALLOW',
      reasonCode: 'ACCESS_ALLOWED',
    });
    expect(JSON.stringify(scans.outboxEvents(tenantId))).not.toContain(
      issued.credentialPresentation,
    );
  });
});
