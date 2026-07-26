import pg from 'pg';
import { randomUUID } from 'node:crypto';

import { PostgresAccessAdministrationService } from '../../apps/api/src/adapters/postgresql/access-administration.service.js';
import { PostgresApprovalService } from '../../apps/api/src/adapters/postgresql/approval.service.js';
import { PostgresClientDashboardService } from '../../apps/api/src/adapters/postgresql/client-dashboard.service.js';
import { PostgresDirectoryService } from '../../apps/api/src/adapters/postgresql/directory.service.js';
import { PostgresInvitationService } from '../../apps/api/src/adapters/postgresql/invitation.service.js';
import { PostgresMobileHostService } from '../../apps/api/src/adapters/postgresql/mobile-host.service.js';

const connectionString = process.env.PASSOS_DATABASE_URL;
if (!connectionString) throw new Error('PASSOS_DATABASE_URL_REQUIRED');

const pool = new pg.Pool({ connectionString });

async function main(): Promise<void> {
  try {
    const context = await pool.query<{
      account_id: string;
      tenant_id: string;
      organization_id: string;
      site_id: string;
      access_point_id: string;
      permissions: string[];
    }>(
      `SELECT account.id account_id,account.tenant_id,
              organization.id organization_id,site.id site_id,
              access_point.id access_point_id,role.permissions
       FROM accounts account
       JOIN account_role_assignments assignment
         ON assignment.tenant_id=account.tenant_id AND assignment.account_id=account.id
       JOIN role_definitions role
         ON role.tenant_id=assignment.tenant_id AND role.code=assignment.role_code
       JOIN organizations organization ON organization.tenant_id=account.tenant_id
       JOIN sites site
         ON site.tenant_id=organization.tenant_id AND site.organization_id=organization.id
       JOIN access_points access_point
         ON access_point.tenant_id=site.tenant_id AND access_point.site_id=site.id
       WHERE account.oidc_subject='client-admin-local'
         AND assignment.role_code='client-admin' AND assignment.lifecycle='active'
       ORDER BY organization.created_at,site.id LIMIT 1`,
    );
    const row = context.rows[0];
    if (row === undefined) throw new Error('CLIENT_CONTROL_QUALIFICATION_SEED_REQUIRED');
    if (row.permissions.includes('*')) throw new Error('CLIENT_ADMIN_WILDCARD_NOT_REMOVED');
    if (!row.permissions.includes('invitations:approve')) {
      throw new Error('CLIENT_APPROVAL_PERMISSION_MISSING');
    }
    const authority = {
      tenantId: row.tenant_id,
      actorId: row.account_id,
      permissions: row.permissions,
      stepUpAt: new Date().toISOString(),
    };
    const access = new PostgresAccessAdministrationService(pool);
    const directory = new PostgresDirectoryService(pool);
    const dashboard = new PostgresClientDashboardService(pool);
    const mobileHosts = new PostgresMobileHostService(pool);
    const invitations = new PostgresInvitationService(pool);
    const approvals = new PostgresApprovalService(pool);

    const user = await access.provisionAccount(authority, {
      oidcSubject: 'runtime-resident@example.test',
      displayName: 'Runtime Resident',
      email: 'runtime-resident@example.test',
      accountType: 'user',
      organizationId: row.organization_id,
      siteIds: [row.site_id],
      invitationLimit: 100,
      reason: 'Client portal runtime qualification user',
    });
    const staff = await access.provisionAccount(authority, {
      oidcSubject: 'runtime-staff@example.test',
      displayName: 'Runtime Staff',
      email: 'runtime-staff@example.test',
      accountType: 'staff',
      organizationId: row.organization_id,
      siteIds: [row.site_id],
      reason: 'Client portal runtime qualification staff',
    });
    let propertyMutationDenied = false;
    try {
      await directory.createSite(
        {
          tenantId: row.tenant_id,
          actorId: row.account_id,
          permissions: row.permissions,
          organizationIds: [row.organization_id],
        },
        {
          organizationId: row.organization_id,
          reference: 'forbidden-client-site',
          name: 'Forbidden Client Site',
          timezone: 'Africa/Cairo',
        },
      );
    } catch (error) {
      propertyMutationDenied =
        error instanceof Error && error.message === 'PROPERTY_CONFIGURATION_AUTHORITY_REQUIRED';
    }
    let roleMutationDenied = false;
    try {
      await access.createRole(authority, {
        code: 'forbidden-owner',
        nameEn: 'Forbidden Owner',
        nameAr: 'مالك مرفوض',
        permissions: ['accounts:manage'],
      });
    } catch (error) {
      roleMutationDenied =
        error instanceof Error && error.message === 'ACCESS_ADMIN_AUTHORITY_REQUIRED';
    }
    const result = await dashboard.overview({
      tenantId: row.tenant_id,
      permissions: row.permissions,
      organizationIds: [row.organization_id],
    });
    const mobileHost = await mobileHosts.context({
      tenantId: row.tenant_id,
      actorId: user.accountId,
      permissions: ['authenticated', 'invitations:manage', 'passes:view'],
      organizationIds: [row.organization_id],
    });
    const qualificationId = randomUUID();
    const invitation = await invitations.createDraft(
      {
        tenantId: row.tenant_id,
        actorId: user.accountId,
        permissions: ['authenticated', 'invitations:manage', 'passes:view'],
        organizationIds: [row.organization_id],
      },
      {
        organizationId: row.organization_id,
        hostIdentityId: user.identityId,
        visitor: {
          displayName: 'Runtime Visitor',
          email: `runtime-visitor-${qualificationId}@example.test`,
        },
        siteId: row.site_id,
        accessPointId: row.access_point_id,
        validFrom: new Date(Date.now() + 300_000).toISOString(),
        validUntil: new Date(Date.now() + 10_800_000).toISOString(),
        purpose: 'Client approval runtime qualification',
        details: {},
        idempotencyKey: `runtime-create-${qualificationId}`,
        correlationId: qualificationId,
      },
    );
    await approvals.requestApproval(
      {
        tenantId: row.tenant_id,
        actorId: user.accountId,
        permissions: ['authenticated', 'invitations:manage', 'passes:view'],
        organizationIds: [row.organization_id],
      },
      {
        invitationId: invitation.id,
        expectedVersion: invitation.version,
        idempotencyKey: `runtime-submit-${qualificationId}`,
        correlationId: qualificationId,
      },
    );
    const approvalQueue = await approvals.queue({
      tenantId: row.tenant_id,
      actorId: row.account_id,
      permissions: row.permissions,
      organizationIds: [row.organization_id],
    });
    const persisted = await pool.query<{
      user_relationships: string;
      identity_links: string;
      evidence: string;
    }>(
      `SELECT
        (SELECT count(*) FROM relationships
         WHERE tenant_id=$1 AND identity_id=$2 AND type_code='AUTHORIZED_HOST'
           AND lifecycle='active')::text user_relationships,
        (SELECT count(*) FROM identity_account_links
         WHERE tenant_id=$1 AND identity_id IN ($2,$3) AND unlinked_at IS NULL)::text identity_links,
        (SELECT count(*) FROM audit_events
         WHERE tenant_id=$1 AND action IN
           ('account.user-provisioned','account.staff-provisioned'))::text evidence`,
      [row.tenant_id, user.identityId, staff.identityId],
    );
    const facts = persisted.rows[0];
    if (
      !propertyMutationDenied ||
      !roleMutationDenied ||
      user.roleCode !== 'resident' ||
      staff.roleCode !== 'staff' ||
      Number(facts?.user_relationships) !== 1 ||
      Number(facts?.identity_links) !== 2 ||
      Number(facts?.evidence) < 2 ||
      mobileHost.identityId !== user.identityId ||
      mobileHost.destinations.length < 1 ||
      !approvalQueue.some((item) => item.invitationId === invitation.id) ||
      mobileHost.destinations.some(
        (destination) => destination.organizationId !== row.organization_id,
      ) ||
      result.properties.length < 1 ||
      result.metrics.users < 1 ||
      result.metrics.staff < 1 ||
      !result.privacy.aggregateOnly
    ) {
      throw new Error('CLIENT_CONTROL_RUNTIME_QUALIFICATION_FAILED');
    }
    console.log(
      JSON.stringify({
        status: 'passed',
        wildcardRemoved: true,
        propertyMutationDenied,
        roleMutationDenied,
        residentProvisioned: user.roleCode === 'resident',
        residentMobileDestinations: mobileHost.destinations.length,
        clientApprovalQueue: true,
        staffProvisioned: staff.roleCode === 'staff',
        assignedProperties: result.properties.length,
        users: result.metrics.users,
        staff: result.metrics.staff,
        aggregateOnly: result.privacy.aggregateOnly,
        auditEvents: Number(facts.evidence),
      }),
    );
  } finally {
    await pool.end();
  }
}

void main();
