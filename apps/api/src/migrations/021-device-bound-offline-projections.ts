export const deviceBoundOfflineProjectionsMigration = {
  id: '021-device-bound-offline-projections',
  sql: `
    ALTER TABLE device_enrollments
      ADD COLUMN IF NOT EXISTS requested_encryption_public_key text;
    ALTER TABLE scanner_devices
      ADD COLUMN IF NOT EXISTS encryption_public_key text;
    ALTER TABLE qr_credentials
      ADD COLUMN IF NOT EXISTS global_lookup_digest text;

    ALTER TABLE device_enrollments
      DROP CONSTRAINT IF EXISTS device_enrollments_encryption_public_key_format;
    ALTER TABLE device_enrollments
      ADD CONSTRAINT device_enrollments_encryption_public_key_format
      CHECK (
        requested_encryption_public_key IS NULL
        OR requested_encryption_public_key ~ '^[A-Za-z0-9_-]{43}$'
      );
    ALTER TABLE scanner_devices
      DROP CONSTRAINT IF EXISTS scanner_devices_encryption_public_key_format;
    ALTER TABLE scanner_devices
      ADD CONSTRAINT scanner_devices_encryption_public_key_format
      CHECK (
        encryption_public_key IS NULL
        OR encryption_public_key ~ '^[A-Za-z0-9_-]{43}$'
      );
    ALTER TABLE qr_credentials
      DROP CONSTRAINT IF EXISTS qr_credentials_global_lookup_digest_format;
    ALTER TABLE qr_credentials
      ADD CONSTRAINT qr_credentials_global_lookup_digest_format
      CHECK (
        global_lookup_digest IS NULL
        OR global_lookup_digest ~ '^[A-Za-z0-9_-]{43}$'
      );
    CREATE UNIQUE INDEX IF NOT EXISTS qr_credentials_global_lookup
      ON qr_credentials (tenant_id, global_lookup_digest)
      WHERE global_lookup_digest IS NOT NULL;

    ALTER TABLE scan_attempts
      DROP CONSTRAINT IF EXISTS scan_attempts_network_mode_check;
    ALTER TABLE scan_attempts
      ADD CONSTRAINT scan_attempts_network_mode_check
      CHECK (network_mode IN ('online','offline'));

    ALTER TABLE offline_sync_receipts
      ADD COLUMN IF NOT EXISTS event_type text,
      ADD COLUMN IF NOT EXISTS payload_hash char(64),
      ADD COLUMN IF NOT EXISTS payload jsonb;
    ALTER TABLE offline_sync_receipts
      DROP CONSTRAINT IF EXISTS offline_sync_receipts_event_type_check;
    ALTER TABLE offline_sync_receipts
      ADD CONSTRAINT offline_sync_receipts_event_type_check
      CHECK (
        event_type IS NULL
        OR event_type IN ('attempt','decision','confirmation','incident')
      );
  `,
} as const;
