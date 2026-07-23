export const scannerDevicesMigration = {
  id: '011-scanner-devices',
  sql: `
    CREATE TABLE IF NOT EXISTS device_enrollments (
      id uuid PRIMARY KEY,
      tenant_id uuid NOT NULL REFERENCES tenants(id),
      code_digest char(43) NOT NULL,
      requester_id uuid NOT NULL,
      requested_hardware_digest char(43),
      requested_public_key_pem text,
      requested_app_version text,
      status text NOT NULL CHECK
        (status IN ('issued','pending','approved','rejected','expired','consumed')),
      issued_at timestamptz NOT NULL,
      expires_at timestamptz NOT NULL,
      submitted_at timestamptz,
      decided_at timestamptz,
      decided_by uuid,
      decision_reason text,
      device_id uuid,
      UNIQUE (id, tenant_id),
      UNIQUE (code_digest),
      CHECK (expires_at > issued_at),
      CHECK (expires_at <= issued_at + interval '15 minutes')
    );
    CREATE INDEX IF NOT EXISTS device_enrollments_queue
      ON device_enrollments (tenant_id, status, expires_at, issued_at);

    CREATE TABLE IF NOT EXISTS scanner_devices (
      id uuid PRIMARY KEY,
      tenant_id uuid NOT NULL REFERENCES tenants(id),
      hardware_id_digest char(43) NOT NULL,
      public_key_pem text NOT NULL,
      credential_version integer NOT NULL CHECK (credential_version > 0),
      lifecycle text NOT NULL CHECK
        (lifecycle IN ('pending','approved','suspended','update-blocked','revoked','retired')),
      integrity_state text NOT NULL CHECK (integrity_state IN ('trusted','failed','unknown')),
      managed_state text NOT NULL CHECK (managed_state IN ('managed','unmanaged')),
      health_state text NOT NULL CHECK (health_state IN ('healthy','degraded','unavailable')),
      app_version text NOT NULL,
      minimum_app_version text NOT NULL,
      organization_id uuid NOT NULL,
      site_id uuid NOT NULL,
      access_point_ids uuid[] NOT NULL,
      directions text[] NOT NULL,
      offline_eligible boolean NOT NULL DEFAULT false,
      last_seen_at timestamptz,
      approved_at timestamptz NOT NULL,
      revoked_at timestamptz,
      revocation_reason text,
      version integer NOT NULL DEFAULT 1 CHECK (version > 0),
      UNIQUE (id, tenant_id),
      UNIQUE (tenant_id, hardware_id_digest),
      CHECK (cardinality(access_point_ids) > 0),
      CHECK (cardinality(directions) > 0)
    );
    CREATE INDEX IF NOT EXISTS scanner_devices_scope
      ON scanner_devices (tenant_id, organization_id, site_id, lifecycle);
    CREATE INDEX IF NOT EXISTS scanner_devices_last_seen
      ON scanner_devices (tenant_id, lifecycle, last_seen_at);

    CREATE TABLE IF NOT EXISTS device_proof_nonces (
      tenant_id uuid NOT NULL REFERENCES tenants(id),
      device_id uuid NOT NULL,
      nonce_digest char(43) NOT NULL,
      observed_at timestamptz NOT NULL,
      expires_at timestamptz NOT NULL,
      PRIMARY KEY (tenant_id, device_id, nonce_digest),
      FOREIGN KEY (device_id, tenant_id) REFERENCES scanner_devices(id, tenant_id)
    );
    CREATE INDEX IF NOT EXISTS device_proof_nonce_expiry
      ON device_proof_nonces (expires_at);

    ALTER TABLE device_enrollments
      DROP CONSTRAINT IF EXISTS device_enrollment_device_fk;
    ALTER TABLE device_enrollments
      ADD CONSTRAINT device_enrollment_device_fk
      FOREIGN KEY (device_id, tenant_id) REFERENCES scanner_devices(id, tenant_id);
  `,
} as const;
