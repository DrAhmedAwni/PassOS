export const confirmationsMovementsMigration = {
  id: '007-confirmations-movements',
  sql: `
    ALTER TABLE credential_usage_reservations
      DROP CONSTRAINT IF EXISTS credential_usage_reservations_status_check;
    ALTER TABLE credential_usage_reservations
      ADD CONSTRAINT credential_usage_reservations_status_check
      CHECK (status IN ('reserved','confirmed','released','expired'));

    CREATE TABLE IF NOT EXISTS confirmation_opportunities (
      id uuid PRIMARY KEY,
      tenant_id uuid NOT NULL REFERENCES tenants(id),
      decision_id uuid NOT NULL,
      reservation_id uuid NOT NULL,
      pass_id uuid NOT NULL,
      identity_id uuid NOT NULL,
      organization_id uuid NOT NULL,
      site_id uuid NOT NULL,
      access_point_id uuid NOT NULL,
      direction text NOT NULL CHECK (direction IN ('entry','exit')),
      permitted_actions text[] NOT NULL,
      status text NOT NULL CHECK (status IN ('pending','completed','expired','blocked')),
      expires_at timestamptz NOT NULL,
      created_at timestamptz NOT NULL,
      completed_at timestamptz,
      version integer NOT NULL DEFAULT 1 CHECK (version > 0),
      FOREIGN KEY (decision_id, tenant_id) REFERENCES access_decisions(id, tenant_id),
      FOREIGN KEY (reservation_id, tenant_id)
        REFERENCES credential_usage_reservations(id, tenant_id),
      FOREIGN KEY (pass_id, tenant_id) REFERENCES passes(id, tenant_id),
      FOREIGN KEY (identity_id, tenant_id) REFERENCES identities(id, tenant_id),
      FOREIGN KEY (organization_id, tenant_id) REFERENCES organizations(id, tenant_id),
      FOREIGN KEY (site_id, tenant_id) REFERENCES sites(id, tenant_id),
      FOREIGN KEY (access_point_id, tenant_id) REFERENCES access_points(id, tenant_id),
      UNIQUE (id, tenant_id),
      UNIQUE (tenant_id, decision_id),
      UNIQUE (tenant_id, reservation_id),
      CHECK (expires_at > created_at),
      CHECK (cardinality(permitted_actions) BETWEEN 1 AND 3)
    );
    CREATE INDEX IF NOT EXISTS confirmation_opportunities_expiry
      ON confirmation_opportunities (status, expires_at)
      WHERE status = 'pending';
    CREATE INDEX IF NOT EXISTS confirmation_opportunities_scope
      ON confirmation_opportunities
        (tenant_id, organization_id, site_id, access_point_id, status, expires_at);

    CREATE TABLE IF NOT EXISTS confirmations (
      id uuid PRIMARY KEY,
      tenant_id uuid NOT NULL REFERENCES tenants(id),
      opportunity_id uuid NOT NULL,
      decision_id uuid NOT NULL,
      device_id uuid NOT NULL,
      operator_id uuid NOT NULL,
      operator_shift_id uuid NOT NULL,
      action text NOT NULL CHECK
        (action IN ('ENTRY','EXIT','DID_NOT_ENTER','CANCEL')),
      client_confirmation_id text NOT NULL CHECK
        (length(client_confirmation_id) BETWEEN 16 AND 128),
      result text NOT NULL CHECK
        (result IN ('MOVEMENT_RECORDED','RELEASED','BLOCKED')),
      reason_code text NOT NULL,
      occurred_at timestamptz NOT NULL,
      recorded_at timestamptz NOT NULL DEFAULT now(),
      correlation_id text NOT NULL,
      FOREIGN KEY (opportunity_id, tenant_id)
        REFERENCES confirmation_opportunities(id, tenant_id),
      FOREIGN KEY (decision_id, tenant_id) REFERENCES access_decisions(id, tenant_id),
      UNIQUE (id, tenant_id),
      UNIQUE (tenant_id, client_confirmation_id),
      UNIQUE (tenant_id, opportunity_id)
    );
    CREATE INDEX IF NOT EXISTS confirmations_scope_time
      ON confirmations (tenant_id, occurred_at DESC, id);
    CREATE INDEX IF NOT EXISTS confirmations_correlation
      ON confirmations (tenant_id, correlation_id);

    CREATE TABLE IF NOT EXISTS movements (
      id uuid PRIMARY KEY,
      tenant_id uuid NOT NULL REFERENCES tenants(id),
      organization_id uuid NOT NULL,
      site_id uuid NOT NULL,
      access_point_id uuid NOT NULL,
      identity_id uuid NOT NULL,
      pass_id uuid NOT NULL,
      confirmation_id uuid NOT NULL,
      decision_id uuid NOT NULL,
      direction text NOT NULL CHECK (direction IN ('ENTRY','EXIT')),
      occurred_at timestamptz NOT NULL,
      recorded_at timestamptz NOT NULL DEFAULT now(),
      device_id uuid NOT NULL,
      operator_shift_id uuid NOT NULL,
      network_mode text NOT NULL CHECK (network_mode IN ('online','offline')),
      source_position bigint GENERATED ALWAYS AS IDENTITY,
      correlation_id text NOT NULL,
      FOREIGN KEY (organization_id, tenant_id) REFERENCES organizations(id, tenant_id),
      FOREIGN KEY (site_id, tenant_id) REFERENCES sites(id, tenant_id),
      FOREIGN KEY (access_point_id, tenant_id) REFERENCES access_points(id, tenant_id),
      FOREIGN KEY (identity_id, tenant_id) REFERENCES identities(id, tenant_id),
      FOREIGN KEY (pass_id, tenant_id) REFERENCES passes(id, tenant_id),
      FOREIGN KEY (confirmation_id, tenant_id) REFERENCES confirmations(id, tenant_id),
      FOREIGN KEY (decision_id, tenant_id) REFERENCES access_decisions(id, tenant_id),
      UNIQUE (id, tenant_id),
      UNIQUE (tenant_id, confirmation_id),
      UNIQUE (tenant_id, source_position)
    );
    CREATE INDEX IF NOT EXISTS movements_scope_time
      ON movements
        (tenant_id, organization_id, site_id, access_point_id, occurred_at DESC, id);
    CREATE INDEX IF NOT EXISTS movements_identity_time
      ON movements (tenant_id, identity_id, occurred_at DESC, id);
    CREATE INDEX IF NOT EXISTS movements_pass_time
      ON movements (tenant_id, pass_id, occurred_at DESC, id);
    CREATE INDEX IF NOT EXISTS movements_correlation
      ON movements (tenant_id, correlation_id);

    CREATE TABLE IF NOT EXISTS open_entries (
      id uuid PRIMARY KEY,
      tenant_id uuid NOT NULL REFERENCES tenants(id),
      organization_id uuid NOT NULL,
      site_id uuid NOT NULL,
      access_point_id uuid NOT NULL,
      identity_id uuid NOT NULL,
      pass_id uuid NOT NULL,
      entry_movement_id uuid NOT NULL,
      opened_at timestamptz NOT NULL,
      FOREIGN KEY (entry_movement_id, tenant_id) REFERENCES movements(id, tenant_id),
      UNIQUE (id, tenant_id),
      UNIQUE (tenant_id, pass_id)
    );
    CREATE INDEX IF NOT EXISTS open_entries_scope
      ON open_entries (tenant_id, organization_id, site_id, opened_at, id);

    CREATE TABLE IF NOT EXISTS occupancy_projections (
      id uuid PRIMARY KEY,
      tenant_id uuid NOT NULL REFERENCES tenants(id),
      organization_id uuid NOT NULL,
      site_id uuid NOT NULL,
      access_point_id uuid NOT NULL,
      count integer NOT NULL CHECK (count >= 0),
      source_movement_position bigint NOT NULL,
      freshness_at timestamptz NOT NULL,
      confidence text NOT NULL CHECK (confidence IN ('confirmed','reconciled')),
      version integer NOT NULL DEFAULT 1 CHECK (version > 0),
      UNIQUE (id, tenant_id),
      UNIQUE (tenant_id, organization_id, site_id)
    );
    CREATE INDEX IF NOT EXISTS occupancy_projections_freshness
      ON occupancy_projections (tenant_id, freshness_at, confidence);

    DROP TRIGGER IF EXISTS confirmations_immutable ON confirmations;
    CREATE TRIGGER confirmations_immutable
      BEFORE UPDATE OR DELETE ON confirmations
      FOR EACH ROW EXECUTE FUNCTION reject_immutable_scan_record();

    DROP TRIGGER IF EXISTS movements_immutable ON movements;
    CREATE TRIGGER movements_immutable
      BEFORE UPDATE OR DELETE ON movements
      FOR EACH ROW EXECUTE FUNCTION reject_immutable_scan_record();
  `,
} as const;
