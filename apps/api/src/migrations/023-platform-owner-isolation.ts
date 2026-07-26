export const platformOwnerIsolationMigration = {
  id: '023-platform-owner-isolation',
  sql: `
    DELETE FROM role_definitions role
    WHERE role.code='owner'
      AND NOT EXISTS (
        SELECT 1
        FROM account_role_assignments assignment
        WHERE assignment.tenant_id=role.tenant_id
          AND assignment.role_code=role.code
      );
  `,
} as const;
