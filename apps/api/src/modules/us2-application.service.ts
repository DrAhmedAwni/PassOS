import { Injectable } from '@nestjs/common';
import {
  ApprovalService,
  ConfirmDecisionUseCase,
  CredentialTokenService,
  HostAllowanceLedger,
  IdentityDirectory,
  InMemoryCredentialRepository,
  InMemoryConfirmationMovementRepository,
  InMemoryDeliverySecretVault,
  InMemoryInvitationRepository,
  InMemoryNotificationRepository,
  InMemoryPassRepository,
  InMemoryPublicPassLinkRepository,
  InMemoryScanDecisionRepository,
  InvitationService,
  InMemoryOfflineRepository,
  OfflineBundleService,
  OfflineSyncService,
  InMemoryReconciliationRepository,
  ReconciliationService,
  ChangePassUseCase,
  InMemoryPassChangeNotifications,
  DeviceEnrollmentService,
  InMemoryScannerDeviceRepository,
  InMemoryOperatorShiftRepository,
  OperatorShiftService,
  ExceptionManagementService,
  InMemoryExceptionRepository,
  InMemoryReportingRepository,
  ReportingService,
  PassIssuanceService,
  PassNotificationService,
  RelationshipDirectory,
  ScannerSecurityDirectory,
  ScanPolicyContextProvider,
  ValidatePresentationUseCase,
} from '@passos/application';
import { createHash, createPrivateKey, createPublicKey, generateKeyPairSync } from 'node:crypto';

@Injectable()
export class Us2ApplicationService {
  readonly reportingRepository = new InMemoryReportingRepository();
  readonly reporting = new ReportingService(this.reportingRepository);
  readonly exceptionRepository = new InMemoryExceptionRepository();
  readonly exceptions = new ExceptionManagementService(this.exceptionRepository);
  readonly operatorShiftRepository = new InMemoryOperatorShiftRepository();
  readonly operatorShifts = new OperatorShiftService(this.operatorShiftRepository);
  readonly scannerDeviceRepository = new InMemoryScannerDeviceRepository();
  readonly deviceEnrollments = new DeviceEnrollmentService(this.scannerDeviceRepository);
  readonly reconciliationRepository = new InMemoryReconciliationRepository();
  readonly reconciliation = new ReconciliationService(this.reconciliationRepository);
  readonly offlineRepository = new InMemoryOfflineRepository();
  readonly offlineSigningKeys = offlineSigningKeys();
  readonly offlineBundles = new OfflineBundleService(
    [
      {
        id: process.env.PASSOS_OFFLINE_SIGNING_PROFILE_ID ?? 'offline-signing-v1',
        ...this.offlineSigningKeys,
      },
    ],
    process.env.PASSOS_OFFLINE_SIGNING_PROFILE_ID ?? 'offline-signing-v1',
    this.offlineRepository,
  );
  readonly offlineSync = new OfflineSyncService(this.offlineRepository);
  readonly identities = new IdentityDirectory();
  readonly relationships = new RelationshipDirectory();
  readonly invitationRepository = new InMemoryInvitationRepository();
  readonly allowances = new HostAllowanceLedger();
  readonly invitations = new InvitationService(
    this.identities,
    this.invitationRepository,
    this.allowances,
  );
  readonly approvals = new ApprovalService(this.invitationRepository);
  readonly passRepository = new InMemoryPassRepository();
  readonly credentialRepository = new InMemoryCredentialRepository();
  readonly publicPassLinkRepository = new InMemoryPublicPassLinkRepository();
  readonly credentialTokens = new CredentialTokenService(
    [
      {
        id: process.env.PASSOS_CREDENTIAL_KEY_PROFILE_ID ?? 'online-v1',
        secret: credentialKey(),
        state: 'active',
      },
    ],
    process.env.PASSOS_CREDENTIAL_KEY_PROFILE_ID ?? 'online-v1',
  );
  readonly passes = new PassIssuanceService(
    this.invitationRepository,
    this.passRepository,
    this.credentialRepository,
    this.publicPassLinkRepository,
    this.credentialTokens,
  );
  readonly passChangeNotifications = new InMemoryPassChangeNotifications();
  readonly passChanges = new ChangePassUseCase(
    this.passRepository,
    this.credentialRepository,
    this.passes,
    this.passChangeNotifications,
  );
  readonly notificationRepository = new InMemoryNotificationRepository();
  readonly deliverySecretVault = new InMemoryDeliverySecretVault();
  readonly notifications = new PassNotificationService(
    this.notificationRepository,
    this.deliverySecretVault,
  );
  readonly scanRepository = new InMemoryScanDecisionRepository();
  readonly confirmationRepository = new InMemoryConfirmationMovementRepository();
  readonly scannerSecurity = new ScannerSecurityDirectory();
  readonly scanPolicy = new ScanPolicyContextProvider();
  readonly scanning = new ValidatePresentationUseCase(
    this.credentialTokens,
    this.credentialRepository,
    this.passRepository,
    this.scanRepository,
    this.scannerSecurity,
    this.scanPolicy,
    this.confirmationRepository,
  );
  readonly confirmations = new ConfirmDecisionUseCase(
    this.confirmationRepository,
    this.scanRepository,
    this.passRepository,
    this.scannerSecurity,
  );

  issueAndQueueDelivery(input: {
    readonly tenantId: string;
    readonly invitationId: string;
    readonly idempotencyKey: string;
    readonly actorId: string;
    readonly correlationId: string;
    readonly locale?: 'ar' | 'en';
  }) {
    const material = this.passes.issue(input);
    const invitation = this.invitationRepository.get(input.tenantId, input.invitationId);
    const intent = this.notifications.createIntent({
      tenantId: input.tenantId,
      passId: material.pass.id,
      recipientReference: invitation.visitorIdentityId,
      locale: input.locale ?? 'en',
      channel: 'email',
      publicLinkToken: material.publicLinkToken,
      credentialPresentation: material.credentialPresentation,
      idempotencyKey: `${input.idempotencyKey}:delivery`,
      correlationId: input.correlationId,
    });
    return Object.freeze({ pass: material.pass, notificationIntent: intent });
  }
}

function credentialKey(): Uint8Array {
  const configured = process.env.PASSOS_CREDENTIAL_LOOKUP_KEY;
  if (
    configured === undefined &&
    (process.env.PASSOS_ENVIRONMENT === 'production' ||
      process.env.PASSOS_ENVIRONMENT === 'staging')
  ) {
    throw new Error('PASSOS_CREDENTIAL_LOOKUP_KEY_REQUIRED');
  }
  return createHash('sha256')
    .update(configured ?? 'passos-local-development-credential-key')
    .digest();
}

function offlineSigningKeys() {
  const configured = process.env.PASSOS_OFFLINE_SIGNING_PRIVATE_KEY;
  if (
    configured === undefined &&
    (process.env.PASSOS_ENVIRONMENT === 'production' ||
      process.env.PASSOS_ENVIRONMENT === 'staging')
  ) {
    throw new Error('PASSOS_OFFLINE_SIGNING_PRIVATE_KEY_REQUIRED');
  }
  if (configured !== undefined) {
    const privateKey = createPrivateKey({
      key: Buffer.from(configured, 'base64'),
      format: 'der',
      type: 'pkcs8',
    });
    return {
      privateKey,
      publicKey: createPublicKey(privateKey.export({ format: 'pem', type: 'pkcs8' })),
    };
  }
  // Local and test processes use an ephemeral key. Governed environments must
  // inject a stable KMS-backed signing profile before enabling offline access.
  return generateKeyPairSync('ed25519');
}
