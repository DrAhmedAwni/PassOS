import {
  ConfirmDecisionUseCase,
  CredentialTokenService,
  InMemoryConfirmationMovementRepository,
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

export const us6TenantId = '11111111-1111-4111-8111-111111111111';
export const us6AccessPointId = 'abababab-abab-4bab-8bab-abababababab';
export const us6ShiftId = '56565656-5656-4656-8656-565656565656';
export const us6DeviceProof = 'device-proof-with-sufficient-entropy';

export function buildUs6Fixture(direction: 'entry' | 'exit' = 'entry') {
  const invitations = new InMemoryInvitationRepository();
  const invitation = invitations.save({
    id: '99999999-9999-4999-8999-999999999998',
    tenantId: us6TenantId,
    organizationId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    hostIdentityId: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    visitorIdentityId: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
    siteId: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
    accessPointId: us6AccessPointId,
    validFrom: '2026-08-01T08:00:00.000Z',
    validUntil: '2026-08-01T12:00:00.000Z',
    purpose: 'Confirmation test',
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
    [{ id: 'online-v1', secret: Buffer.alloc(32, 23), state: 'active' }],
    'online-v1',
  );
  const issued = new PassIssuanceService(
    invitations,
    passes,
    credentials,
    new InMemoryPublicPassLinkRepository(),
    tokens,
  ).issue({
    tenantId: us6TenantId,
    invitationId: invitation.id,
    idempotencyKey: `issue-us6-${direction}-001`,
    actorId: 'approval-service',
    correlationId: `correlation-us6-issue-${direction}`,
    now: new Date('2026-08-01T09:00:00.000Z'),
  });
  const scans = new InMemoryScanDecisionRepository();
  const confirmations = new InMemoryConfirmationMovementRepository();
  const security = new ScannerSecurityDirectory();
  security.configure({
    tenantId: us6TenantId,
    organizationId: invitation.organizationId,
    siteId: invitation.siteId,
    accessPointId: us6AccessPointId,
    direction,
    deviceId: '12121212-1212-4212-8212-121212121212',
    operatorId: '34343434-3434-4434-8434-343434343434',
    operatorShiftId: us6ShiftId,
    deviceProof: us6DeviceProof,
    deviceApproved: true,
    operatorAuthorized: true,
    shiftActive: true,
  });
  const policy = new ScanPolicyContextProvider();
  policy.configure(us6TenantId, issued.pass.id, {
    policyVersionId: 'policy-v1',
    configurationVersionId: 'configuration-v1',
  });
  const scanning = new ValidatePresentationUseCase(
    tokens,
    credentials,
    passes,
    scans,
    security,
    policy,
    confirmations,
  );
  const confirmation = new ConfirmDecisionUseCase(confirmations, scans, passes, security);
  return { confirmation, confirmations, issued, passes, scanning, scans, security };
}

export async function createAllowedDecision(
  fixture: ReturnType<typeof buildUs6Fixture>,
  direction: 'entry' | 'exit' = 'entry',
) {
  return fixture.scanning.validate({
    tenantId: us6TenantId,
    presentation: fixture.issued.credentialPresentation,
    accessPointId: us6AccessPointId,
    operatorShiftId: us6ShiftId,
    clientAttemptId: `us6-scan-${direction}-0001`,
    deviceProof: us6DeviceProof,
    direction,
    capturedAt: '2026-08-01T09:05:00.000Z',
    correlationId: `correlation-us6-scan-${direction}`,
    now: new Date('2026-08-01T09:05:00.000Z'),
  });
}

export function confirmationCommand(
  decisionId: string,
  action: 'ENTRY' | 'EXIT' | 'DID_NOT_ENTER' | 'CANCEL',
  clientConfirmationId = `us6-confirmation-${action.toLowerCase()}-0001`,
) {
  return {
    tenantId: us6TenantId,
    decisionId,
    action,
    clientConfirmationId,
    deviceProof: us6DeviceProof,
    accessPointId: us6AccessPointId,
    operatorShiftId: us6ShiftId,
    direction: action === 'EXIT' ? ('exit' as const) : ('entry' as const),
    confirmedAt: '2026-08-01T09:05:10.000Z',
    correlationId: `correlation-${clientConfirmationId}`,
    now: new Date('2026-08-01T09:05:10.000Z'),
  };
}
