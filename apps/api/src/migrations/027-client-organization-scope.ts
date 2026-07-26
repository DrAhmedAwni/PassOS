export const clientOrganizationScopeMigration = {
  id: '027-client-organization-scope',
  sql: `
    UPDATE account_role_assignments assignment
    SET organization_ids = tenant_organizations.ids,
        version = assignment.version + 1
    FROM (
      SELECT tenant_id, array_agg(id ORDER BY id) ids
      FROM organizations
      WHERE lifecycle = 'active'
      GROUP BY tenant_id
    ) tenant_organizations
    WHERE assignment.tenant_id = tenant_organizations.tenant_id
      AND assignment.role_code = 'client-admin'
      AND assignment.lifecycle = 'active'
      AND cardinality(assignment.organization_ids) = 0;
  `,
} as const;
