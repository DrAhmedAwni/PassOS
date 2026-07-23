export const approvalsMigration = {
  id: '004-approvals',
  sql: `
    CREATE TABLE IF NOT EXISTS approval_requests (
      id uuid PRIMARY KEY,
      tenant_id uuid NOT NULL,
      invitation_id uuid NOT NULL,
      organization_id uuid NOT NULL,
      site_id uuid NOT NULL,
      assigned_approver_ids text[] NOT NULL,
      status text NOT NULL CHECK (status IN ('pending','escalated','decided','expired')),
      risk text NOT NULL CHECK (risk IN ('standard','elevated')),
      step_up_required boolean NOT NULL DEFAULT false,
      request_change_allowed boolean NOT NULL DEFAULT true,
      expires_at timestamptz NOT NULL,
      escalation_count integer NOT NULL DEFAULT 0 CHECK (escalation_count >= 0),
      version integer NOT NULL DEFAULT 1 CHECK (version > 0),
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      FOREIGN KEY (invitation_id, tenant_id) REFERENCES invitations (id, tenant_id),
      FOREIGN KEY (organization_id, tenant_id) REFERENCES organizations (id, tenant_id),
      FOREIGN KEY (site_id, tenant_id) REFERENCES sites (id, tenant_id),
      UNIQUE (id, tenant_id),
      CHECK (cardinality(assigned_approver_ids) > 0)
    );
    CREATE INDEX IF NOT EXISTS approval_requests_queue
      ON approval_requests (tenant_id, organization_id, site_id, status, expires_at, id);
    CREATE UNIQUE INDEX IF NOT EXISTS approval_requests_active_invitation
      ON approval_requests (tenant_id, invitation_id)
      WHERE status IN ('pending','escalated');

    CREATE TABLE IF NOT EXISTS approval_decisions (
      id uuid PRIMARY KEY,
      tenant_id uuid NOT NULL,
      approval_request_id uuid NOT NULL,
      invitation_id uuid NOT NULL,
      approver_id text NOT NULL,
      outcome text NOT NULL CHECK (outcome IN ('approve','reject','request-change')),
      reason text NOT NULL CHECK (length(trim(reason)) > 0),
      effective_authority text NOT NULL,
      organization_id uuid NOT NULL,
      site_id uuid NOT NULL,
      step_up_method text,
      idempotency_key text NOT NULL,
      correlation_id text NOT NULL,
      decided_at timestamptz NOT NULL,
      FOREIGN KEY (approval_request_id, tenant_id) REFERENCES approval_requests (id, tenant_id),
      FOREIGN KEY (invitation_id, tenant_id) REFERENCES invitations (id, tenant_id),
      FOREIGN KEY (organization_id, tenant_id) REFERENCES organizations (id, tenant_id),
      FOREIGN KEY (site_id, tenant_id) REFERENCES sites (id, tenant_id),
      UNIQUE (tenant_id, approval_request_id),
      UNIQUE (tenant_id, idempotency_key)
    );
    CREATE INDEX IF NOT EXISTS approval_decisions_tenant_time
      ON approval_decisions (tenant_id, decided_at DESC, id);

    CREATE TABLE IF NOT EXISTS approval_escalations (
      id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      tenant_id uuid NOT NULL,
      approval_request_id uuid NOT NULL,
      from_approver_id text NOT NULL,
      to_approver_id text NOT NULL,
      effective_authority text NOT NULL,
      correlation_id text NOT NULL,
      occurred_at timestamptz NOT NULL,
      FOREIGN KEY (approval_request_id, tenant_id) REFERENCES approval_requests (id, tenant_id)
    );

    CREATE OR REPLACE FUNCTION reject_approval_decision_mutation()
    RETURNS trigger
    LANGUAGE plpgsql
    AS $$
    BEGIN
      RAISE EXCEPTION 'approval decisions are append-only';
    END;
    $$;

    DROP TRIGGER IF EXISTS approval_decisions_append_only ON approval_decisions;
    CREATE TRIGGER approval_decisions_append_only
      BEFORE UPDATE OR DELETE ON approval_decisions
      FOR EACH ROW EXECUTE FUNCTION reject_approval_decision_mutation();
  `,
} as const;
