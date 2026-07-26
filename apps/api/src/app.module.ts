import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { AuthorizationService } from '@passos/authorization';
import type { Pool } from 'pg';

import { AuthorizationGuard } from './platform/authorization/authorization.guard.js';
import { AuthenticationGuard } from './platform/authentication/authentication.guard.js';
import {
  POSTGRES_POOL,
  SESSION_CONTEXT_SERVICE,
} from './platform/authentication/authentication.constants.js';
import { SessionContextService } from './platform/authentication/session-context.service.js';
import { OidcAdapter } from './adapters/identity/oidc.adapter.js';
import { createPostgresPool } from './adapters/postgresql/database.js';
import { PostgresAccountMembershipRepository } from './adapters/postgresql/account-membership.repository.js';
import { PostgresScannerDeviceService } from './adapters/postgresql/scanner-device.service.js';
import { PostgresOperatorShiftService } from './adapters/postgresql/operator-shift.service.js';
import { PostgresAccessAdministrationService } from './adapters/postgresql/access-administration.service.js';
import { PostgresScanConfirmationService } from './adapters/postgresql/scan-confirmation.service.js';
import { PostgresPassService } from './adapters/postgresql/pass.service.js';
import { PostgresInvitationService } from './adapters/postgresql/invitation.service.js';
import { PostgresDirectoryService } from './adapters/postgresql/directory.service.js';
import { PostgresNotificationService } from './adapters/postgresql/notification.service.js';
import { PostgresOperationalReadService } from './adapters/postgresql/operational-read.service.js';
import { PostgresReportingService } from './adapters/postgresql/reporting.service.js';
import { PostgresExceptionService } from './adapters/postgresql/exception.service.js';
import { PostgresOfflineService } from './adapters/postgresql/offline.service.js';
import { PostgresReconciliationService } from './adapters/postgresql/reconciliation.service.js';
import { PostgresConfigurationService } from './adapters/postgresql/configuration.service.js';
import { PostgresTenancyService } from './adapters/postgresql/tenancy.service.js';
import { CredentialTokenProvider } from './adapters/credentials/credential-token.provider.js';
import { OfflineSigningProvider } from './adapters/credentials/offline-signing.provider.js';
import { PostgresApprovalService } from './adapters/postgresql/approval.service.js';
import { PostgresSessionRevocation } from './adapters/postgresql/session-revocation.service.js';
import { PostgresCommercialService } from './adapters/postgresql/commercial.service.js';
import { PostgresSupportService } from './adapters/postgresql/support.service.js';
import { PlatformController } from './platform/http/platform.controller.js';
import { HealthService } from './platform/telemetry/health.service.js';
import { ConfigurationController } from './modules/configuration/configuration.controller.js';
import { LocationsController } from './modules/locations/locations.controller.js';
import { OrganizationsController } from './modules/tenancy/organizations.controller.js';
import { TenancyController } from './modules/tenancy/tenancy.controller.js';
import { IdentityController } from './modules/identity/identity.controller.js';
import { InvitationsController } from './modules/invitations/invitations.controller.js';
import { NotificationsController } from './modules/invitations/notifications.controller.js';
import { ApprovalsController } from './modules/approvals/approvals.controller.js';
import { PassesController } from './modules/passes/passes.controller.js';
import { PublicPassController } from './modules/public-pass/public-pass.controller.js';
import { ScanningController } from './modules/scanning/scanning.controller.js';
import { ConfirmationsController } from './modules/confirmations/confirmations.controller.js';
import { MovementsController } from './modules/movements/movements.controller.js';
import { OfflineController } from './modules/offline/offline.controller.js';
import { ReconciliationController } from './modules/reconciliation/reconciliation.controller.js';
import { ScannerDevicesController } from './modules/scanner-devices/scanner-devices.controller.js';
import { OperatorShiftsController } from './modules/operator-shifts/operator-shifts.controller.js';
import { ExceptionsController } from './modules/exceptions/exceptions.controller.js';
import { ReportingController } from './modules/reporting/reporting.controller.js';
import { AuditController } from './modules/audit/audit.controller.js';
import { CommercialController } from './modules/commercial/commercial.controller.js';
import {
  SupportController,
  TenantSupportController,
} from './modules/support/support.controller.js';
import { AuthenticationController } from './modules/authentication/authentication.controller.js';
import { AccessAdministrationController } from './modules/authentication/access-administration.controller.js';
import { PlatformAnalyticsController } from './modules/analytics/platform-analytics.controller.js';
import { PostgresPlatformAnalyticsService } from './adapters/postgresql/platform-analytics.service.js';
import { PlatformIntelligenceController } from './modules/analytics/platform-intelligence.controller.js';
import { PostgresPlatformIntelligenceService } from './adapters/postgresql/platform-intelligence.service.js';
import { ClientDashboardController } from './modules/analytics/client-dashboard.controller.js';
import { PostgresClientDashboardService } from './adapters/postgresql/client-dashboard.service.js';
import { MobileHostController } from './modules/invitations/mobile-host.controller.js';
import { PostgresMobileHostService } from './adapters/postgresql/mobile-host.service.js';

@Module({
  controllers: [
    PlatformController,
    AuthenticationController,
    AccessAdministrationController,
    TenancyController,
    OrganizationsController,
    LocationsController,
    ConfigurationController,
    IdentityController,
    InvitationsController,
    NotificationsController,
    ApprovalsController,
    PassesController,
    PublicPassController,
    ScanningController,
    ConfirmationsController,
    MovementsController,
    OfflineController,
    ReconciliationController,
    ScannerDevicesController,
    OperatorShiftsController,
    ExceptionsController,
    ReportingController,
    AuditController,
    CommercialController,
    SupportController,
    TenantSupportController,
    PlatformAnalyticsController,
    PlatformIntelligenceController,
    ClientDashboardController,
    MobileHostController,
  ],
  providers: [
    AuthorizationService,
    {
      provide: POSTGRES_POOL,
      useFactory: (): Pool =>
        createPostgresPool({
          connectionString: requiredEnvironment('PASSOS_DATABASE_URL'),
        }),
    },
    {
      provide: SESSION_CONTEXT_SERVICE,
      inject: [POSTGRES_POOL],
      useFactory: (pool: Pool): SessionContextService =>
        new SessionContextService(
          new OidcAdapter({
            issuer: new URL(requiredEnvironment('PASSOS_OIDC_ISSUER')),
            jwksUri: new URL(requiredEnvironment('PASSOS_OIDC_JWKS_URI')),
            audience: requiredList('PASSOS_OIDC_AUDIENCES'),
          }),
          new PostgresAccountMembershipRepository(pool),
          new PostgresSessionRevocation(pool),
        ),
    },
    {
      provide: APP_GUARD,
      useClass: AuthenticationGuard,
    },
    {
      provide: APP_GUARD,
      useClass: AuthorizationGuard,
    },
    HealthService,
    PostgresScannerDeviceService,
    PostgresOperatorShiftService,
    PostgresAccessAdministrationService,
    PostgresScanConfirmationService,
    PostgresPassService,
    PostgresInvitationService,
    PostgresDirectoryService,
    PostgresNotificationService,
    PostgresOperationalReadService,
    PostgresReportingService,
    PostgresExceptionService,
    PostgresOfflineService,
    PostgresReconciliationService,
    PostgresConfigurationService,
    PostgresTenancyService,
    CredentialTokenProvider,
    OfflineSigningProvider,
    PostgresApprovalService,
    PostgresCommercialService,
    PostgresSupportService,
    PostgresPlatformAnalyticsService,
    PostgresPlatformIntelligenceService,
    PostgresClientDashboardService,
    PostgresMobileHostService,
  ],
})
export class AppModule {}

function requiredEnvironment(name: string): string {
  const value = process.env[name];
  if (value === undefined || value.trim().length === 0) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function requiredList(name: string): string[] {
  const values = [
    ...new Set(
      requiredEnvironment(name)
        .split(',')
        .map((value) => value.trim())
        .filter((value) => value.length > 0),
    ),
  ];
  if (values.length === 0 || values.length > 10) {
    throw new Error(`${name}_INVALID`);
  }
  return values;
}
