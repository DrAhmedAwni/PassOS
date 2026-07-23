export const scanDecisionsMigration = {
  id: '006-scan-decisions',
  sql: `
    CREATE TABLE IF NOT EXISTS scan_attempts (
      id uuid PRIMARY KEY,
      tenant_id uuid NOT NULL REFERENCES tenants(id),
      organization_id uuid NOT NULL,
      site_id uuid NOT NULL,
      access_point_id uuid NOT NULL,
      direction text NOT NULL CHECK (direction IN ('entry','exit')),
      device_id uuid NOT NULL,
      operator_id uuid NOT NULL,
      operator_shift_id uuid NOT NULL,
      client_attempt_id text NOT NULL CHECK
        (length(client_attempt_id) BETWEEN 16 AND 128),
      capture_result text NOT NULL CHECK
        (capture_result IN ('resolved','unknown','unreadable','blocked')),
      credential_id uuid,
      credential_lookup_digest text,
      network_mode text NOT NULL CHECK (network_mode IN ('online')),
      occurred_at timestamptz NOT NULL,
      recorded_at timestamptz NOT NULL DEFAULT now(),
      correlation_id text NOT NULL,
      FOREIGN KEY (organization_id, tenant_id)
        REFERENCES organizations (id, tenant_id),
      FOREIGN KEY (site_id, tenant_id) REFERENCES sites (id, tenant_id),
      FOREIGN KEY (access_point_id, tenant_id)
        REFERENCES access_points (id, tenant_id),
      FOREIGN KEY (credential_id, tenant_id)
        REFERENCES qr_credentials (id, tenant_id),
      UNIQUE (id, tenant_id),
      UNIQUE (tenant_id, client_attempt_id),
      CHECK (
        (credential_id IS NULL AND credential_lookup_digest IS NULL) OR
        (credential_id IS NOT NULL AND length(credential_lookup_digest) = 43)
      )
    );
    CREATE INDEX IF NOT EXISTS scan_attempts_scope_time
      ON scan_attempts
        (tenant_id, organization_id, site_id, access_point_id, occurred_at DESC, id);
    CREATE INDEX IF NOT EXISTS scan_attempts_credential_lookup
      ON scan_attempts (tenant_id, credential_id, occurred_at DESC)
      WHERE credential_id IS NOT NULL;
    CREATE INDEX IF NOT EXISTS scan_attempts_correlation
      ON scan_attempts (tenant_id, correlation_id);

    CREATE TABLE IF NOT EXISTS access_decisions (
      id uuid PRIMARY KEY,
      tenant_id uuid NOT NULL REFERENCES tenants(id),
      scan_attempt_id uuid NOT NULL,
      outcome text NOT NULL CHECK
        (outcome IN ('ALLOW','DENY','REVIEW','WARNING','ERROR')),
      reason_code text NOT NULL,
      operator_message_key text NOT NULL,
      policy_version_id text NOT NULL,
      configuration_version_id text NOT NULL,
      credential_id uuid,
      pass_id uuid,
      reservation_id uuid,
      confirmation_required boolean NOT NULL,
      expires_at timestamptz NOT NULL,
      occurred_at timestamptz NOT NULL,
      recorded_at timestamptz NOT NULL DEFAULT now(),
      correlation_id text NOT NULL,
      FOREIGN KEY (scan_attempt_id, tenant_id)
        REFERENCES scan_attempts (id, tenant_id),
      FOREIGN KEY (credential_id, tenant_id)
        REFERENCES qr_credentials (id, tenant_id),
      FOREIGN KEY (pass_id, tenant_id) REFERENCES passes (id, tenant_id),
      UNIQUE (id, tenant_id),
      UNIQUE (tenant_id, scan_attempt_id),
      CHECK (expires_at > recorded_at)
    );
    CREATE INDEX IF NOT EXISTS access_decisions_scope_time
      ON access_decisions (tenant_id, outcome, occurred_at DESC, id);
    CREATE INDEX IF NOT EXISTS access_decisions_reason_time
      ON access_decisions (tenant_id, reason_code, occurred_at DESC);
    CREATE INDEX IF NOT EXISTS access_decisions_correlation
      ON access_decisions (tenant_id, correlation_id);

    CREATE TABLE IF NOT EXISTS credential_usage_reservations (
      id uuid PRIMARY KEY,
      tenant_id uuid NOT NULL REFERENCES tenants(id),
      credential_id uuid NOT NULL,
      pass_id uuid NOT NULL,
      scan_attempt_id uuid NOT NULL,
      decision_id uuid NOT NULL,
      amount integer NOT NULL DEFAULT 1 CHECK (amount > 0),
      status text NOT NULL CHECK
        (status IN ('reserved','consumed','released','expired')),
      created_at timestamptz NOT NULL,
      expires_at timestamptz NOT NULL,
      updated_at timestamptz NOT NULL DEFAULT now(),
      version integer NOT NULL DEFAULT 1 CHECK (version > 0),
      FOREIGN KEY (credential_id, tenant_id)
        REFERENCES qr_credentials (id, tenant_id),
      FOREIGN KEY (pass_id, tenant_id) REFERENCES passes (id, tenant_id),
      FOREIGN KEY (scan_attempt_id, tenant_id)
        REFERENCES scan_attempts (id, tenant_id),
      FOREIGN KEY (decision_id, tenant_id)
        REFERENCES access_decisions (id, tenant_id),
      UNIQUE (id, tenant_id),
      UNIQUE (tenant_id, decision_id),
      CHECK (expires_at > created_at)
    );
    CREATE INDEX IF NOT EXISTS credential_usage_reservations_active
      ON credential_usage_reservations
        (tenant_id, credential_id, status, expires_at)
      WHERE status = 'reserved';
    CREATE INDEX IF NOT EXISTS credential_usage_reservations_pass
      ON credential_usage_reservations (tenant_id, pass_id, created_at DESC);

    ALTER TABLE access_decisions
      ADD CONSTRAINT access_decisions_reservation_fk
      FOREIGN KEY (reservation_id, tenant_id)
      REFERENCES credential_usage_reservations (id, tenant_id)
      DEFERRABLE INITIALLY DEFERRED;

    CREATE OR REPLACE FUNCTION reject_immutable_scan_record()
    RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN
      RAISE EXCEPTION 'SCAN_RECORD_IMMUTABLE';
    END;
    $$;

    DROP TRIGGER IF EXISTS scan_attempts_immutable ON scan_attempts;
    CREATE TRIGGER scan_attempts_immutable
      BEFORE UPDATE OR DELETE ON scan_attempts
      FOR EACH ROW EXECUTE FUNCTION reject_immutable_scan_record();

    DROP TRIGGER IF EXISTS access_decisions_immutable ON access_decisions;
    CREATE TRIGGER access_decisions_immutable
      BEFORE UPDATE OR DELETE ON access_decisions
      FOR EACH ROW EXECUTE FUNCTION reject_immutable_scan_record();
  `,
} as const;
