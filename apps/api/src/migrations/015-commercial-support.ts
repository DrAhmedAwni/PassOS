export const commercialSupportMigration = {
  id: '015-commercial-support',
  sql: `
 CREATE TABLE IF NOT EXISTS customer_accounts (
  id uuid PRIMARY KEY, tenant_id uuid NOT NULL UNIQUE REFERENCES tenants(id),
  external_reference text, support_tier text NOT NULL CHECK(support_tier IN ('standard','priority','enterprise')),
  created_at timestamptz NOT NULL
 );
 CREATE TABLE IF NOT EXISTS subscriptions (
  id uuid PRIMARY KEY, tenant_id uuid NOT NULL REFERENCES tenants(id),
  customer_account_id uuid NOT NULL REFERENCES customer_accounts(id),
  status text NOT NULL CHECK(status IN ('active','grace','limited','suspended','ended')),
  provider_reference text, effective_from timestamptz NOT NULL, effective_to timestamptz,
  grace_until timestamptz, last_provider_sync_at timestamptz,
  CHECK(effective_to IS NULL OR effective_to > effective_from)
 );
 CREATE UNIQUE INDEX IF NOT EXISTS subscriptions_current
  ON subscriptions(tenant_id) WHERE effective_to IS NULL;
 CREATE TABLE IF NOT EXISTS subscription_lines (
  id uuid PRIMARY KEY, subscription_id uuid NOT NULL REFERENCES subscriptions(id),
  capability text NOT NULL, quantity integer NOT NULL CHECK(quantity >= 0),
  effective_from timestamptz NOT NULL, effective_to timestamptz,
  CHECK(effective_to IS NULL OR effective_to > effective_from)
 );
 CREATE TABLE IF NOT EXISTS entitlements (
  id uuid PRIMARY KEY, tenant_id uuid NOT NULL REFERENCES tenants(id), capability text NOT NULL,
  quantity integer NOT NULL CHECK(quantity >= 0), source text NOT NULL CHECK(source IN ('package','override')),
  effective_from timestamptz NOT NULL, effective_to timestamptz,
  CHECK(effective_to IS NULL OR effective_to > effective_from)
 );
 CREATE INDEX IF NOT EXISTS entitlements_resolution
  ON entitlements(tenant_id,capability,effective_from,effective_to);
 CREATE TABLE IF NOT EXISTS usage_events (
  id uuid PRIMARY KEY, tenant_id uuid NOT NULL REFERENCES tenants(id), capability text NOT NULL,
  quantity integer NOT NULL CHECK(quantity <> 0),
  kind text NOT NULL CHECK(kind IN ('consumption','correction')),
  idempotency_key text NOT NULL, corrects_event_id uuid REFERENCES usage_events(id),
  occurred_at timestamptz NOT NULL, recorded_at timestamptz NOT NULL,
  UNIQUE(tenant_id,idempotency_key)
 );
 CREATE INDEX IF NOT EXISTS usage_events_capacity
  ON usage_events(tenant_id,capability,occurred_at);
 CREATE TABLE IF NOT EXISTS tenant_lifecycle (
  tenant_id uuid PRIMARY KEY REFERENCES tenants(id),
  state text NOT NULL CHECK(state IN ('provisioning','active','limited','suspended','offboarding','ended')),
  reason_code text, effective_at timestamptz NOT NULL, changed_by text NOT NULL
 );
 CREATE TABLE IF NOT EXISTS support_sessions (
  id uuid PRIMARY KEY, tenant_id uuid NOT NULL REFERENCES tenants(id), platform_actor_id uuid NOT NULL,
  purpose text NOT NULL CHECK(length(trim(purpose)) > 0), scope jsonb NOT NULL,
  allowed_actions jsonb NOT NULL, requested_at timestamptz NOT NULL, expires_at timestamptz NOT NULL,
  status text NOT NULL CHECK(status IN ('requested','approved','active','expired','revoked','ended')),
  approved_by uuid, approved_at timestamptz, ended_at timestamptz, end_reason text,
  CHECK(expires_at > requested_at)
 );
 CREATE INDEX IF NOT EXISTS support_sessions_visible
  ON support_sessions(tenant_id,status,expires_at);
 CREATE TABLE IF NOT EXISTS support_session_audit (
  id uuid PRIMARY KEY, session_id uuid NOT NULL REFERENCES support_sessions(id),
  tenant_id uuid NOT NULL REFERENCES tenants(id), actor_id uuid NOT NULL, action text NOT NULL,
  resource_scope text, occurred_at timestamptz NOT NULL, correlation_id uuid NOT NULL,
  details jsonb NOT NULL DEFAULT '{}'::jsonb
 );
 CREATE INDEX IF NOT EXISTS support_session_audit_tenant
  ON support_session_audit(tenant_id,occurred_at,id);
`,
} as const;
