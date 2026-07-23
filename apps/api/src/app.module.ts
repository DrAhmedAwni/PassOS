import { Module } from '@nestjs/common';
import { AuthorizationService } from '@passos/authorization';

import { AuthorizationGuard } from './platform/authorization/authorization.guard.js';
import { PlatformController } from './platform/http/platform.controller.js';
import { HealthService } from './platform/telemetry/health.service.js';
import { ConfigurationController } from './modules/configuration/configuration.controller.js';
import { LocationsController } from './modules/locations/locations.controller.js';
import { OrganizationsController } from './modules/tenancy/organizations.controller.js';
import { TenancyController } from './modules/tenancy/tenancy.controller.js';
import { Us1ApplicationService } from './modules/us1-application.service.js';
import { IdentityController } from './modules/identity/identity.controller.js';
import { InvitationsController } from './modules/invitations/invitations.controller.js';
import { NotificationsController } from './modules/invitations/notifications.controller.js';
import { Us2ApplicationService } from './modules/us2-application.service.js';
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
import { SupportController } from './modules/support/support.controller.js';

@Module({
  controllers: [
    PlatformController,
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
  ],
  providers: [
    AuthorizationService,
    AuthorizationGuard,
    HealthService,
    Us1ApplicationService,
    Us2ApplicationService,
  ],
})
export class AppModule {}
