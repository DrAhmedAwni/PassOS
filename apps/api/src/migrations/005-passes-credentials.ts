export const passesCredentialsMigration = {
  id: '005-passes-credentials',
  sql: `
    CREATE TABLE IF NOT EXISTS passes (
      id uuid PRIMARY KEY,
      tenant_id uuid NOT NULL,
      organization_id uuid NOT NULL,
      invitation_id uuid NOT NULL,
      visitor_identity_id uuid NOT NULL,
      site_id uuid NOT NULL,
      access_point_id uuid,
      template_version text NOT NULL,
      valid_from timestamptz NOT NULL,
      valid_until timestamptz NOT NULL,
      directions text[] NOT NULL,
      status text NOT NULL CHECK
        (status IN ('pending','not-yet-valid','active','suspended','expired',
                    'revoked','fully-used','cancelled','archived')),
      usage_limit integer NOT NULL CHECK (usage_limit > 0),
      usage_count integer NOT NULL DEFAULT 0 CHECK (usage_count >= 0),
      active_credential_id uuid,
      version integer NOT NULL DEFAULT 1 CHECK (version > 0),
      created_at timestamptz NOT NULL,
      updated_at timestamptz NOT NULL DEFAULT now(),
      FOREIGN KEY (invitation_id, tenant_id) REFERENCES invitations (id, tenant_id),
      FOREIGN KEY (organization_id, tenant_id) REFERENCES organizations (id, tenant_id),
      FOREIGN KEY (visitor_identity_id, tenant_id) REFERENCES identities (id, tenant_id),
      FOREIGN KEY (site_id, tenant_id) REFERENCES sites (id, tenant_id),
      FOREIGN KEY (access_point_id, tenant_id) REFERENCES access_points (id, tenant_id),
      UNIQUE (id, tenant_id),
      UNIQUE (tenant_id, invitation_id),
      CHECK (valid_until > valid_from),
      CHECK (usage_count <= usage_limit)
    );
    CREATE INDEX IF NOT EXISTS passes_tenant_scope_status_time
      ON passes (tenant_id, organization_id, site_id, status, valid_from, valid_until, id);
    CREATE INDEX IF NOT EXISTS passes_tenant_visitor_time
      ON passes (tenant_id, visitor_identity_id, valid_from DESC, id);

    CREATE TABLE IF NOT EXISTS qr_credentials (
      id uuid PRIMARY KEY,
      tenant_id uuid NOT NULL,
      pass_id uuid NOT NULL,
      credential_version integer NOT NULL CHECK (credential_version > 0),
      lookup_digest text NOT NULL CHECK (length(lookup_digest) = 43),
      key_profile_id text NOT NULL,
      valid_from timestamptz NOT NULL,
      valid_until timestamptz NOT NULL,
      status text NOT NULL CHECK
        (status IN ('issued','active','rotated','replaced','revoked','expired','fully-used')),
      usage_limit integer NOT NULL CHECK (usage_limit > 0),
      usage_count integer NOT NULL DEFAULT 0 CHECK (usage_count >= 0),
      issued_at timestamptz NOT NULL,
      revoked_at timestamptz,
      replaces_credential_id uuid,
      replaced_by_credential_id uuid,
      FOREIGN KEY (pass_id, tenant_id) REFERENCES passes (id, tenant_id),
      FOREIGN KEY (replaces_credential_id, tenant_id) REFERENCES qr_credentials (id, tenant_id),
      FOREIGN KEY (replaced_by_credential_id, tenant_id) REFERENCES qr_credentials (id, tenant_id),
      UNIQUE (id, tenant_id),
      UNIQUE (tenant_id, key_profile_id, lookup_digest),
      UNIQUE (tenant_id, pass_id, credential_version),
      CHECK (valid_until > valid_from),
      CHECK (usage_count <= usage_limit)
    );
    CREATE INDEX IF NOT EXISTS qr_credentials_pass_lifecycle
      ON qr_credentials (tenant_id, pass_id, status, credential_version DESC);
    CREATE UNIQUE INDEX IF NOT EXISTS qr_credentials_one_active_per_pass
      ON qr_credentials (tenant_id, pass_id)
      WHERE status = 'active';

    ALTER TABLE passes
      ADD CONSTRAINT passes_active_credential_fk
      FOREIGN KEY (active_credential_id, tenant_id)
      REFERENCES qr_credentials (id, tenant_id)
      DEFERRABLE INITIALLY DEFERRED;

    CREATE TABLE IF NOT EXISTS public_pass_links (
      id uuid PRIMARY KEY,
      tenant_id uuid NOT NULL,
      pass_id uuid NOT NULL,
      lookup_digest text NOT NULL CHECK (length(lookup_digest) = 43),
      key_profile_id text NOT NULL,
      status text NOT NULL CHECK (status IN ('active','revoked','expired')),
      expires_at timestamptz NOT NULL,
      created_at timestamptz NOT NULL,
      revoked_at timestamptz,
      FOREIGN KEY (pass_id, tenant_id) REFERENCES passes (id, tenant_id),
      UNIQUE (id, tenant_id),
      UNIQUE (tenant_id, key_profile_id, lookup_digest)
    );
    CREATE INDEX IF NOT EXISTS public_pass_links_lookup
      ON public_pass_links (key_profile_id, lookup_digest, status, expires_at);
    CREATE INDEX IF NOT EXISTS public_pass_links_pass
      ON public_pass_links (tenant_id, pass_id, status);

    CREATE TABLE IF NOT EXISTS pass_acknowledgments (
      id uuid PRIMARY KEY,
      tenant_id uuid NOT NULL,
      pass_id uuid NOT NULL,
      acknowledgment_version text NOT NULL,
      locale text NOT NULL CHECK (locale IN ('ar','en')),
      acknowledged_at timestamptz NOT NULL,
      FOREIGN KEY (pass_id, tenant_id) REFERENCES passes (id, tenant_id),
      UNIQUE (tenant_id, pass_id, acknowledgment_version)
    );

    CREATE TABLE IF NOT EXISTS pass_audit_evidence (
      id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      tenant_id uuid NOT NULL,
      pass_id uuid NOT NULL,
      action text NOT NULL,
      actor_id text NOT NULL,
      effective_authority text NOT NULL,
      reason text,
      correlation_id text NOT NULL,
      before_status text,
      after_status text NOT NULL,
      occurred_at timestamptz NOT NULL,
      FOREIGN KEY (pass_id, tenant_id) REFERENCES passes (id, tenant_id)
    );

    CREATE TABLE IF NOT EXISTS notification_intents (
      id uuid PRIMARY KEY,
      tenant_id uuid NOT NULL REFERENCES tenants(id),
      template_id text NOT NULL,
      template_version text NOT NULL,
      locale text NOT NULL CHECK (locale IN ('ar','en')),
      recipient_reference text NOT NULL,
      recipient_classification text NOT NULL,
      channel text NOT NULL CHECK (channel IN ('email','sms')),
      business_resource_type text NOT NULL,
      business_resource_id uuid NOT NULL,
      delivery_secret_reference text NOT NULL,
      status text NOT NULL CHECK
        (status IN ('pending','processing','delivered','failed','dead-letter')),
      attempts integer NOT NULL DEFAULT 0 CHECK (attempts >= 0),
      max_attempts integer NOT NULL CHECK (max_attempts > 0),
      idempotency_key text NOT NULL,
      correlation_id text NOT NULL,
      next_attempt_at timestamptz NOT NULL,
      created_at timestamptz NOT NULL,
      last_safe_error text,
      UNIQUE (id, tenant_id),
      UNIQUE (tenant_id, idempotency_key)
    );
    CREATE INDEX IF NOT EXISTS notification_intents_delivery_queue
      ON notification_intents (status, next_attempt_at, created_at);

    CREATE TABLE IF NOT EXISTS notification_attempts (
      id uuid PRIMARY KEY,
      tenant_id uuid NOT NULL,
      intent_id uuid NOT NULL,
      attempt_number integer NOT NULL CHECK (attempt_number > 0),
      status text NOT NULL CHECK (status IN ('delivered','failed')),
      safe_provider_reference text,
      safe_error_code text,
      attempted_at timestamptz NOT NULL,
      FOREIGN KEY (intent_id, tenant_id) REFERENCES notification_intents (id, tenant_id),
      UNIQUE (tenant_id, intent_id, attempt_number)
    );
  `,
} as const;
