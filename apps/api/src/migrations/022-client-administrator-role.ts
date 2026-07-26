export const clientAdministratorRoleMigration = {
  id: '022-client-administrator-role',
  sql: `
    INSERT INTO system_role_templates
      (code,name_en,name_ar,permissions,system_role,lifecycle)
    VALUES
      (
        'client-admin',
        'Client Administrator',
        'مدير العميل',
        ARRAY['*'],
        true,
        'active'
      )
    ON CONFLICT (code) DO UPDATE
    SET name_en=excluded.name_en,
        name_ar=excluded.name_ar,
        permissions=excluded.permissions,
        system_role=excluded.system_role,
        lifecycle=excluded.lifecycle;

    INSERT INTO role_definitions
      (tenant_id,code,name_en,name_ar,permissions,system_role,lifecycle)
    SELECT
      tenant.id,
      template.code,
      template.name_en,
      template.name_ar,
      template.permissions,
      template.system_role,
      template.lifecycle
    FROM tenants tenant
    JOIN system_role_templates template ON template.code='client-admin'
    ON CONFLICT (tenant_id,code) DO UPDATE
    SET name_en=excluded.name_en,
        name_ar=excluded.name_ar,
        permissions=excluded.permissions,
        system_role=excluded.system_role,
        lifecycle=excluded.lifecycle,
        version=role_definitions.version+1,
        updated_at=now();
  `,
} as const;
