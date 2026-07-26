export const platformRuntimePersistenceMigration = {
  id: '020-platform-runtime-persistence',
  sql: `
    CREATE TABLE IF NOT EXISTS revoked_oidc_sessions (
      session_id text PRIMARY KEY,
      revoked_at timestamptz NOT NULL,
      expires_at timestamptz,
      revoked_by text NOT NULL,
      reason text NOT NULL
    );
    CREATE INDEX IF NOT EXISTS revoked_oidc_sessions_expiry
      ON revoked_oidc_sessions (expires_at)
      WHERE expires_at IS NOT NULL;

    CREATE OR REPLACE FUNCTION reject_support_session_audit_mutation()
    RETURNS trigger
    LANGUAGE plpgsql
    AS $$
    BEGIN
      RAISE EXCEPTION 'support session audit is append-only';
    END;
    $$;

    DROP TRIGGER IF EXISTS support_session_audit_append_only ON support_session_audit;
    CREATE TRIGGER support_session_audit_append_only
      BEFORE UPDATE OR DELETE ON support_session_audit
      FOR EACH ROW EXECUTE FUNCTION reject_support_session_audit_mutation();
  `,
} as const;
