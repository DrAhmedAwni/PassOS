export const crossPlatformOfflineMigration = {
  id: '019-cross-platform-offline',
  sql: `
    ALTER TABLE offline_bundles
      DROP CONSTRAINT IF EXISTS offline_bundles_encryption_profile_id_check;

    UPDATE offline_bundles
    SET encryption_profile_id='platform-keystore-aes-256-gcm-v1'
    WHERE encryption_profile_id='android-keystore-aes-256-gcm-v1';

    ALTER TABLE offline_bundles
      ADD CONSTRAINT offline_bundles_encryption_profile_id_check
      CHECK (encryption_profile_id='platform-keystore-aes-256-gcm-v1');

    ALTER TABLE offline_bundles
      ADD COLUMN IF NOT EXISTS signed_payload bytea;
  `,
} as const;
