export const reconciliationMigration = {
  id: '009-reconciliation',
  sql: `
    CREATE TABLE IF NOT EXISTS reconciliation_detection_cursors (
      tenant_id uuid PRIMARY KEY REFERENCES tenants(id),
      source_position bigint NOT NULL DEFAULT 0 CHECK (source_position >= 0),
      lease_owner text,
      lease_expires_at timestamptz,
      updated_at timestamptz NOT NULL
    );

    CREATE TABLE IF NOT EXISTS reconciliation_cases (
      id uuid PRIMARY KEY,
      tenant_id uuid NOT NULL REFERENCES tenants(id),
      organization_id uuid NOT NULL,
      site_id uuid NOT NULL,
      discrepancy_type text NOT NULL CHECK (discrepancy_type IN
        ('missing-exit','exit-without-entry','late-offline-sync',
         'duplicate-acceptance','clock-integrity','capacity-divergence',
         'occupancy-divergence','confirmation-timeout','manual-review')),
      status text NOT NULL CHECK (status IN ('open','corrected','dismissed','escalated')),
      severity text NOT NULL CHECK (severity IN ('medium','high')),
      detected_at timestamptz NOT NULL,
      freshness_at timestamptz NOT NULL,
      version integer NOT NULL DEFAULT 1 CHECK (version > 0),
      UNIQUE (id, tenant_id)
    );
    CREATE INDEX IF NOT EXISTS reconciliation_cases_queue
      ON reconciliation_cases
        (tenant_id, organization_id, site_id, status, severity, detected_at, id);

    CREATE TABLE IF NOT EXISTS reconciliation_evidence_links (
      id uuid PRIMARY KEY,
      tenant_id uuid NOT NULL REFERENCES tenants(id),
      case_id uuid NOT NULL,
      evidence_type text NOT NULL,
      evidence_id text NOT NULL,
      occurred_at timestamptz,
      server_recorded_at timestamptz NOT NULL,
      FOREIGN KEY (case_id, tenant_id) REFERENCES reconciliation_cases(id, tenant_id),
      UNIQUE (id, tenant_id),
      UNIQUE (tenant_id, case_id, evidence_type, evidence_id)
    );
    CREATE INDEX IF NOT EXISTS reconciliation_evidence_source
      ON reconciliation_evidence_links (tenant_id, evidence_type, evidence_id);

    CREATE TABLE IF NOT EXISTS corrections (
      id uuid PRIMARY KEY,
      tenant_id uuid NOT NULL REFERENCES tenants(id),
      case_id uuid NOT NULL,
      action text NOT NULL CHECK
        (action IN ('append-entry','append-exit','accept-source','dismiss','escalate')),
      reason_code text NOT NULL,
      rationale text NOT NULL,
      actor_id uuid NOT NULL,
      occurred_at timestamptz NOT NULL,
      recorded_at timestamptz NOT NULL,
      source_case_version integer NOT NULL CHECK (source_case_version > 0),
      idempotency_key text NOT NULL CHECK (length(idempotency_key) BETWEEN 16 AND 128),
      FOREIGN KEY (case_id, tenant_id) REFERENCES reconciliation_cases(id, tenant_id),
      UNIQUE (id, tenant_id),
      UNIQUE (tenant_id, idempotency_key)
    );
    CREATE INDEX IF NOT EXISTS corrections_case_time
      ON corrections (tenant_id, case_id, recorded_at, id);
    DROP TRIGGER IF EXISTS corrections_immutable ON corrections;
    CREATE TRIGGER corrections_immutable
      BEFORE UPDATE OR DELETE ON corrections
      FOR EACH ROW EXECUTE FUNCTION reject_immutable_scan_record();
    DROP TRIGGER IF EXISTS reconciliation_evidence_immutable
      ON reconciliation_evidence_links;
    CREATE TRIGGER reconciliation_evidence_immutable
      BEFORE UPDATE OR DELETE ON reconciliation_evidence_links
      FOR EACH ROW EXECUTE FUNCTION reject_immutable_scan_record();
  `,
} as const;
