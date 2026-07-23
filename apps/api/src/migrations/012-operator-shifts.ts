export const operatorShiftsMigration = {
  id: '012-operator-shifts',
  sql: `
    CREATE TABLE IF NOT EXISTS scanner_operator_assignments (
      id uuid PRIMARY KEY,
      tenant_id uuid NOT NULL REFERENCES tenants(id),
      operator_id uuid NOT NULL,
      device_ids uuid[] NOT NULL,
      organization_id uuid NOT NULL,
      site_id uuid NOT NULL,
      access_point_ids uuid[] NOT NULL,
      directions text[] NOT NULL,
      effective_at timestamptz NOT NULL,
      expires_at timestamptz NOT NULL,
      status text NOT NULL CHECK (status IN ('active','revoked','expired')),
      UNIQUE (id, tenant_id),
      CHECK (expires_at > effective_at),
      CHECK (cardinality(device_ids) > 0),
      CHECK (cardinality(access_point_ids) > 0)
    );
    CREATE INDEX IF NOT EXISTS scanner_operator_assignments_scope
      ON scanner_operator_assignments
        (tenant_id, operator_id, organization_id, site_id, status, expires_at);

    CREATE TABLE IF NOT EXISTS operator_shifts (
      id uuid PRIMARY KEY,
      tenant_id uuid NOT NULL REFERENCES tenants(id),
      device_id uuid NOT NULL,
      operator_id uuid NOT NULL,
      assignment_id uuid NOT NULL,
      organization_id uuid NOT NULL,
      site_id uuid NOT NULL,
      access_point_id uuid NOT NULL,
      direction text NOT NULL CHECK (direction IN ('entry','exit')),
      network_state text NOT NULL CHECK (network_state IN ('online','offline')),
      bundle_id uuid,
      queue_depth_at_start integer NOT NULL CHECK (queue_depth_at_start >= 0),
      status text NOT NULL CHECK
        (status IN ('active','ended','handed-off','force-closed','expired')),
      started_at timestamptz NOT NULL,
      session_expires_at timestamptz NOT NULL,
      last_reauthenticated_at timestamptz NOT NULL,
      ended_at timestamptz,
      receiving_shift_id uuid,
      prior_shift_id uuid,
      unresolved_queue_references text[] NOT NULL DEFAULT '{}',
      unresolved_incident_references text[] NOT NULL DEFAULT '{}',
      summary jsonb,
      version integer NOT NULL DEFAULT 1 CHECK (version > 0),
      FOREIGN KEY (assignment_id, tenant_id)
        REFERENCES scanner_operator_assignments(id, tenant_id),
      UNIQUE (id, tenant_id)
    );
    CREATE UNIQUE INDEX IF NOT EXISTS operator_shifts_one_active_device
      ON operator_shifts (tenant_id, device_id) WHERE status = 'active';
    CREATE UNIQUE INDEX IF NOT EXISTS operator_shifts_one_active_operator
      ON operator_shifts (tenant_id, operator_id) WHERE status = 'active';
    CREATE INDEX IF NOT EXISTS operator_shifts_scope_time
      ON operator_shifts
        (tenant_id, organization_id, site_id, access_point_id, started_at DESC);
    CREATE INDEX IF NOT EXISTS operator_shifts_session_expiry
      ON operator_shifts (session_expires_at) WHERE status = 'active';
  `,
} as const;
