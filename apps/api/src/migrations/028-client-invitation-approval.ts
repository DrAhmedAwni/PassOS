export const clientInvitationApprovalMigration = {
  id: '028-client-invitation-approval',
  sql: `
    UPDATE system_role_templates
    SET permissions = (
      SELECT array_agg(permission ORDER BY permission)
      FROM (
        SELECT DISTINCT unnest(
          permissions || ARRAY['invitations:approve']::text[]
        ) permission
      ) permissions
    )
    WHERE code = 'client-admin';

    UPDATE role_definitions
    SET permissions = (
          SELECT array_agg(permission ORDER BY permission)
          FROM (
            SELECT DISTINCT unnest(
              role_definitions.permissions ||
              ARRAY['invitations:approve']::text[]
            ) permission
          ) permissions
        ),
        version = version + 1
    WHERE code = 'client-admin'
      AND lifecycle = 'active'
      AND NOT ('invitations:approve' = ANY(permissions));
  `,
} as const;
