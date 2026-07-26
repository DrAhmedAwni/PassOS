import { randomUUID } from 'node:crypto';

import { Pool } from 'pg';

import { PostgresApprovalService } from '../../apps/api/src/adapters/postgresql/approval.service.js';
import { PostgresCommercialService } from '../../apps/api/src/adapters/postgresql/commercial.service.js';
import { PostgresConfigurationService } from '../../apps/api/src/adapters/postgresql/configuration.service.js';
import { PostgresDirectoryService } from '../../apps/api/src/adapters/postgresql/directory.service.js';
import { PostgresInvitationService } from '../../apps/api/src/adapters/postgresql/invitation.service.js';
import { PostgresSessionRevocation } from '../../apps/api/src/adapters/postgresql/session-revocation.service.js';
import { PostgresSupportService } from '../../apps/api/src/adapters/postgresql/support.service.js';
import { PostgresTenancyService } from '../../apps/api/src/adapters/postgresql/tenancy.service.js';
import { runMigrations } from '../../apps/api/src/migrations/run-migrations.js';

const baseUrl =
  process.env.PASSOS_DATABASE_URL ??
  'postgresql://passos_local:local_only_change_me@localhost:5432/passos';
const parsed = new URL(baseUrl);
const databaseName = `passos_qualification_${randomUUID().replaceAll('-', '')}`;
if (!/^passos_qualification_[a-f0-9]{32}$/u.test(databaseName)) {
  throw new Error('QUALIFICATION_DATABASE_NAME_INVALID');
}
const adminUrl = new URL(parsed);
adminUrl.pathname = '/postgres';
const qualificationUrl = new URL(parsed);
qualificationUrl.pathname = `/${databaseName}`;
const ownerId = randomUUID();

async function main(): Promise<void> {
  const admin = new Pool({ connectionString: adminUrl.toString(), max: 1 });
  let pool: Pool | undefined;
  try {
    await admin.query(`CREATE DATABASE "${databaseName}"`);
    pool = new Pool({ connectionString: qualificationUrl.toString(), max: 4 });
    await runMigrations(pool, 'platform-runtime-qualification', 'qualification');

    const platformAuthority = { actorId: ownerId, permissions: ['*'] };
    const tenancy = new PostgresTenancyService(pool);
    const tenant = await tenancy.provisionTenant(platformAuthority, {
      reference: 'runtime-qualification',
      name: 'Runtime Qualification',
      administratorSubject: 'runtime-admin@example.invalid',
      compound: { reference: 'initial-compound', name: 'Initial Compound' },
      site: { reference: 'initial-site', name: 'Initial Site' },
      gate: { reference: 'initial-gate', name: 'Initial Gate' },
      timezone: 'Africa/Cairo',
    });
    if ((await tenancy.listTenants(platformAuthority)).length !== 1) {
      throw new Error('TENANCY_LIST_PERSISTENCE_FAILED');
    }

    const directoryAuthority = {
      tenantId: tenant.id,
      actorId: ownerId,
      permissions: ['*'],
      organizationIds: ['*'],
    };
    const directory = new PostgresDirectoryService(pool);
    const setup = await directory.setupClient(directoryAuthority, {
      clientReference: 'runtime-client',
      clientName: 'Runtime Client',
      siteReference: 'runtime-site',
      siteName: 'Runtime Site',
      gateReference: 'runtime-gate',
      gateName: 'Runtime Gate',
      hostName: 'Runtime Host',
      hostEmail: 'runtime-host@example.invalid',
      timezone: 'Africa/Cairo',
    });
    await seedOwnerAccount(pool, tenant.id, setup.organizationId);

    const commercial = new PostgresCommercialService(pool);
    const commercialState = await commercial.provision(platformAuthority, tenant.id, {
      supportTier: 'standard',
      packageLines: [
        { capability: 'r1', quantity: 1 },
        { capability: 'invitations', quantity: 100 },
      ],
      providerReference: 'qualification-provider',
    });
    const entitlements = await commercial.resolve(
      platformAuthority,
      tenant.id,
      new Date().toISOString(),
    );
    if (commercialState.entitlements.length !== 2 || entitlements.length !== 2) {
      throw new Error('COMMERCIAL_PERSISTENCE_FAILED');
    }
    const usage = await commercial.meter(platformAuthority, tenant.id, {
      capability: 'invitations',
      quantity: 1,
      idempotencyKey: 'runtime-commercial-usage-0001',
    });
    const replayedUsage = await commercial.meter(platformAuthority, tenant.id, {
      capability: 'invitations',
      quantity: 1,
      idempotencyKey: 'runtime-commercial-usage-0001',
    });
    if (usage.id !== replayedUsage.id) throw new Error('COMMERCIAL_USAGE_NOT_IDEMPOTENT');

    const configuration = new PostgresConfigurationService(pool);
    const configurationAuthority = {
      tenantId: tenant.id,
      actorId: ownerId,
      permissions: ['*'],
      organizationIds: ['*'],
    };
    const draftConfiguration = await configuration.createDraft(configurationAuthority, {
      scope: { kind: 'organization', id: setup.organizationId },
      schemaId: 'pilot-access',
      schemaVersion: 1,
      payload: { mfaRequired: true, auditEnabled: true },
      expectedParentVersion: 0,
      correlationId: 'runtime-configuration-draft',
    });
    const simulation = await configuration.simulate(configurationAuthority, draftConfiguration.id);
    const published = await configuration.publish(
      configurationAuthority,
      draftConfiguration.id,
      'runtime-configuration-publish',
    );
    if (!simulation.eligible || published.status !== 'published') {
      throw new Error('CONFIGURATION_PERSISTENCE_FAILED');
    }
    const blockedConfiguration = await configuration.createDraft(configurationAuthority, {
      scope: { kind: 'organization', id: setup.organizationId },
      schemaId: 'pilot-access',
      schemaVersion: 1,
      payload: { mfaRequired: false, auditEnabled: true },
      expectedParentVersion: published.version,
      correlationId: 'runtime-configuration-blocked-draft',
    });
    let blockedPublishRejected = false;
    try {
      await configuration.publish(
        configurationAuthority,
        blockedConfiguration.id,
        'runtime-configuration-blocked-publish',
      );
    } catch {
      blockedPublishRejected = true;
    }
    const blockedEvidence = await pool.query<{ validation_blockers: string[] }>(
      `SELECT validation_blockers FROM configuration_versions
       WHERE tenant_id=$1 AND id=$2`,
      [tenant.id, blockedConfiguration.id],
    );
    if (!blockedPublishRejected || blockedEvidence.rows[0]?.validation_blockers.length !== 1) {
      throw new Error('CONFIGURATION_BLOCKERS_NOT_PERSISTED');
    }

    const readinessAuthority = {
      tenantId: tenant.id,
      actorId: ownerId,
      permissions: ['*'],
      organizationIds: ['*'],
    };
    const readiness = await tenancy.requestGoLive(readinessAuthority, setup.organizationId, [
      'SECURITY_REVIEW_COMPLETE',
      'PRIVACY_REVIEW_COMPLETE',
      'UAT_EVIDENCE_COMPLETE',
    ]);
    const storedReadiness = await tenancy.getReadiness(readinessAuthority, setup.organizationId);
    if (!readiness.ready || !storedReadiness.ready) {
      throw new Error('READINESS_PERSISTENCE_FAILED');
    }

    const invitations = new PostgresInvitationService(pool);
    const clientAuthority = {
      tenantId: tenant.id,
      actorId: randomUUID(),
      permissions: ['invitations:manage'],
      organizationIds: [setup.organizationId],
    };
    const invitation = await invitations.createDraft(clientAuthority, {
      organizationId: setup.organizationId,
      hostIdentityId: setup.hostIdentityId,
      visitor: {
        displayName: 'Approval Visitor',
        email: 'approval-visitor@example.invalid',
      },
      siteId: setup.siteId,
      accessPointId: setup.accessPointId,
      validFrom: new Date(Date.now() - 60_000).toISOString(),
      validUntil: new Date(Date.now() + 3_600_000).toISOString(),
      purpose: 'Approval persistence qualification',
      details: {},
      idempotencyKey: 'runtime-invitation-create-0001',
      correlationId: 'runtime-invitation-create',
    });
    const approvals = new PostgresApprovalService(pool);
    const request = await approvals.requestApproval(clientAuthority, {
      invitationId: invitation.id,
      expectedVersion: invitation.version,
      idempotencyKey: 'runtime-approval-request-0001',
      correlationId: 'runtime-approval-request',
    });
    const approvalAuthority = {
      tenantId: tenant.id,
      organizationId: setup.organizationId,
      actorId: ownerId,
      permissions: ['*'],
      organizationIds: ['*'],
      stepUpAt: new Date().toISOString(),
    };
    const queue = await approvals.queue(approvalAuthority);
    const decision = await approvals.decide(approvalAuthority, {
      approvalRequestId: request.id,
      expectedVersion: request.version,
      idempotencyKey: 'runtime-approval-decision-0001',
      outcome: 'approve',
      reason: 'Approved by runtime qualification',
      correlationId: 'runtime-approval-decision',
    });
    const replayedDecision = await approvals.decide(approvalAuthority, {
      approvalRequestId: request.id,
      expectedVersion: request.version,
      idempotencyKey: 'runtime-approval-decision-0001',
      outcome: 'approve',
      reason: 'Approved by runtime qualification',
      correlationId: 'runtime-approval-decision',
    });
    if (queue.length !== 1 || decision.id !== replayedDecision.id) {
      throw new Error('APPROVAL_PERSISTENCE_FAILED');
    }

    const support = new PostgresSupportService(pool);
    const supportAuthority = {
      actorId: ownerId,
      permissions: ['*'],
      stepUpAt: new Date().toISOString(),
    };
    const supportSession = await support.request(supportAuthority, {
      tenantId: tenant.id,
      purpose: 'Runtime persistence qualification',
      scope: [`organization:${setup.organizationId}`],
      allowedActions: ['configuration:view'],
      durationMinutes: 30,
    });
    await support.approve(supportAuthority, supportSession.id);
    const enforced = await support.enforce(supportAuthority, supportSession.id, {
      tenantId: tenant.id,
      scope: `organization:${setup.organizationId}`,
      action: 'configuration:view',
    });
    await support.close(supportAuthority, supportSession.id, 'ended');
    if (!enforced.visible || (await support.visible(supportAuthority, tenant.id)).length !== 0) {
      throw new Error('SUPPORT_PERSISTENCE_FAILED');
    }

    const revocations = new PostgresSessionRevocation(pool);
    await revocations.revoke({
      sessionId: 'qualification-session',
      revokedBy: ownerId,
      reason: 'qualification',
    });
    if (!(await revocations.isRevoked('qualification-session'))) {
      throw new Error('SESSION_REVOCATION_PERSISTENCE_FAILED');
    }

    const updatedTenant = await tenancy.updateTenantLifecycle(
      platformAuthority,
      tenant.id,
      tenant.version,
      'limited',
    );
    const evidence = await pool.query<{
      audit_count: string;
      outbox_count: string;
      support_audit_count: string;
    }>(
      `SELECT
        (SELECT count(*)::text FROM audit_events WHERE tenant_id=$1) audit_count,
        (SELECT count(*)::text FROM outbox_events WHERE tenant_id=$1) outbox_count,
        (SELECT count(*)::text FROM support_session_audit WHERE tenant_id=$1)
          support_audit_count`,
      [tenant.id],
    );
    const counts = evidence.rows[0];
    if (
      updatedTenant.lifecycle !== 'limited' ||
      Number(counts?.audit_count ?? 0) < 10 ||
      Number(counts?.outbox_count ?? 0) < 10 ||
      Number(counts?.support_audit_count ?? 0) !== 4
    ) {
      throw new Error('PLATFORM_RUNTIME_EVIDENCE_INCOMPLETE');
    }

    process.stdout.write(
      `${JSON.stringify({
        result: 'PASS',
        tenancyPersisted: true,
        commercialPersisted: true,
        configurationPersisted: true,
        configurationBlockersPersisted: true,
        readinessDerivedAndPersisted: true,
        approvalsPersisted: true,
        supportPersisted: true,
        sessionRevocationPersisted: true,
        auditOutboxPersisted: true,
      })}\n`,
    );
  } finally {
    if (pool !== undefined) await pool.end();
    await admin.query(
      `SELECT pg_terminate_backend(pid) FROM pg_stat_activity
       WHERE datname=$1 AND pid<>pg_backend_pid()`,
      [databaseName],
    );
    await admin.query(`DROP DATABASE IF EXISTS "${databaseName}"`);
    await admin.end();
  }
}

async function seedOwnerAccount(
  pool: Pool,
  tenantId: string,
  organizationId: string,
): Promise<void> {
  await pool.query(
    `INSERT INTO accounts (id,tenant_id,oidc_subject,lifecycle)
     VALUES ($1,$2,'qualification-owner','active')`,
    [ownerId, tenantId],
  );
  await pool.query(
    `INSERT INTO account_role_assignments
      (id,tenant_id,account_id,role_code,organization_ids,valid_from,lifecycle,
       assigned_by,reason,correlation_id)
     VALUES ($1,$2,$3,'owner',ARRAY[$4::uuid],now()-interval '1 minute','active',
             'qualification','qualification','qualification')`,
    [randomUUID(), tenantId, ownerId, organizationId],
  );
}

void main();
