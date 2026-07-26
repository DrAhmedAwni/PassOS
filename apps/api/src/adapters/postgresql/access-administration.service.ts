import { Inject, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { Pool, PoolClient, QueryResultRow } from 'pg';

import { POSTGRES_POOL } from '../../platform/authentication/authentication.constants.js';

const assignablePermissions = new Set([
  'accounts:manage',
  'authenticated',
  'audit:view',
  'commercial:view',
  'clients:manage',
  'hold:create',
  'hold:release',
  'incidents:create',
  'invitations:manage',
  'operator-assignments:manage',
  'operator-shifts:force-close',
  'passes:manage',
  'passes:view',
  'privacy:correct',
  'privacy:export',
  'privacy:hold',
  'reconciliation:correct',
  'reports:export',
  'reports:view',
  'restrictions:manage',
  'reviews:decide',
  'scanner-devices:manage',
  'scanner:operate',
  'support:request',
  'support:view',
]);

export interface OwnerAuthority {
  readonly tenantId: string;
  readonly actorId: string;
  readonly permissions: readonly string[];
  readonly stepUpAt: string;
}

interface RoleRow extends QueryResultRow {
  tenant_id: string;
  code: string;
  name_en: string;
  name_ar: string;
  permissions: string[];
  system_role: boolean;
  lifecycle: string;
  version: number;
}

interface AccountRow extends QueryResultRow {
  id: string;
  tenant_id: string;
  oidc_subject: string;
  lifecycle: string;
  version: number;
  roles: unknown;
}

@Injectable()
export class PostgresAccessAdministrationService {
  constructor(@Inject(POSTGRES_POOL) private readonly pool: Pool) {}

  async listRoles(authority: OwnerAuthority) {
    authorizeAccess(authority, 'accounts:manage', false);
    const result = await this.pool.query<RoleRow>(
      `SELECT * FROM role_definitions
       WHERE tenant_id=$1 ORDER BY system_role DESC,code`,
      [authority.tenantId],
    );
    return result.rows.map(roleFrom);
  }

  async createRole(
    authority: OwnerAuthority,
    input: {
      code: string;
      nameEn: string;
      nameAr: string;
      permissions: readonly string[];
    },
  ) {
    authorizeAccess(authority, 'roles:manage', true);
    const code = input.code.trim().toLowerCase();
    if (
      !/^[a-z][a-z0-9-]{2,47}$/u.test(code) ||
      input.nameEn.trim().length < 2 ||
      input.nameEn.trim().length > 80 ||
      input.nameAr.trim().length < 2 ||
      input.nameAr.trim().length > 80
    ) {
      throw new Error('ROLE_DEFINITION_INVALID');
    }
    const permissions = [...new Set(['authenticated', ...input.permissions])];
    if (permissions.some((permission) => !assignablePermissions.has(permission))) {
      throw new Error('ROLE_PERMISSION_NOT_ASSIGNABLE');
    }
    return this.transaction(async (client) => {
      const result = await client.query<RoleRow>(
        `INSERT INTO role_definitions
          (tenant_id,code,name_en,name_ar,permissions,system_role,lifecycle)
         VALUES ($1,$2,$3,$4,$5,false,'active')
         RETURNING *`,
        [authority.tenantId, code, input.nameEn.trim(), input.nameAr.trim(), permissions],
      );
      const row = result.rows[0];
      if (row === undefined) throw new Error('ROLE_CREATE_FAILED');
      await evidence(client, authority, 'role.created', `role:${code}`);
      return roleFrom(row);
    });
  }

  async listAccounts(authority: OwnerAuthority) {
    authorizeAccess(authority, 'accounts:manage', false);
    const result = await this.pool.query<AccountRow>(
      `SELECT
         account.*,
         COALESCE(
           jsonb_agg(
             jsonb_build_object(
               'assignmentId',assignment.id,
               'roleCode',assignment.role_code,
               'organizationIds',assignment.organization_ids,
               'validFrom',assignment.valid_from,
               'validUntil',assignment.valid_until,
               'lifecycle',assignment.lifecycle
             )
             ORDER BY assignment.valid_from DESC
           ) FILTER (WHERE assignment.id IS NOT NULL),
           '[]'::jsonb
         ) AS roles
       FROM accounts account
       LEFT JOIN account_role_assignments assignment
         ON assignment.tenant_id=account.tenant_id
        AND assignment.account_id=account.id
       WHERE account.tenant_id=$1
       GROUP BY account.id
       ORDER BY account.id`,
      [authority.tenantId],
    );
    return result.rows.map((row) => ({
      id: row.id,
      oidcSubject: row.oidc_subject,
      lifecycle: row.lifecycle,
      version: row.version,
      roles: row.roles,
    }));
  }

  async provisionAccount(
    authority: OwnerAuthority,
    input: {
      oidcSubject: string;
      displayName: string;
      email: string;
      phone?: string;
      accountType: 'user' | 'staff';
      organizationId: string;
      siteIds: readonly string[];
      invitationLimit?: number;
      reason: string;
    },
  ) {
    authorizeAccess(authority, 'accounts:manage', true);
    const subject = input.oidcSubject.trim();
    const displayName = input.displayName.trim();
    const email = input.email.trim().toLowerCase();
    const phone = input.phone?.trim();
    const roleCode = input.accountType === 'user' ? 'resident' : 'staff';
    const invitationLimit = input.invitationLimit ?? 100;
    if (
      subject.length < 3 ||
      subject.length > 255 ||
      displayName.length < 2 ||
      displayName.length > 120 ||
      !/^[^@\s]+@[^@\s]+\.[^@\s]+$/u.test(email) ||
      (phone !== undefined && phone !== '' && !/^\+[1-9][0-9]{7,14}$/u.test(phone)) ||
      input.siteIds.length === 0 ||
      !Number.isSafeInteger(invitationLimit) ||
      invitationLimit < 1 ||
      invitationLimit > 10_000 ||
      input.reason.trim().length < 8 ||
      !/^[A-Za-z0-9._:@/+~-]+$/u.test(subject)
    ) {
      throw new Error('ACCOUNT_PROVISIONING_INVALID');
    }
    return this.transaction(async (client) => {
      await validateRoleAndOrganizations(client, authority.tenantId, roleCode, [
        input.organizationId,
      ]);
      const sites = await client.query(
        `SELECT id FROM sites
         WHERE tenant_id=$1 AND organization_id=$2 AND id=ANY($3::uuid[])
           AND lifecycle='active'`,
        [authority.tenantId, input.organizationId, [...new Set(input.siteIds)]],
      );
      if (sites.rowCount !== new Set(input.siteIds).size) {
        throw new Error('ACCOUNT_SITE_SCOPE_INVALID');
      }
      const accountResult = await client.query<AccountRow>(
        `INSERT INTO accounts(id,tenant_id,oidc_subject,lifecycle)
         VALUES ($1,$2,$3,'active')
         ON CONFLICT (tenant_id,oidc_subject)
         DO UPDATE SET lifecycle='active',version=accounts.version+1
         RETURNING *, '[]'::jsonb AS roles`,
        [randomUUID(), authority.tenantId, subject],
      );
      const account = accountResult.rows[0];
      if (account === undefined) throw new Error('ACCOUNT_PROVISIONING_FAILED');
      await client.query(
        `UPDATE account_role_assignments
         SET lifecycle='ended',valid_until=now()
         WHERE tenant_id=$1 AND account_id=$2 AND lifecycle='active'
           AND role_code IN ('resident','staff') AND role_code<>$3`,
        [authority.tenantId, account.id, roleCode],
      );
      const existingAssignment = await client.query<{ id: string }>(
        `SELECT id FROM account_role_assignments
         WHERE tenant_id=$1 AND account_id=$2 AND role_code=$3 AND lifecycle='active'
         ORDER BY valid_from DESC LIMIT 1`,
        [authority.tenantId, account.id, roleCode],
      );
      const assignmentId = existingAssignment.rows[0]?.id ?? randomUUID();
      if (existingAssignment.rows[0] === undefined) {
        await client.query(
          `INSERT INTO account_role_assignments
          (id,tenant_id,account_id,role_code,organization_ids,valid_from,
           lifecycle,assigned_by,reason,correlation_id)
         VALUES ($1,$2,$3,$4,$5,now(),'active',$6,$7,$8)`,
          [
            assignmentId,
            authority.tenantId,
            account.id,
            roleCode,
            [input.organizationId],
            authority.actorId,
            input.reason.trim(),
            randomUUID(),
          ],
        );
      }
      const linkedIdentity = await client.query<{ id: string }>(
        `SELECT identity.id
         FROM identities identity
         JOIN identity_account_links link
           ON link.tenant_id=identity.tenant_id AND link.identity_id=identity.id
         WHERE link.tenant_id=$1 AND link.account_id=$2 AND link.unlinked_at IS NULL
         ORDER BY link.linked_at DESC LIMIT 1`,
        [authority.tenantId, account.id],
      );
      const identityId = linkedIdentity.rows[0]?.id ?? randomUUID();
      if (linkedIdentity.rows[0] === undefined) {
        await client.query(
          `INSERT INTO identities
            (id,tenant_id,kind,display_name,contact,contact_classification,
             account_required,lifecycle)
           VALUES ($1,$2,'person',$3,$4::jsonb,'confidential',true,'active')`,
          [
            identityId,
            authority.tenantId,
            displayName,
            JSON.stringify({ email, ...(phone ? { phone } : {}) }),
          ],
        );
        await client.query(
          `INSERT INTO identity_account_links
            (id,tenant_id,identity_id,account_id,linked_at)
           VALUES ($1,$2,$3,$4,now())`,
          [randomUUID(), authority.tenantId, identityId, account.id],
        );
      } else {
        await client.query(
          `UPDATE identities
           SET display_name=$3,contact=$4::jsonb,lifecycle='active',
               version=version+1,updated_at=now()
           WHERE tenant_id=$1 AND id=$2`,
          [
            authority.tenantId,
            identityId,
            displayName,
            JSON.stringify({ email, ...(phone ? { phone } : {}) }),
          ],
        );
      }
      if (input.accountType === 'user') {
        const relationship = await client.query<{ id: string }>(
          `SELECT id FROM relationships
           WHERE tenant_id=$1 AND identity_id=$2 AND organization_id=$3
             AND type_code='AUTHORIZED_HOST' AND lifecycle='active'
           ORDER BY valid_from DESC LIMIT 1`,
          [authority.tenantId, identityId, input.organizationId],
        );
        if (relationship.rows[0] === undefined) {
          await client.query(
            `INSERT INTO relationships
              (id,tenant_id,organization_id,identity_id,type_code,site_ids,
               verification,valid_from,lifecycle)
             VALUES ($1,$2,$3,$4,'AUTHORIZED_HOST',$5,
                     'client-admin-provisioned',now(),'active')`,
            [
              randomUUID(),
              authority.tenantId,
              input.organizationId,
              identityId,
              [...new Set(input.siteIds)],
            ],
          );
        } else {
          await client.query(
            `UPDATE relationships
             SET site_ids=$4,version=version+1
             WHERE tenant_id=$1 AND id=$2 AND organization_id=$3`,
            [
              authority.tenantId,
              relationship.rows[0].id,
              input.organizationId,
              [...new Set(input.siteIds)],
            ],
          );
        }
        await client.query(
          `INSERT INTO host_allowances
            (tenant_id,host_identity_id,allowance_key,allowance_limit,consumed)
           VALUES ($1,$2,'visitor-invitation',$3,0)
           ON CONFLICT (tenant_id,host_identity_id,allowance_key)
           DO UPDATE SET allowance_limit=excluded.allowance_limit`,
          [authority.tenantId, identityId, invitationLimit],
        );
      }
      await evidence(
        client,
        authority,
        `account.${input.accountType}-provisioned`,
        `account:${account.id}`,
      );
      return {
        accountId: account.id,
        oidcSubject: account.oidc_subject,
        identityId,
        assignmentId,
        roleCode,
        accountType: input.accountType,
      };
    });
  }

  private async transaction<T>(work: (client: PoolClient) => Promise<T>): Promise<T> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const value = await work(client);
      await client.query('COMMIT');
      return value;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
}

async function validateRoleAndOrganizations(
  client: PoolClient,
  tenantId: string,
  roleCode: string,
  organizationIds: readonly string[],
): Promise<void> {
  const role = await client.query(
    `SELECT code FROM role_definitions
     WHERE tenant_id=$1 AND code=$2 AND lifecycle='active'`,
    [tenantId, roleCode],
  );
  if (role.rowCount !== 1 || organizationIds.length === 0) {
    throw new Error('ROLE_ASSIGNMENT_SCOPE_INVALID');
  }
  const organizations = await client.query(
    `SELECT id FROM organizations
     WHERE tenant_id=$1 AND id=ANY($2::uuid[]) AND lifecycle='active'`,
    [tenantId, [...new Set(organizationIds)]],
  );
  if (organizations.rowCount !== new Set(organizationIds).size) {
    throw new Error('ROLE_ASSIGNMENT_SCOPE_INVALID');
  }
}

function authorizeAccess(authority: OwnerAuthority, permission: string, stepUp: boolean): void {
  if (!authority.permissions.includes('*') && !authority.permissions.includes(permission)) {
    throw new Error('ACCESS_ADMIN_AUTHORITY_REQUIRED');
  }
  if (
    stepUp &&
    (!Number.isFinite(Date.parse(authority.stepUpAt)) ||
      Date.now() - Date.parse(authority.stepUpAt) > 10 * 60_000)
  ) {
    throw new Error('OWNER_STEP_UP_REQUIRED');
  }
}

async function evidence(
  client: PoolClient,
  authority: OwnerAuthority,
  action: string,
  target: string,
): Promise<void> {
  const now = new Date().toISOString();
  const correlationId = randomUUID();
  await client.query(
    `INSERT INTO audit_events
      (tenant_id,actor_id,effective_authority,scope,source,action,target,reason,
       correlation_id,outcome,occurred_at,recorded_at)
     VALUES ($1::uuid,$2,'access-admin',$1::uuid::text,'api',$3,$4,$3,$5,
             'success',$6,$6)`,
    [authority.tenantId, authority.actorId, action, target, correlationId, now],
  );
  await client.query(
    `INSERT INTO outbox_events
      (id,tenant_id,event_name,event_version,correlation_id,idempotency_key,
       occurred_at,payload)
     VALUES ($1,$2,$3,1,$4,$5,$6,$7::jsonb)`,
    [
      randomUUID(),
      authority.tenantId,
      action,
      correlationId,
      `${action}:${target}:${now}`,
      now,
      JSON.stringify({ target }),
    ],
  );
}

function roleFrom(row: RoleRow) {
  return {
    tenantId: row.tenant_id,
    code: row.code,
    nameEn: row.name_en,
    nameAr: row.name_ar,
    permissions: row.permissions,
    systemRole: row.system_role,
    lifecycle: row.lifecycle,
    version: row.version,
  };
}

export const rolePermissionCatalog = Object.freeze([...assignablePermissions].sort());
