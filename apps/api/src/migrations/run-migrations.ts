import { createHash } from 'node:crypto';
import { randomUUID } from 'node:crypto';

import type { Pool } from 'pg';

import { foundationMigration } from './001-foundation.js';
import { tenancyLocationsConfigurationMigration } from './002-tenancy-locations-configuration.js';
import { identityInvitationsMigration } from './003-identity-invitations.js';
import { approvalsMigration } from './004-approvals.js';
import { passesCredentialsMigration } from './005-passes-credentials.js';
import { scanDecisionsMigration } from './006-scan-decisions.js';
import { confirmationsMovementsMigration } from './007-confirmations-movements.js';
import { offlineScannerMigration } from './008-offline-sync.js';
import { reconciliationMigration } from './009-reconciliation.js';
import { passChangesMigration } from './010-pass-changes.js';
import { scannerDevicesMigration } from './011-scanner-devices.js';
import { operatorShiftsMigration } from './012-operator-shifts.js';
import { restrictionsReviewsIncidentsMigration } from './013-restrictions-reviews-incidents.js';
import { reportingMigration } from './014-reporting.js';
import { commercialSupportMigration } from './015-commercial-support.js';
import { authorizationContextMigration } from './016-authorization-context.js';
import { tenantRolesMigration } from './017-tenant-roles.js';
import { passDeliverySecretsMigration } from './018-pass-delivery-secrets.js';
import { crossPlatformOfflineMigration } from './019-cross-platform-offline.js';
import { platformRuntimePersistenceMigration } from './020-platform-runtime-persistence.js';
import { deviceBoundOfflineProjectionsMigration } from './021-device-bound-offline-projections.js';
import { clientAdministratorRoleMigration } from './022-client-administrator-role.js';
import { platformOwnerIsolationMigration } from './023-platform-owner-isolation.js';
import { supportExtensionWorkflowMigration } from './024-support-extension-workflow.js';
import { platformBusinessIntelligenceMigration } from './025-platform-business-intelligence.js';
import { clientControlBoundaryMigration } from './026-client-control-boundary.js';
import { clientOrganizationScopeMigration } from './027-client-organization-scope.js';
import { clientInvitationApprovalMigration } from './028-client-invitation-approval.js';

const migrations = [
  foundationMigration,
  tenancyLocationsConfigurationMigration,
  identityInvitationsMigration,
  approvalsMigration,
  passesCredentialsMigration,
  scanDecisionsMigration,
  confirmationsMovementsMigration,
  offlineScannerMigration,
  reconciliationMigration,
  passChangesMigration,
  scannerDevicesMigration,
  operatorShiftsMigration,
  restrictionsReviewsIncidentsMigration,
  reportingMigration,
  commercialSupportMigration,
  authorizationContextMigration,
  tenantRolesMigration,
  passDeliverySecretsMigration,
  crossPlatformOfflineMigration,
  platformRuntimePersistenceMigration,
  deviceBoundOfflineProjectionsMigration,
  clientAdministratorRoleMigration,
  platformOwnerIsolationMigration,
  supportExtensionWorkflowMigration,
  platformBusinessIntelligenceMigration,
  clientControlBoundaryMigration,
  clientOrganizationScopeMigration,
  clientInvitationApprovalMigration,
] as const;

export async function runMigrations(
  pool: Pool,
  buildReference: string,
  actorReference: string,
): Promise<void> {
  for (const migration of migrations) {
    const checksum = createHash('sha256').update(migration.sql).digest('hex');
    const exists = await pool
      .query<{ checksum_sha256: string }>(
        'SELECT checksum_sha256 FROM migration_journal WHERE migration_id = $1',
        [migration.id],
      )
      .catch(() => ({ rows: [] }));
    if (exists.rows[0]?.checksum_sha256 === checksum) continue;
    if (exists.rows.length > 0) throw new Error('MIGRATION_CHECKSUM_MISMATCH');

    const client = await pool.connect();
    const correlationId = randomUUID();
    try {
      await client.query('BEGIN');
      await client.query(migration.sql);
      await client.query(
        `INSERT INTO migration_journal
          (migration_id, checksum_sha256, build_reference, actor_reference,
           correlation_id, started_at, completed_at, result)
         VALUES ($1,$2,$3,$4,$5,now(),now(),'succeeded')`,
        [migration.id, checksum, buildReference, actorReference, correlationId],
      );
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
}
