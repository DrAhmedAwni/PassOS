# Platform commercial and support operations

## Safety boundary

Commercial services govern provisioning, paid capabilities, capacity, and new
operations. They are not an access-policy input and must never modify passes,
scan decisions, movements, occupancy evidence, or audit history. During billing,
subscription-provider, notification, analytics, Redis, or support-tool failure,
gate truth continues through its authoritative policy path.

## Provider degradation and limitations

1. Confirm `passos.commercial.provider_failures` and the last successful provider
   synchronization time.
2. Preserve the last known entitlement set for the configured 72-hour grace
   period. Block only newly requested capabilities when no trustworthy
   entitlement exists.
3. Preview impact before applying `limited`, `suspended`, or `offboarding`.
4. Verify scanner decisions and movement recording remain unaffected.
5. Record the actor, reason code, effective time, affected paid capabilities,
   customer communication, and review time.

## Support sessions

1. In the Platform Owner portal, select the client context and require a
   meaningful purpose, exact tenant/resource scope, exact actions, a recent
   step-up, and a maximum 120-minute duration.
2. The request appears in that client's Control Center under **Support access**.
   Obtain explicit approval from an authorized tenant administrator. Platform
   role membership alone is insufficient and cannot approve its own request.
3. Keep the named operator, purpose, actions, and countdown visible to tenant
   users. Audit each attempted action, including denials.
4. An extension is a new tenant approval. When approved, it replaces and ends
   the original session atomically. The client administrator can revoke
   immediately; the platform operator can end their own session when the
   purpose is complete. Verify subsequent access is denied.
5. Treat cross-tenant, cross-scope, expired-session, and hidden-persistence
   attempts as security events. Export requires an explicitly allowed export
   action and a current step-up.

## Alerts

- Page platform operations on unexpected support sessions, cross-scope denials,
  repeated expiry enforcement, or provider grace approaching expiry.
- Notify security on attempted access after revoke/end or any platform actor
  operating without a visible approved session.
- Link every alert to tenant, session, actor, correlation ID, and immutable audit
  evidence without exposing sensitive payloads.

## Local qualification

After migrations and the development seed are present, run
`pnpm verify:owner-portal`. It validates commercial reconfiguration, provider
state, release-readiness data, lifecycle impact safety, tenant-bound approval,
extension replacement, revocation, and platform audit evidence against
PostgreSQL.
