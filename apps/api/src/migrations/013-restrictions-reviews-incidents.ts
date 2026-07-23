export const restrictionsReviewsIncidentsMigration = {
  id: '013-restrictions-reviews-incidents',
  sql: `
    CREATE TABLE IF NOT EXISTS restrictions (
      id uuid PRIMARY KEY, tenant_id uuid NOT NULL REFERENCES tenants(id),
      organization_id uuid NOT NULL, site_id uuid, subject_digest char(43) NOT NULL,
      effect text NOT NULL CHECK (effect IN ('deny','review','warning')),
      reason_code text NOT NULL, operator_message_key text NOT NULL,
      sensitive_detail_encrypted bytea, allow_override boolean NOT NULL,
      override_approval_required boolean NOT NULL, effective_at timestamptz NOT NULL,
      expires_at timestamptz, status text NOT NULL CHECK (status IN ('active','revoked','expired')),
      UNIQUE (id, tenant_id)
    );
    CREATE INDEX IF NOT EXISTS restrictions_effective_scope
      ON restrictions (tenant_id, organization_id, site_id, subject_digest, status, effective_at, expires_at);

    CREATE TABLE IF NOT EXISTS review_cases (
      id uuid PRIMARY KEY, tenant_id uuid NOT NULL REFERENCES tenants(id),
      organization_id uuid NOT NULL, site_id uuid NOT NULL, decision_id uuid NOT NULL,
      restriction_ids uuid[] NOT NULL, status text NOT NULL CHECK
        (status IN ('waiting','approved','denied','escalated','expired')),
      created_at timestamptz NOT NULL, expires_at timestamptz NOT NULL,
      outcome_at timestamptz, supervisor_id uuid, outcome_reason text,
      UNIQUE (id, tenant_id)
    );
    CREATE INDEX IF NOT EXISTS review_cases_queue
      ON review_cases (tenant_id, site_id, status, expires_at, created_at);

    CREATE TABLE IF NOT EXISTS warning_acknowledgments (
      id uuid PRIMARY KEY, tenant_id uuid NOT NULL REFERENCES tenants(id),
      restriction_id uuid NOT NULL, decision_id uuid NOT NULL, operator_id uuid NOT NULL,
      acknowledged_at timestamptz NOT NULL, idempotency_key text NOT NULL,
      UNIQUE (id, tenant_id), UNIQUE (tenant_id, idempotency_key)
    );
    CREATE TABLE IF NOT EXISTS override_decisions (
      id uuid PRIMARY KEY, tenant_id uuid NOT NULL REFERENCES tenants(id),
      review_case_id uuid NOT NULL, restriction_id uuid NOT NULL, supervisor_id uuid NOT NULL,
      action text NOT NULL CHECK (action IN ('allow-once','deny')), reason text NOT NULL,
      approved_by uuid, effective_at timestamptz NOT NULL, expires_at timestamptz NOT NULL,
      recorded_at timestamptz NOT NULL, UNIQUE (id, tenant_id),
      CHECK (expires_at > effective_at), CHECK (expires_at <= effective_at + interval '5 minutes')
    );
    CREATE TABLE IF NOT EXISTS incidents (
      id uuid PRIMARY KEY, tenant_id uuid NOT NULL REFERENCES tenants(id),
      organization_id uuid NOT NULL, site_id uuid NOT NULL, access_point_id uuid NOT NULL,
      device_id uuid NOT NULL, shift_id uuid NOT NULL, operator_id uuid NOT NULL,
      category text NOT NULL, severity text NOT NULL CHECK (severity IN ('low','medium','high','critical')),
      summary text NOT NULL, evidence jsonb NOT NULL, status text NOT NULL CHECK
        (status IN ('open','escalated','closed')), created_at timestamptz NOT NULL,
      UNIQUE (id, tenant_id)
    );
    CREATE INDEX IF NOT EXISTS incidents_scope_queue
      ON incidents (tenant_id, organization_id, site_id, status, severity, created_at);
    DROP TRIGGER IF EXISTS warning_acknowledgments_immutable ON warning_acknowledgments;
    CREATE TRIGGER warning_acknowledgments_immutable BEFORE UPDATE OR DELETE ON warning_acknowledgments
      FOR EACH ROW EXECUTE FUNCTION reject_immutable_scan_record();
    DROP TRIGGER IF EXISTS override_decisions_immutable ON override_decisions;
    CREATE TRIGGER override_decisions_immutable BEFORE UPDATE OR DELETE ON override_decisions
      FOR EACH ROW EXECUTE FUNCTION reject_immutable_scan_record();
    DROP TRIGGER IF EXISTS incidents_immutable ON incidents;
    CREATE TRIGGER incidents_immutable BEFORE UPDATE OR DELETE ON incidents
      FOR EACH ROW EXECUTE FUNCTION reject_immutable_scan_record();
  `,
} as const;
