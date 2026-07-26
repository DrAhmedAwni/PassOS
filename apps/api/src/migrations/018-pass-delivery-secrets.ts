export const passDeliverySecretsMigration = {
  id: '018-pass-delivery-secrets',
  sql: `
    ALTER TABLE public_pass_links
      ADD COLUMN global_lookup_digest char(43);
    CREATE UNIQUE INDEX public_pass_links_global_lookup
      ON public_pass_links(global_lookup_digest)
      WHERE global_lookup_digest IS NOT NULL;

    CREATE TABLE delivery_secrets (
      id uuid PRIMARY KEY,
      tenant_id uuid NOT NULL REFERENCES tenants(id),
      ciphertext text NOT NULL,
      initialization_vector char(16) NOT NULL,
      authentication_tag char(22) NOT NULL,
      key_profile_id text NOT NULL,
      purpose text NOT NULL,
      expires_at timestamptz NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      consumed_at timestamptz,
      UNIQUE (id,tenant_id)
    );
    CREATE INDEX delivery_secrets_expiry
      ON delivery_secrets(expires_at)
      WHERE consumed_at IS NULL;

    CREATE TABLE pass_issue_operations (
      tenant_id uuid NOT NULL REFERENCES tenants(id),
      idempotency_key text NOT NULL,
      pass_id uuid NOT NULL,
      delivery_secret_id uuid NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      PRIMARY KEY (tenant_id,idempotency_key),
      FOREIGN KEY (pass_id,tenant_id) REFERENCES passes(id,tenant_id),
      FOREIGN KEY (delivery_secret_id,tenant_id)
        REFERENCES delivery_secrets(id,tenant_id)
    );

    CREATE TABLE public_pass_rate_limits (
      client_token_digest char(43) NOT NULL,
      window_started_at timestamptz NOT NULL,
      request_count integer NOT NULL CHECK (request_count > 0),
      expires_at timestamptz NOT NULL,
      PRIMARY KEY (client_token_digest,window_started_at)
    );
    CREATE INDEX public_pass_rate_limits_expiry
      ON public_pass_rate_limits(expires_at);
  `,
} as const;
