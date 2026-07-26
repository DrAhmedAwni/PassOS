import { Inject, Injectable } from '@nestjs/common';
import type { Pool, QueryResultRow } from 'pg';

import { POSTGRES_POOL } from '../../platform/authentication/authentication.constants.js';

export interface MobileHostAuthority {
  readonly tenantId: string;
  readonly actorId: string;
  readonly permissions: readonly string[];
  readonly organizationIds: readonly string[];
}

interface HostScopeRow extends QueryResultRow {
  identity_id: string;
  organization_id: string;
  organization_name: string;
  site_id: string;
  site_name: string;
  access_point_id: string | null;
  access_point_name: string | null;
}

@Injectable()
export class PostgresMobileHostService {
  constructor(@Inject(POSTGRES_POOL) private readonly pool: Pool) {}

  async context(authority: MobileHostAuthority) {
    if (
      !authority.permissions.includes('*') &&
      !authority.permissions.includes('invitations:manage')
    ) {
      throw new Error('INVITATION_AUTHORITY_REQUIRED');
    }
    const result = await this.pool.query<HostScopeRow>(
      `SELECT identity.id identity_id,
              organization.id organization_id,
              organization.name organization_name,
              site.id site_id,
              site.name site_name,
              access_point.id access_point_id,
              access_point.name access_point_name
       FROM identity_account_links link
       JOIN identities identity
         ON identity.tenant_id=link.tenant_id
        AND identity.id=link.identity_id
        AND identity.lifecycle='active'
       JOIN relationships relationship
         ON relationship.tenant_id=identity.tenant_id
        AND relationship.identity_id=identity.id
        AND relationship.type_code='AUTHORIZED_HOST'
        AND relationship.lifecycle='active'
        AND relationship.valid_from<=now()
        AND (relationship.valid_until IS NULL OR relationship.valid_until>now())
       JOIN organizations organization
         ON organization.tenant_id=relationship.tenant_id
        AND organization.id=relationship.organization_id
        AND organization.lifecycle='active'
       JOIN sites site
         ON site.tenant_id=relationship.tenant_id
        AND site.organization_id=relationship.organization_id
        AND site.id=ANY(relationship.site_ids)
        AND site.lifecycle='active'
       LEFT JOIN access_points access_point
         ON access_point.tenant_id=site.tenant_id
        AND access_point.site_id=site.id
        AND access_point.lifecycle='active'
       WHERE link.tenant_id=$1
         AND link.account_id=$2
         AND link.unlinked_at IS NULL
         AND ($3::boolean OR relationship.organization_id=ANY($4::uuid[]))
       ORDER BY organization.name,site.name,access_point.name`,
      [
        authority.tenantId,
        authority.actorId,
        authority.permissions.includes('*'),
        authority.organizationIds,
      ],
    );
    const first = result.rows[0];
    if (first === undefined) throw new Error('MOBILE_HOST_CONTEXT_NOT_AVAILABLE');
    return {
      identityId: first.identity_id,
      destinations: result.rows.map((row) => ({
        organizationId: row.organization_id,
        organizationName: row.organization_name,
        siteId: row.site_id,
        siteName: row.site_name,
        ...(row.access_point_id === null
          ? {}
          : {
              accessPointId: row.access_point_id,
              accessPointName: row.access_point_name ?? row.access_point_id,
            }),
      })),
    };
  }
}
