export const tenancyLocationsConfigurationMigration = {
  id: '002-tenancy-locations-configuration',
  sql: `
    CREATE TABLE IF NOT EXISTS tenants (
      id uuid PRIMARY KEY,
      reference text NOT NULL UNIQUE,
      name text NOT NULL,
      lifecycle text NOT NULL,
      version integer NOT NULL DEFAULT 1 CHECK (version > 0),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    );

    CREATE TABLE IF NOT EXISTS organizations (
      id uuid PRIMARY KEY,
      tenant_id uuid NOT NULL REFERENCES tenants(id),
      reference text NOT NULL,
      name text NOT NULL,
      timezone text NOT NULL,
      languages text[] NOT NULL,
      lifecycle text NOT NULL,
      readiness text NOT NULL DEFAULT 'not-ready',
      version integer NOT NULL DEFAULT 1 CHECK (version > 0),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      UNIQUE (tenant_id, reference),
      UNIQUE (id, tenant_id)
    );
    CREATE INDEX IF NOT EXISTS organizations_tenant_lifecycle
      ON organizations (tenant_id, lifecycle, id);

    CREATE TABLE IF NOT EXISTS sites (
      id uuid PRIMARY KEY,
      tenant_id uuid NOT NULL REFERENCES tenants(id),
      organization_id uuid NOT NULL,
      reference text NOT NULL,
      name text NOT NULL,
      timezone text NOT NULL,
      lifecycle text NOT NULL,
      version integer NOT NULL DEFAULT 1 CHECK (version > 0),
      FOREIGN KEY (organization_id, tenant_id)
        REFERENCES organizations (id, tenant_id),
      UNIQUE (tenant_id, organization_id, reference),
      UNIQUE (id, tenant_id)
    );
    CREATE INDEX IF NOT EXISTS sites_tenant_organization
      ON sites (tenant_id, organization_id, lifecycle, id);

    CREATE TABLE IF NOT EXISTS zones (
      id uuid PRIMARY KEY,
      tenant_id uuid NOT NULL REFERENCES tenants(id),
      site_id uuid NOT NULL,
      reference text NOT NULL,
      name text NOT NULL,
      lifecycle text NOT NULL,
      version integer NOT NULL DEFAULT 1 CHECK (version > 0),
      FOREIGN KEY (site_id, tenant_id) REFERENCES sites (id, tenant_id),
      UNIQUE (tenant_id, site_id, reference),
      UNIQUE (id, tenant_id)
    );

    CREATE TABLE IF NOT EXISTS access_points (
      id uuid PRIMARY KEY,
      tenant_id uuid NOT NULL REFERENCES tenants(id),
      site_id uuid NOT NULL,
      zone_id uuid,
      reference text NOT NULL,
      name text NOT NULL,
      directions text[] NOT NULL,
      lifecycle text NOT NULL,
      version integer NOT NULL DEFAULT 1 CHECK (version > 0),
      FOREIGN KEY (site_id, tenant_id) REFERENCES sites (id, tenant_id),
      FOREIGN KEY (zone_id, tenant_id) REFERENCES zones (id, tenant_id),
      UNIQUE (tenant_id, site_id, reference),
      UNIQUE (id, tenant_id)
    );
    CREATE INDEX IF NOT EXISTS access_points_tenant_site
      ON access_points (tenant_id, site_id, lifecycle, id);

    CREATE TABLE IF NOT EXISTS units (
      id uuid PRIMARY KEY,
      tenant_id uuid NOT NULL REFERENCES tenants(id),
      organization_id uuid NOT NULL,
      site_id uuid NOT NULL,
      reference text NOT NULL,
      lifecycle text NOT NULL,
      version integer NOT NULL DEFAULT 1 CHECK (version > 0),
      FOREIGN KEY (organization_id, tenant_id)
        REFERENCES organizations (id, tenant_id),
      FOREIGN KEY (site_id, tenant_id) REFERENCES sites (id, tenant_id),
      UNIQUE (tenant_id, site_id, reference),
      UNIQUE (id, tenant_id)
    );

    CREATE TABLE IF NOT EXISTS households (
      id uuid PRIMARY KEY,
      tenant_id uuid NOT NULL REFERENCES tenants(id),
      organization_id uuid NOT NULL,
      unit_id uuid NOT NULL,
      reference text NOT NULL,
      lifecycle text NOT NULL,
      version integer NOT NULL DEFAULT 1 CHECK (version > 0),
      FOREIGN KEY (organization_id, tenant_id)
        REFERENCES organizations (id, tenant_id),
      FOREIGN KEY (unit_id, tenant_id) REFERENCES units (id, tenant_id),
      UNIQUE (tenant_id, unit_id, reference)
    );

    CREATE TABLE IF NOT EXISTS configuration_schemas (
      schema_id text NOT NULL,
      schema_version integer NOT NULL CHECK (schema_version > 0),
      domain text NOT NULL,
      json_schema jsonb NOT NULL,
      security_floors jsonb NOT NULL,
      max_payload_bytes integer NOT NULL CHECK (max_payload_bytes > 0),
      lifecycle text NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      PRIMARY KEY (schema_id, schema_version)
    );

    INSERT INTO configuration_schemas
      (schema_id, schema_version, domain, json_schema, security_floors,
       max_payload_bytes, lifecycle)
    VALUES
      ('pilot-access', 1, 'access',
       '{"type":"object","additionalProperties":true}'::jsonb,
       '{"mfaRequired":true,"auditEnabled":true}'::jsonb,
       65536, 'active')
    ON CONFLICT (schema_id, schema_version) DO NOTHING;

    CREATE TABLE IF NOT EXISTS configuration_versions (
      id uuid PRIMARY KEY,
      tenant_id uuid NOT NULL REFERENCES tenants(id),
      scope_kind text NOT NULL CHECK
        (scope_kind IN ('platform','tenant','organization','site','access-point')),
      scope_id uuid NOT NULL,
      schema_id text NOT NULL,
      schema_version integer NOT NULL,
      payload jsonb NOT NULL,
      payload_hash text NOT NULL,
      status text NOT NULL CHECK
        (status IN ('draft','validated','review','approved','published','archived')),
      version integer NOT NULL CHECK (version > 0),
      validation_blockers jsonb NOT NULL DEFAULT '[]'::jsonb,
      published_at timestamptz,
      rollback_of uuid REFERENCES configuration_versions(id),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      FOREIGN KEY (schema_id, schema_version)
        REFERENCES configuration_schemas (schema_id, schema_version),
      UNIQUE (tenant_id, id),
      UNIQUE (tenant_id, scope_kind, scope_id, schema_id, version)
    );
    CREATE INDEX IF NOT EXISTS configuration_versions_resolution
      ON configuration_versions
        (tenant_id, scope_kind, scope_id, schema_id, status, published_at DESC);
    CREATE UNIQUE INDEX IF NOT EXISTS configuration_one_published_version
      ON configuration_versions (tenant_id, scope_kind, scope_id, schema_id)
      WHERE status = 'published';

    CREATE TABLE IF NOT EXISTS configuration_approvals (
      id uuid PRIMARY KEY,
      tenant_id uuid NOT NULL,
      configuration_version_id uuid NOT NULL,
      actor_id text NOT NULL,
      authority text NOT NULL,
      approved_at timestamptz NOT NULL,
      correlation_id text NOT NULL,
      FOREIGN KEY (configuration_version_id, tenant_id)
        REFERENCES configuration_versions (id, tenant_id)
    );

    CREATE TABLE IF NOT EXISTS access_policies (
      id uuid PRIMARY KEY,
      tenant_id uuid NOT NULL REFERENCES tenants(id),
      scope_kind text NOT NULL,
      scope_id uuid NOT NULL,
      owner_id text NOT NULL,
      lifecycle text NOT NULL,
      active_version_id uuid,
      UNIQUE (tenant_id, scope_kind, scope_id, id),
      UNIQUE (id, tenant_id)
    );

    CREATE TABLE IF NOT EXISTS policy_versions (
      id uuid PRIMARY KEY,
      tenant_id uuid NOT NULL,
      policy_id uuid NOT NULL,
      rules jsonb NOT NULL,
      precedence integer NOT NULL,
      configuration_version_ids uuid[] NOT NULL,
      status text NOT NULL,
      version integer NOT NULL CHECK (version > 0),
      FOREIGN KEY (policy_id, tenant_id) REFERENCES access_policies (id, tenant_id),
      UNIQUE (tenant_id, policy_id, version)
    );

    CREATE TABLE IF NOT EXISTS reason_codes (
      code text NOT NULL,
      version integer NOT NULL CHECK (version > 0),
      outcome text NOT NULL CHECK
        (outcome IN ('ALLOW','DENY','REVIEW','WARNING','ERROR')),
      message_en text NOT NULL,
      message_ar text NOT NULL,
      recovery text,
      disclosure text NOT NULL,
      lifecycle text NOT NULL,
      PRIMARY KEY (code, version)
    );

    CREATE TABLE IF NOT EXISTS organization_readiness (
      organization_id uuid NOT NULL,
      tenant_id uuid NOT NULL,
      blockers jsonb NOT NULL,
      ready boolean NOT NULL,
      evidence jsonb NOT NULL DEFAULT '{}'::jsonb,
      checked_at timestamptz NOT NULL,
      checked_by text NOT NULL,
      correlation_id text NOT NULL,
      FOREIGN KEY (organization_id, tenant_id)
        REFERENCES organizations (id, tenant_id),
      PRIMARY KEY (organization_id, tenant_id)
    );
  `,
} as const;
