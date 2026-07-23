export const offlineScannerMigration = {
  id: '008-offline-scanner',
  sql: `
    CREATE TABLE IF NOT EXISTS offline_bundles (
      id uuid PRIMARY KEY,
      tenant_id uuid NOT NULL REFERENCES tenants(id),
      organization_id uuid NOT NULL,
      site_id uuid NOT NULL,
      access_point_id uuid NOT NULL,
      device_id uuid NOT NULL,
      direction text NOT NULL CHECK (direction IN ('entry','exit')),
      schema_version integer NOT NULL CHECK (schema_version > 0),
      bundle_version bigint NOT NULL CHECK (bundle_version > 0),
      policy_version_id text NOT NULL,
      configuration_version_id text NOT NULL,
      risk_tier text NOT NULL CHECK (risk_tier = 'low'),
      issued_at timestamptz NOT NULL,
      expires_at timestamptz NOT NULL,
      content_hash char(64) NOT NULL,
      signature_profile_id text NOT NULL,
      signature text NOT NULL,
      encryption_profile_id text NOT NULL
        CHECK (encryption_profile_id = 'android-keystore-aes-256-gcm-v1'),
      encrypted_projection bytea NOT NULL,
      status text NOT NULL CHECK (status IN ('published','revoked','expired')),
      revoked_at timestamptz,
      revocation_reason text,
      UNIQUE (id, tenant_id),
      UNIQUE (tenant_id, device_id, bundle_version),
      CHECK (expires_at > issued_at),
      CHECK (expires_at <= issued_at + interval '8 hours'),
      CHECK ((status = 'revoked') = (revoked_at IS NOT NULL))
    );
    CREATE INDEX IF NOT EXISTS offline_bundles_current
      ON offline_bundles (tenant_id, device_id, bundle_version DESC)
      WHERE status = 'published';
    CREATE INDEX IF NOT EXISTS offline_bundles_expiry
      ON offline_bundles (expires_at) WHERE status = 'published';
    CREATE INDEX IF NOT EXISTS offline_bundles_scope
      ON offline_bundles
        (tenant_id, organization_id, site_id, access_point_id, device_id, direction);

    CREATE TABLE IF NOT EXISTS offline_sync_sessions (
      id uuid PRIMARY KEY,
      tenant_id uuid NOT NULL REFERENCES tenants(id),
      device_id uuid NOT NULL,
      batch_id text NOT NULL CHECK (length(batch_id) BETWEEN 16 AND 128),
      first_sequence bigint NOT NULL CHECK (first_sequence > 0),
      last_sequence bigint NOT NULL CHECK (last_sequence >= first_sequence),
      event_count integer NOT NULL CHECK (event_count BETWEEN 1 AND 100),
      started_at timestamptz NOT NULL,
      completed_at timestamptz NOT NULL,
      result text NOT NULL CHECK (result IN ('accepted','conflict')),
      UNIQUE (id, tenant_id),
      UNIQUE (tenant_id, device_id, batch_id)
    );
    CREATE INDEX IF NOT EXISTS offline_sync_sessions_device_time
      ON offline_sync_sessions (tenant_id, device_id, completed_at DESC);

    CREATE TABLE IF NOT EXISTS offline_sync_receipts (
      id uuid PRIMARY KEY,
      tenant_id uuid NOT NULL REFERENCES tenants(id),
      session_id uuid NOT NULL,
      device_id uuid NOT NULL,
      local_id text NOT NULL,
      local_sequence bigint NOT NULL CHECK (local_sequence > 0),
      device_occurred_at timestamptz NOT NULL,
      server_received_at timestamptz NOT NULL,
      result text NOT NULL CHECK (result IN ('accepted','conflict')),
      FOREIGN KEY (session_id, tenant_id) REFERENCES offline_sync_sessions(id, tenant_id),
      UNIQUE (id, tenant_id),
      UNIQUE (tenant_id, device_id, local_id),
      UNIQUE (tenant_id, device_id, local_sequence)
    );
    CREATE INDEX IF NOT EXISTS offline_sync_receipts_dual_time
      ON offline_sync_receipts
        (tenant_id, device_id, device_occurred_at, server_received_at, local_sequence);

    CREATE TABLE IF NOT EXISTS offline_sync_conflicts (
      id uuid PRIMARY KEY,
      tenant_id uuid NOT NULL REFERENCES tenants(id),
      session_id uuid NOT NULL,
      receipt_id uuid NOT NULL,
      device_id uuid NOT NULL,
      local_id text NOT NULL,
      conflict_type text NOT NULL,
      severity text NOT NULL CHECK (severity IN ('low','medium','high','critical')),
      reconciliation_reference text NOT NULL,
      detected_at timestamptz NOT NULL,
      resolution text NOT NULL CHECK (resolution IN ('pending','resolved')),
      FOREIGN KEY (session_id, tenant_id) REFERENCES offline_sync_sessions(id, tenant_id),
      FOREIGN KEY (receipt_id, tenant_id) REFERENCES offline_sync_receipts(id, tenant_id),
      UNIQUE (id, tenant_id),
      UNIQUE (tenant_id, device_id, local_id)
    );
    CREATE INDEX IF NOT EXISTS offline_sync_conflicts_queue
      ON offline_sync_conflicts (tenant_id, resolution, severity, detected_at);

    DROP TRIGGER IF EXISTS offline_sync_sessions_immutable ON offline_sync_sessions;
    CREATE TRIGGER offline_sync_sessions_immutable
      BEFORE UPDATE OR DELETE ON offline_sync_sessions
      FOR EACH ROW EXECUTE FUNCTION reject_immutable_scan_record();
    DROP TRIGGER IF EXISTS offline_sync_receipts_immutable ON offline_sync_receipts;
    CREATE TRIGGER offline_sync_receipts_immutable
      BEFORE UPDATE OR DELETE ON offline_sync_receipts
      FOR EACH ROW EXECUTE FUNCTION reject_immutable_scan_record();
    DROP TRIGGER IF EXISTS offline_sync_conflicts_immutable ON offline_sync_conflicts;
    CREATE TRIGGER offline_sync_conflicts_immutable
      BEFORE UPDATE OR DELETE ON offline_sync_conflicts
      FOR EACH ROW EXECUTE FUNCTION reject_immutable_scan_record();
  `,
} as const;
