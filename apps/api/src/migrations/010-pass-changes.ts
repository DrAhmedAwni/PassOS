export const passChangesMigration = {
  id: '010-pass-changes',
  sql: `
    ALTER TABLE passes ADD COLUMN IF NOT EXISTS host_identity_id uuid;
    ALTER TABLE passes ADD COLUMN IF NOT EXISTS supersedes_pass_id uuid;
    ALTER TABLE passes ADD COLUMN IF NOT EXISTS reapproval_invitation_id uuid;
    ALTER TABLE passes ADD COLUMN IF NOT EXISTS last_transition_reason text;
    ALTER TABLE passes ADD COLUMN IF NOT EXISTS lifecycle_changed_at timestamptz;
    CREATE INDEX IF NOT EXISTS passes_host_scope
      ON passes (tenant_id, host_identity_id, status, valid_from, valid_until);
    CREATE INDEX IF NOT EXISTS passes_reapproval_lineage
      ON passes (tenant_id, reapproval_invitation_id)
      WHERE reapproval_invitation_id IS NOT NULL;

    ALTER TABLE qr_credentials ADD COLUMN IF NOT EXISTS invalidation_reason text;
    ALTER TABLE qr_credentials ADD COLUMN IF NOT EXISTS lifecycle_changed_at timestamptz;
    CREATE INDEX IF NOT EXISTS qr_credentials_reissue_lineage
      ON qr_credentials (tenant_id, pass_id, credential_version, replaces_credential_id);

    CREATE TABLE IF NOT EXISTS pass_lifecycle_transitions (
      id uuid PRIMARY KEY,
      tenant_id uuid NOT NULL REFERENCES tenants(id),
      pass_id uuid NOT NULL,
      from_status text NOT NULL,
      to_status text NOT NULL,
      expected_pass_version integer NOT NULL CHECK (expected_pass_version > 0),
      reason text NOT NULL,
      actor_id uuid NOT NULL,
      authority text NOT NULL,
      correlation_id text NOT NULL,
      idempotency_key text NOT NULL CHECK (length(idempotency_key) BETWEEN 16 AND 128),
      occurred_at timestamptz NOT NULL,
      FOREIGN KEY (pass_id, tenant_id) REFERENCES passes(id, tenant_id),
      UNIQUE (id, tenant_id),
      UNIQUE (tenant_id, idempotency_key)
    );
    CREATE INDEX IF NOT EXISTS pass_lifecycle_transition_history
      ON pass_lifecycle_transitions (tenant_id, pass_id, occurred_at, id);
    DROP TRIGGER IF EXISTS pass_lifecycle_transitions_immutable
      ON pass_lifecycle_transitions;
    CREATE TRIGGER pass_lifecycle_transitions_immutable
      BEFORE UPDATE OR DELETE ON pass_lifecycle_transitions
      FOR EACH ROW EXECUTE FUNCTION reject_immutable_scan_record();
  `,
} as const;
