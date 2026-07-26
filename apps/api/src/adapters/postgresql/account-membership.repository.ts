import type { Pool, QueryResultRow } from 'pg';

import type {
  AccountMembershipReader,
  VerifiedAccountMembership,
} from '../../platform/authentication/session-context.service.js';

interface MembershipRow extends QueryResultRow {
  readonly account_id: string;
  readonly tenant_id: string;
  readonly organization_ids: readonly string[];
  readonly site_ids: readonly string[];
  readonly role_code: string;
  readonly permissions: readonly string[];
  readonly account_lifecycle: string;
  readonly tenant_lifecycle: string;
}

interface StaffContextRow extends QueryResultRow {
  readonly assignment_id: string;
  readonly device_id: string;
  readonly organization_id: string;
  readonly site_id: string;
  readonly access_point_ids: readonly string[];
  readonly directions: readonly ('entry' | 'exit')[];
  readonly device_lifecycle: string;
  readonly health_state: string;
  readonly shift_id: string | null;
  readonly shift_status: string | null;
  readonly shift_access_point_id: string | null;
  readonly shift_direction: 'entry' | 'exit' | null;
  readonly shift_expires_at: Date | null;
}

export class PostgresAccountMembershipRepository implements AccountMembershipReader {
  constructor(private readonly pool: Pool) {}

  async findByOidcSubject(subject: string): Promise<readonly VerifiedAccountMembership[]> {
    const result = await this.pool.query<MembershipRow>(
      `SELECT
         a.id AS account_id,
         a.tenant_id,
         ara.organization_ids,
         CASE
           WHEN cardinality(ara.organization_ids)=0 THEN ARRAY[]::uuid[]
           ELSE ARRAY(
             SELECT site.id
             FROM sites site
             WHERE site.tenant_id=ara.tenant_id
               AND site.organization_id=ANY(ara.organization_ids)
               AND site.lifecycle='active'
           )
         END AS site_ids,
         ara.role_code,
         rd.permissions,
         a.lifecycle AS account_lifecycle,
         t.lifecycle AS tenant_lifecycle
       FROM accounts a
       JOIN tenants t ON t.id = a.tenant_id
       JOIN account_role_assignments ara
         ON ara.account_id = a.id
        AND ara.tenant_id = a.tenant_id
        AND ara.lifecycle = 'active'
        AND ara.valid_from <= now()
        AND (ara.valid_until IS NULL OR ara.valid_until > now())
       JOIN role_definitions rd
         ON rd.tenant_id = ara.tenant_id
        AND rd.code = ara.role_code
        AND rd.lifecycle = 'active'
       WHERE a.oidc_subject = $1`,
      [subject],
    );
    return Promise.all(
      result.rows.map(async (row) => ({
        accountId: row.account_id,
        tenantId: row.tenant_id,
        organizationIds: row.organization_ids,
        siteIds: row.site_ids,
        roleCode: row.role_code,
        permissions: row.permissions,
        active: row.account_lifecycle === 'active',
        tenantActive: row.tenant_lifecycle === 'active',
        staffContexts: await this.findStaffContexts(row.account_id, row.tenant_id),
      })),
    );
  }

  private async findStaffContexts(
    accountId: string,
    tenantId: string,
  ): Promise<VerifiedAccountMembership['staffContexts']> {
    const result = await this.pool.query<StaffContextRow>(
      `SELECT
         assignment.id AS assignment_id,
         device.id AS device_id,
         assignment.organization_id,
         assignment.site_id,
         assignment.access_point_ids,
         assignment.directions,
         device.lifecycle AS device_lifecycle,
         device.health_state,
         shift.id AS shift_id,
         shift.status AS shift_status,
         shift.access_point_id AS shift_access_point_id,
         shift.direction AS shift_direction,
         shift.session_expires_at AS shift_expires_at
       FROM scanner_operator_assignments assignment
       JOIN scanner_devices device
         ON device.tenant_id = assignment.tenant_id
        AND device.id = ANY(assignment.device_ids)
       LEFT JOIN operator_shifts shift
         ON shift.tenant_id = assignment.tenant_id
        AND shift.assignment_id = assignment.id
        AND shift.device_id = device.id
        AND shift.status = 'active'
        AND shift.session_expires_at > now()
       WHERE assignment.tenant_id = $1
         AND assignment.operator_id = $2
         AND assignment.status = 'active'
         AND assignment.effective_at <= now()
         AND assignment.expires_at > now()`,
      [tenantId, accountId],
    );
    return result.rows.map((row) => ({
      assignmentId: row.assignment_id,
      deviceId: row.device_id,
      organizationId: row.organization_id,
      siteId: row.site_id,
      accessPointIds: row.access_point_ids,
      directions: row.directions,
      deviceApproved: row.device_lifecycle === 'approved',
      deviceHealthy: row.health_state === 'healthy',
      shiftActive: row.shift_status === 'active',
      ...(row.shift_id === null ? {} : { shiftId: row.shift_id }),
      ...(row.shift_access_point_id === null
        ? {}
        : { shiftAccessPointId: row.shift_access_point_id }),
      ...(row.shift_direction === null ? {} : { shiftDirection: row.shift_direction }),
      ...(row.shift_expires_at === null
        ? {}
        : { shiftExpiresAt: row.shift_expires_at.toISOString() }),
    }));
  }
}
