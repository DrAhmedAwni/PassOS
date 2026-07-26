export const tenantRolesMigration = {
  id: '017-tenant-roles',
  sql: `
    ALTER TABLE account_role_assignments
      DROP CONSTRAINT IF EXISTS account_role_assignments_role_code_fkey;

    ALTER TABLE role_definitions RENAME TO system_role_templates;

    CREATE TABLE role_definitions (
      tenant_id uuid NOT NULL REFERENCES tenants(id),
      code text NOT NULL,
      name_en text NOT NULL,
      name_ar text NOT NULL,
      permissions text[] NOT NULL,
      system_role boolean NOT NULL DEFAULT false,
      lifecycle text NOT NULL CHECK (lifecycle IN ('active','inactive','revoked')),
      version integer NOT NULL DEFAULT 1 CHECK (version > 0),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      PRIMARY KEY (tenant_id, code)
    );

    INSERT INTO role_definitions
      (tenant_id,code,name_en,name_ar,permissions,system_role,lifecycle)
    SELECT
      tenant.id,template.code,template.name_en,template.name_ar,
      template.permissions,template.system_role,template.lifecycle
    FROM tenants tenant
    CROSS JOIN system_role_templates template
    ON CONFLICT (tenant_id,code) DO NOTHING;

    ALTER TABLE account_role_assignments
      ADD CONSTRAINT account_role_assignments_tenant_role_fk
      FOREIGN KEY (tenant_id,role_code)
      REFERENCES role_definitions(tenant_id,code);

    CREATE INDEX role_definitions_tenant_lifecycle
      ON role_definitions(tenant_id,lifecycle,code);
  `,
} as const;
