export const platformBusinessIntelligenceMigration = {
  id: '025-platform-business-intelligence',
  sql: `
    CREATE TABLE IF NOT EXISTS billing_profiles (
      tenant_id uuid PRIMARY KEY REFERENCES tenants(id),
      currency char(3) NOT NULL DEFAULT 'EGP',
      billing_cycle text NOT NULL CHECK (billing_cycle IN ('monthly','annual')),
      base_price_minor bigint NOT NULL DEFAULT 0 CHECK (base_price_minor >= 0),
      pass_unit_price_minor bigint NOT NULL DEFAULT 0 CHECK (pass_unit_price_minor >= 0),
      scan_unit_price_minor bigint NOT NULL DEFAULT 0 CHECK (scan_unit_price_minor >= 0),
      tax_basis_points integer NOT NULL DEFAULT 0 CHECK (tax_basis_points BETWEEN 0 AND 10000),
      updated_by uuid NOT NULL,
      updated_at timestamptz NOT NULL DEFAULT now()
    );

    CREATE TABLE IF NOT EXISTS billing_invoices (
      id uuid PRIMARY KEY,
      tenant_id uuid NOT NULL REFERENCES tenants(id),
      period_start date NOT NULL,
      period_end date NOT NULL,
      currency char(3) NOT NULL,
      status text NOT NULL CHECK (status IN ('draft','issued','paid','overdue','void')),
      usage_snapshot jsonb NOT NULL,
      subtotal_minor bigint NOT NULL CHECK (subtotal_minor >= 0),
      tax_minor bigint NOT NULL CHECK (tax_minor >= 0),
      total_minor bigint NOT NULL CHECK (total_minor >= 0),
      provider_reference text,
      issued_at timestamptz,
      due_at timestamptz,
      paid_at timestamptz,
      created_by uuid NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      UNIQUE(tenant_id,period_start,period_end),
      CHECK(period_end > period_start)
    );
    CREATE INDEX IF NOT EXISTS billing_invoices_portfolio
      ON billing_invoices(status,currency,due_at,tenant_id);

    CREATE TABLE IF NOT EXISTS platform_analytics_schedules (
      id uuid PRIMARY KEY,
      name text NOT NULL,
      tenant_id uuid REFERENCES tenants(id),
      cadence text NOT NULL CHECK(cadence IN ('daily','weekly','monthly')),
      format text NOT NULL CHECK(format IN ('csv','json')),
      recipients text[] NOT NULL DEFAULT '{}',
      status text NOT NULL CHECK(status IN ('active','paused')),
      next_run_at timestamptz NOT NULL,
      created_by uuid NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      UNIQUE(name)
    );
    CREATE INDEX IF NOT EXISTS platform_analytics_schedules_due
      ON platform_analytics_schedules(status,next_run_at)
      WHERE status='active';

    CREATE TABLE IF NOT EXISTS platform_analytics_export_runs (
      id uuid PRIMARY KEY,
      schedule_id uuid REFERENCES platform_analytics_schedules(id),
      requested_by uuid NOT NULL,
      tenant_id uuid REFERENCES tenants(id),
      format text NOT NULL CHECK(format IN ('csv','json')),
      status text NOT NULL CHECK(status IN ('queued','completed','failed')),
      period_start timestamptz NOT NULL,
      period_end timestamptz NOT NULL,
      aggregate_payload jsonb,
      safe_error_code text,
      requested_at timestamptz NOT NULL DEFAULT now(),
      completed_at timestamptz
    );
    CREATE INDEX IF NOT EXISTS platform_analytics_export_runs_history
      ON platform_analytics_export_runs(requested_at DESC,id DESC);

    CREATE TABLE IF NOT EXISTS platform_metric_daily (
      tenant_id uuid NOT NULL REFERENCES tenants(id),
      metric_date date NOT NULL,
      qr_passes bigint NOT NULL DEFAULT 0,
      scan_attempts bigint NOT NULL DEFAULT 0,
      allow_scans bigint NOT NULL DEFAULT 0,
      deny_scans bigint NOT NULL DEFAULT 0,
      entries bigint NOT NULL DEFAULT 0,
      exits bigint NOT NULL DEFAULT 0,
      refreshed_at timestamptz NOT NULL,
      PRIMARY KEY(tenant_id,metric_date)
    );
    CREATE INDEX IF NOT EXISTS platform_metric_daily_date
      ON platform_metric_daily(metric_date,tenant_id);
  `,
} as const;
