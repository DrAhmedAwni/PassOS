export const identityInvitationsMigration = {
  id: '003-identity-invitations',
  sql: `
    CREATE TABLE IF NOT EXISTS accounts (
      id uuid PRIMARY KEY,
      tenant_id uuid NOT NULL REFERENCES tenants(id),
      oidc_subject text NOT NULL,
      lifecycle text NOT NULL,
      version integer NOT NULL DEFAULT 1 CHECK (version > 0),
      UNIQUE (tenant_id, oidc_subject),
      UNIQUE (id, tenant_id)
    );

    CREATE TABLE IF NOT EXISTS identities (
      id uuid PRIMARY KEY,
      tenant_id uuid NOT NULL REFERENCES tenants(id),
      kind text NOT NULL CHECK (kind IN ('person','service')),
      display_name text NOT NULL,
      contact jsonb NOT NULL,
      contact_classification text NOT NULL DEFAULT 'confidential',
      contact_lookup_digest text,
      account_required boolean NOT NULL DEFAULT false,
      lifecycle text NOT NULL,
      merge_root_id uuid,
      version integer NOT NULL DEFAULT 1 CHECK (version > 0),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      UNIQUE (id, tenant_id),
      FOREIGN KEY (merge_root_id, tenant_id) REFERENCES identities (id, tenant_id)
    );
    CREATE INDEX IF NOT EXISTS identities_tenant_lifecycle_name
      ON identities (tenant_id, lifecycle, lower(display_name), id);
    CREATE INDEX IF NOT EXISTS identities_tenant_contact_digest
      ON identities (tenant_id, contact_lookup_digest)
      WHERE contact_lookup_digest IS NOT NULL;

    CREATE TABLE IF NOT EXISTS identity_account_links (
      id uuid PRIMARY KEY,
      tenant_id uuid NOT NULL,
      identity_id uuid NOT NULL,
      account_id uuid NOT NULL,
      linked_at timestamptz NOT NULL,
      unlinked_at timestamptz,
      FOREIGN KEY (identity_id, tenant_id) REFERENCES identities (id, tenant_id),
      FOREIGN KEY (account_id, tenant_id) REFERENCES accounts (id, tenant_id),
      UNIQUE (tenant_id, identity_id, account_id, linked_at)
    );

    CREATE TABLE IF NOT EXISTS identity_merge_lineage (
      id uuid PRIMARY KEY,
      tenant_id uuid NOT NULL,
      source_identity_id uuid NOT NULL,
      target_identity_id uuid NOT NULL,
      reason text NOT NULL,
      actor_id text NOT NULL,
      correlation_id text NOT NULL,
      merged_at timestamptz NOT NULL,
      FOREIGN KEY (source_identity_id, tenant_id) REFERENCES identities (id, tenant_id),
      FOREIGN KEY (target_identity_id, tenant_id) REFERENCES identities (id, tenant_id),
      CHECK (source_identity_id <> target_identity_id)
    );

    CREATE TABLE IF NOT EXISTS relationship_types (
      code text PRIMARY KEY,
      name_en text NOT NULL,
      name_ar text NOT NULL,
      grants_host_eligibility boolean NOT NULL,
      lifecycle text NOT NULL
    );
    INSERT INTO relationship_types
      (code, name_en, name_ar, grants_host_eligibility, lifecycle)
    VALUES
      ('AUTHORIZED_HOST', 'Authorized host', 'مضيف مخول', true, 'active'),
      ('VISITOR', 'Visitor', 'زائر', false, 'active')
    ON CONFLICT (code) DO NOTHING;

    CREATE TABLE IF NOT EXISTS relationships (
      id uuid PRIMARY KEY,
      tenant_id uuid NOT NULL,
      organization_id uuid NOT NULL,
      identity_id uuid NOT NULL,
      type_code text NOT NULL REFERENCES relationship_types(code),
      unit_id uuid,
      site_ids uuid[] NOT NULL,
      verification text NOT NULL,
      valid_from timestamptz NOT NULL,
      valid_until timestamptz,
      lifecycle text NOT NULL,
      version integer NOT NULL DEFAULT 1 CHECK (version > 0),
      FOREIGN KEY (organization_id, tenant_id) REFERENCES organizations (id, tenant_id),
      FOREIGN KEY (identity_id, tenant_id) REFERENCES identities (id, tenant_id),
      FOREIGN KEY (unit_id, tenant_id) REFERENCES units (id, tenant_id),
      UNIQUE (id, tenant_id),
      CHECK (valid_until IS NULL OR valid_until > valid_from)
    );
    CREATE INDEX IF NOT EXISTS relationships_host_eligibility
      ON relationships
        (tenant_id, organization_id, identity_id, lifecycle, valid_from, valid_until);

    CREATE TABLE IF NOT EXISTS host_allowances (
      tenant_id uuid NOT NULL,
      host_identity_id uuid NOT NULL,
      allowance_key text NOT NULL DEFAULT 'visitor-invitation',
      allowance_limit integer NOT NULL CHECK (allowance_limit >= 0),
      consumed integer NOT NULL DEFAULT 0 CHECK (consumed >= 0),
      version integer NOT NULL DEFAULT 1 CHECK (version > 0),
      FOREIGN KEY (host_identity_id, tenant_id) REFERENCES identities (id, tenant_id),
      PRIMARY KEY (tenant_id, host_identity_id, allowance_key),
      CHECK (consumed <= allowance_limit)
    );

    CREATE TABLE IF NOT EXISTS invitations (
      id uuid PRIMARY KEY,
      tenant_id uuid NOT NULL,
      organization_id uuid NOT NULL,
      host_identity_id uuid NOT NULL,
      visitor_identity_id uuid NOT NULL,
      site_id uuid NOT NULL,
      access_point_id uuid,
      valid_from timestamptz NOT NULL,
      valid_until timestamptz NOT NULL,
      purpose text NOT NULL,
      details jsonb NOT NULL DEFAULT '{}'::jsonb,
      status text NOT NULL CHECK
        (status IN ('draft','pending-approval','authorized','rejected','cancelled','expired')),
      approval_route text,
      version integer NOT NULL DEFAULT 1 CHECK (version > 0),
      submitted_at timestamptz,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      FOREIGN KEY (organization_id, tenant_id) REFERENCES organizations (id, tenant_id),
      FOREIGN KEY (host_identity_id, tenant_id) REFERENCES identities (id, tenant_id),
      FOREIGN KEY (visitor_identity_id, tenant_id) REFERENCES identities (id, tenant_id),
      FOREIGN KEY (site_id, tenant_id) REFERENCES sites (id, tenant_id),
      FOREIGN KEY (access_point_id, tenant_id) REFERENCES access_points (id, tenant_id),
      UNIQUE (id, tenant_id),
      CHECK (valid_until > valid_from)
    );
    CREATE INDEX IF NOT EXISTS invitations_tenant_host_status_time
      ON invitations (tenant_id, host_identity_id, status, valid_from DESC, id);
    CREATE INDEX IF NOT EXISTS invitations_tenant_visitor_time
      ON invitations (tenant_id, visitor_identity_id, valid_from DESC, id);

    CREATE TABLE IF NOT EXISTS invitation_idempotency (
      tenant_id uuid NOT NULL,
      operation text NOT NULL,
      idempotency_key text NOT NULL,
      invitation_id uuid NOT NULL,
      request_hash text NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      FOREIGN KEY (invitation_id, tenant_id) REFERENCES invitations (id, tenant_id),
      PRIMARY KEY (tenant_id, operation, idempotency_key)
    );

    CREATE TABLE IF NOT EXISTS invitation_audit_evidence (
      id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      tenant_id uuid NOT NULL,
      invitation_id uuid NOT NULL,
      action text NOT NULL,
      actor_id text NOT NULL,
      effective_authority text NOT NULL,
      correlation_id text NOT NULL,
      before_status text,
      after_status text NOT NULL,
      occurred_at timestamptz NOT NULL,
      FOREIGN KEY (invitation_id, tenant_id) REFERENCES invitations (id, tenant_id)
    );
    CREATE INDEX IF NOT EXISTS invitation_audit_tenant_time
      ON invitation_audit_evidence (tenant_id, occurred_at DESC, id DESC);

    CREATE TABLE IF NOT EXISTS invitation_delivery_attempts (
      id uuid PRIMARY KEY,
      tenant_id uuid NOT NULL,
      invitation_id uuid NOT NULL,
      channel text NOT NULL,
      status text NOT NULL CHECK (status IN ('pending','sent','failed')),
      failure_code text,
      idempotency_key text NOT NULL,
      attempted_at timestamptz NOT NULL,
      FOREIGN KEY (invitation_id, tenant_id) REFERENCES invitations (id, tenant_id),
      UNIQUE (tenant_id, idempotency_key)
    );
  `,
} as const;
