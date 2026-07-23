export const reportingMigration = {
  id: '014-reporting',
  sql: `
 CREATE TABLE IF NOT EXISTS metric_definitions (
  id text NOT NULL, version text NOT NULL, evidence_type text NOT NULL, formula text NOT NULL,
  exclusions jsonb NOT NULL, timezone_rule text NOT NULL, freshness_seconds integer NOT NULL,
  owner_reference text NOT NULL, status text NOT NULL CHECK(status IN ('active','retired')),
  PRIMARY KEY(id,version)
 );
 CREATE TABLE IF NOT EXISTS metric_aggregates (
  id uuid PRIMARY KEY, tenant_id uuid NOT NULL REFERENCES tenants(id), site_id uuid NOT NULL,
  metric_id text NOT NULL, definition_version text NOT NULL, period_start timestamptz NOT NULL,
  period_end timestamptz NOT NULL, timezone text NOT NULL, value numeric NOT NULL,
  source_count bigint NOT NULL, freshness_at timestamptz NOT NULL,
  confidence text NOT NULL CHECK(confidence IN ('confirmed','reconciled','partial')),
  FOREIGN KEY(metric_id,definition_version) REFERENCES metric_definitions(id,version),
  UNIQUE(tenant_id,site_id,metric_id,definition_version,period_start,period_end)
 );
 CREATE INDEX IF NOT EXISTS metric_aggregates_query ON metric_aggregates
  (tenant_id,site_id,metric_id,period_start,period_end,freshness_at);
 CREATE TABLE IF NOT EXISTS report_jobs (
  id uuid PRIMARY KEY,tenant_id uuid NOT NULL REFERENCES tenants(id),requested_by uuid NOT NULL,
  report_type text NOT NULL,filters jsonb NOT NULL,status text NOT NULL CHECK(status IN ('queued','running','completed','failed')),
  requested_at timestamptz NOT NULL,completed_at timestamptz,error_code text
 );
 CREATE INDEX IF NOT EXISTS report_jobs_queue ON report_jobs(status,requested_at);
 CREATE TABLE IF NOT EXISTS export_jobs (
  id uuid PRIMARY KEY REFERENCES report_jobs(id),tenant_id uuid NOT NULL REFERENCES tenants(id),
  format text NOT NULL CHECK(format='csv'),file_id uuid,expires_at timestamptz
 );
 CREATE INDEX IF NOT EXISTS export_jobs_expiry ON export_jobs(expires_at) WHERE file_id IS NOT NULL;
 CREATE OR REPLACE VIEW report_movement_evidence AS
  SELECT tenant_id,id,organization_id,site_id,access_point_id,direction,occurred_at,recorded_at,correlation_id
  FROM movements;
 CREATE OR REPLACE VIEW report_decision_evidence AS
  SELECT d.tenant_id,d.id,a.organization_id,a.site_id,a.access_point_id,d.outcome,
    d.occurred_at,d.recorded_at,d.correlation_id
  FROM access_decisions d JOIN scan_attempts a
    ON a.tenant_id=d.tenant_id AND a.id=d.scan_attempt_id;
 CREATE OR REPLACE VIEW report_correction_evidence AS
  SELECT tenant_id,id,case_id,action,occurred_at,recorded_at FROM corrections;
`,
} as const;
