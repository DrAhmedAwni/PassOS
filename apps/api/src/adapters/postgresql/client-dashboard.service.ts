import { ForbiddenException, Inject, Injectable } from '@nestjs/common';
import type { Pool, QueryResultRow } from 'pg';

import { POSTGRES_POOL } from '../../platform/authentication/authentication.constants.js';

export interface ClientDashboardAuthority {
  tenantId: string;
  permissions: readonly string[];
  organizationIds: readonly string[];
}

interface PropertyRow extends QueryResultRow {
  organization_id: string;
  organization_name: string;
  organization_lifecycle: string;
  organization_readiness: string;
  site_id: string | null;
  site_name: string | null;
  site_lifecycle: string | null;
  access_point_id: string | null;
  access_point_name: string | null;
  access_point_lifecycle: string | null;
}

interface PropertySite {
  id: string;
  name: string;
  lifecycle: string;
  accessPoints: { id: string; name: string; lifecycle: string }[];
}

interface PropertyOrganization {
  id: string;
  name: string;
  lifecycle: string;
  readiness: string;
  sites: Map<string, PropertySite>;
}

@Injectable()
export class PostgresClientDashboardService {
  constructor(@Inject(POSTGRES_POOL) private readonly pool: Pool) {}

  async overview(authority: ClientDashboardAuthority) {
    requirePermission(authority);
    const scopedOrganizations = authority.organizationIds.includes('*')
      ? []
      : authority.organizationIds;
    const [tenant, properties, metrics] = await Promise.all([
      this.pool.query<{
        id: string;
        reference: string;
        name: string;
        lifecycle: string;
        subscription_status: string | null;
        support_tier: string | null;
      }>(
        `SELECT tenant.id,tenant.reference,tenant.name,tenant.lifecycle,
                subscription.status subscription_status,account.support_tier
         FROM tenants tenant
         LEFT JOIN subscriptions subscription
           ON subscription.tenant_id=tenant.id AND subscription.effective_to IS NULL
         LEFT JOIN customer_accounts account ON account.tenant_id=tenant.id
         WHERE tenant.id=$1`,
        [authority.tenantId],
      ),
      this.pool.query<PropertyRow>(
        `SELECT organization.id organization_id,organization.name organization_name,
                organization.lifecycle organization_lifecycle,
                organization.readiness organization_readiness,
                site.id site_id,site.name site_name,site.lifecycle site_lifecycle,
                point.id access_point_id,point.name access_point_name,
                point.lifecycle access_point_lifecycle
         FROM organizations organization
         LEFT JOIN sites site
           ON site.tenant_id=organization.tenant_id
          AND site.organization_id=organization.id
         LEFT JOIN access_points point
           ON point.tenant_id=site.tenant_id AND point.site_id=site.id
         WHERE organization.tenant_id=$1
           AND (cardinality($2::uuid[])=0 OR organization.id=ANY($2::uuid[]))
         ORDER BY organization.name,site.name,point.name`,
        [authority.tenantId, scopedOrganizations],
      ),
      this.pool.query<{
        accounts: string;
        users: string;
        staff: string;
        approved_devices: string;
        passes: string;
        active_passes: string;
        scans_30d: string;
        allow_scans_30d: string;
        deny_scans_30d: string;
        entries_30d: string;
        exits_30d: string;
        pending_support: string;
        active_support: string;
      }>(
        `SELECT
          (SELECT count(*) FROM accounts WHERE tenant_id=$1 AND lifecycle='active')::text accounts,
          (SELECT count(DISTINCT account_id) FROM account_role_assignments
           WHERE tenant_id=$1 AND role_code='resident' AND lifecycle='active')::text users,
          (SELECT count(DISTINCT account_id) FROM account_role_assignments
           WHERE tenant_id=$1 AND role_code='staff' AND lifecycle='active')::text staff,
          (SELECT count(*) FROM scanner_devices
           WHERE tenant_id=$1 AND lifecycle='approved')::text approved_devices,
          (SELECT count(*) FROM passes WHERE tenant_id=$1)::text passes,
          (SELECT count(*) FROM passes
           WHERE tenant_id=$1 AND status IN ('pending','not-yet-valid','active'))::text active_passes,
          (SELECT count(*) FROM scan_attempts
           WHERE tenant_id=$1 AND occurred_at>=now()-interval '30 days')::text scans_30d,
          (SELECT count(*) FROM access_decisions
           WHERE tenant_id=$1 AND outcome='ALLOW'
             AND occurred_at>=now()-interval '30 days')::text allow_scans_30d,
          (SELECT count(*) FROM access_decisions
           WHERE tenant_id=$1 AND outcome='DENY'
             AND occurred_at>=now()-interval '30 days')::text deny_scans_30d,
          (SELECT count(*) FROM movements
           WHERE tenant_id=$1 AND direction='ENTRY'
             AND occurred_at>=now()-interval '30 days')::text entries_30d,
          (SELECT count(*) FROM movements
           WHERE tenant_id=$1 AND direction='EXIT'
             AND occurred_at>=now()-interval '30 days')::text exits_30d,
          (SELECT count(*) FROM support_sessions
           WHERE tenant_id=$1 AND status='requested')::text pending_support,
          (SELECT count(*) FROM support_sessions
           WHERE tenant_id=$1 AND status='active' AND expires_at>now())::text active_support`,
        [authority.tenantId],
      ),
    ]);
    const tenantRow = tenant.rows[0];
    const metric = metrics.rows[0];
    if (tenantRow === undefined || metric === undefined) throw new Error('CLIENT_NOT_FOUND');
    return {
      tenant: {
        id: tenantRow.id,
        reference: tenantRow.reference,
        name: tenantRow.name,
        lifecycle: tenantRow.lifecycle,
        subscriptionStatus: tenantRow.subscription_status ?? 'unconfigured',
        supportTier: tenantRow.support_tier ?? 'standard',
      },
      properties: propertyTree(properties.rows),
      metrics: {
        accounts: Number(metric.accounts),
        users: Number(metric.users),
        staff: Number(metric.staff),
        approvedDevices: Number(metric.approved_devices),
        passes: Number(metric.passes),
        activePasses: Number(metric.active_passes),
        scans30d: Number(metric.scans_30d),
        allowScans30d: Number(metric.allow_scans_30d),
        denyScans30d: Number(metric.deny_scans_30d),
        entries30d: Number(metric.entries_30d),
        exits30d: Number(metric.exits_30d),
        pendingSupport: Number(metric.pending_support),
        activeSupport: Number(metric.active_support),
      },
      privacy: { aggregateOnly: true, personalDataIncluded: false },
      generatedAt: new Date().toISOString(),
    };
  }
}

function propertyTree(rows: readonly PropertyRow[]) {
  const organizations = new Map<string, PropertyOrganization>();
  for (const row of rows) {
    const organization = organizations.get(row.organization_id) ?? {
      id: row.organization_id,
      name: row.organization_name,
      lifecycle: row.organization_lifecycle,
      readiness: row.organization_readiness,
      sites: new Map<string, PropertySite>(),
    };
    organizations.set(row.organization_id, organization);
    if (row.site_id === null || row.site_name === null || row.site_lifecycle === null) continue;
    const site = organization.sites.get(row.site_id) ?? {
      id: row.site_id,
      name: row.site_name,
      lifecycle: row.site_lifecycle,
      accessPoints: [] as PropertySite['accessPoints'],
    };
    organization.sites.set(row.site_id, site);
    if (
      row.access_point_id !== null &&
      row.access_point_name !== null &&
      row.access_point_lifecycle !== null
    ) {
      site.accessPoints.push({
        id: row.access_point_id,
        name: row.access_point_name,
        lifecycle: row.access_point_lifecycle,
      });
    }
  }
  return [...organizations.values()].map((organization) => ({
    ...organization,
    sites: [...organization.sites.values()],
  }));
}

function requirePermission(authority: ClientDashboardAuthority): void {
  if (!authority.permissions.includes('*') && !authority.permissions.includes('reports:view')) {
    throw new ForbiddenException('CLIENT_DASHBOARD_AUTHORITY_REQUIRED');
  }
}
