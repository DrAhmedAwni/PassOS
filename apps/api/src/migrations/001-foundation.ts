export const foundationMigration = {
  id: '001-foundation',
  sql: `
    CREATE EXTENSION IF NOT EXISTS pgcrypto;

    CREATE TABLE IF NOT EXISTS migration_journal (
      migration_id text PRIMARY KEY,
      checksum_sha256 text NOT NULL,
      build_reference text NOT NULL,
      actor_reference text NOT NULL,
      correlation_id text NOT NULL,
      started_at timestamptz NOT NULL,
      completed_at timestamptz,
      result text NOT NULL CHECK (result IN ('running', 'succeeded', 'failed'))
    );

    CREATE TABLE IF NOT EXISTS lifecycle_reference (
      code text PRIMARY KEY,
      description text NOT NULL
    );

    INSERT INTO lifecycle_reference (code, description) VALUES
      ('active', 'Active and eligible for governed evaluation'),
      ('inactive', 'Inactive and ineligible'),
      ('suspended', 'Administratively suspended'),
      ('revoked', 'Explicitly revoked'),
      ('expired', 'Past its effective window')
    ON CONFLICT (code) DO NOTHING;

    CREATE TABLE IF NOT EXISTS audit_events (
      sequence_id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      tenant_id uuid NOT NULL,
      actor_id text NOT NULL,
      effective_authority text NOT NULL,
      scope text NOT NULL,
      source text NOT NULL,
      action text NOT NULL,
      target text NOT NULL,
      reason text NOT NULL,
      correlation_id text NOT NULL,
      outcome text NOT NULL CHECK (outcome IN ('success', 'denied', 'failure')),
      occurred_at timestamptz NOT NULL,
      recorded_at timestamptz NOT NULL DEFAULT now(),
      before_snapshot jsonb,
      after_snapshot jsonb
    );
    CREATE INDEX IF NOT EXISTS audit_events_tenant_time
      ON audit_events (tenant_id, occurred_at DESC, sequence_id DESC);

    CREATE TABLE IF NOT EXISTS outbox_events (
      id uuid PRIMARY KEY,
      tenant_id uuid NOT NULL,
      event_name text NOT NULL,
      event_version integer NOT NULL CHECK (event_version > 0),
      correlation_id text NOT NULL,
      causation_id text,
      idempotency_key text NOT NULL,
      occurred_at timestamptz NOT NULL,
      payload jsonb NOT NULL,
      dispatch_state text NOT NULL DEFAULT 'pending'
        CHECK (dispatch_state IN ('pending', 'dispatching', 'dispatched', 'failed')),
      attempts integer NOT NULL DEFAULT 0,
      next_attempt_at timestamptz NOT NULL DEFAULT now(),
      UNIQUE (tenant_id, idempotency_key)
    );
    CREATE INDEX IF NOT EXISTS outbox_dispatch_queue
      ON outbox_events (dispatch_state, next_attempt_at, occurred_at);

    CREATE TABLE IF NOT EXISTS file_records (
      id uuid PRIMARY KEY,
      tenant_id uuid NOT NULL,
      purpose text NOT NULL,
      classification text NOT NULL,
      object_key text NOT NULL,
      safe_name text NOT NULL,
      media_type text NOT NULL,
      size_bytes bigint NOT NULL CHECK (size_bytes > 0),
      checksum_sha256 text NOT NULL,
      malware_state text NOT NULL,
      lifecycle text NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      version integer NOT NULL DEFAULT 1,
      UNIQUE (tenant_id, object_key)
    );
  `,
} as const;
