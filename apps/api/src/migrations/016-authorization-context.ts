export const authorizationContextMigration = {
  id: '016-authorization-context',
  sql: `
    CREATE TABLE IF NOT EXISTS role_definitions (
      code text PRIMARY KEY,
      name_en text NOT NULL,
      name_ar text NOT NULL,
      permissions text[] NOT NULL,
      system_role boolean NOT NULL DEFAULT false,
      lifecycle text NOT NULL,
      version integer NOT NULL DEFAULT 1 CHECK (version > 0)
    );

    INSERT INTO role_definitions
      (code, name_en, name_ar, permissions, system_role, lifecycle)
    VALUES
      ('owner', 'Owner', 'المالك', ARRAY['*'], true, 'active')
    ON CONFLICT (code) DO NOTHING;

    CREATE TABLE IF NOT EXISTS account_role_assignments (
      id uuid PRIMARY KEY,
      tenant_id uuid NOT NULL,
      account_id uuid NOT NULL,
      role_code text NOT NULL REFERENCES role_definitions(code),
      organization_ids uuid[] NOT NULL DEFAULT '{}',
      valid_from timestamptz NOT NULL,
      valid_until timestamptz,
      lifecycle text NOT NULL,
      assigned_by text NOT NULL,
      reason text NOT NULL,
      correlation_id text NOT NULL,
      version integer NOT NULL DEFAULT 1 CHECK (version > 0),
      FOREIGN KEY (account_id, tenant_id) REFERENCES accounts(id, tenant_id),
      UNIQUE (tenant_id, account_id, role_code, valid_from),
      CHECK (valid_until IS NULL OR valid_until > valid_from)
    );
    CREATE INDEX IF NOT EXISTS account_role_assignments_active
      ON account_role_assignments
        (tenant_id, account_id, lifecycle, valid_from, valid_until);
  `,
} as const;
