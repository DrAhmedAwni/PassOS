# Seeded quickstart evidence

**Execution date:** 2026-07-23  
**Environment:** Local Docker PostgreSQL, synthetic data only  
**Command:** `corepack pnpm verify:quickstart`  
**Result:** PASS

Migration 001–015 completed. The idempotent development seed created and verified
two isolated tenants, each with one organization, one site, one access point, and
eight role personas. The verifier confirmed zero cross-tenant identity-ID
collision.

The same command executed 10 integration/security/resilience files and 38 tests
covering invitation, approval, separate Pass/credential/public link, scan
concurrency, confirmation/Movement, offline bundle/sync, reconciliation, reports,
tenant isolation, and dependency failure. All passed.

Troubleshooting expectations are represented by fail-secure identity/tenant tests,
notification/outbox paths, Redis/provider failure isolation, offline validity and
sync tests, and the documented rule that unavailable unapproved offline scope
fails closed. No production data, credential, or provider was used.

The workspace is not a Git repository, so an immutable commit cannot be recorded
for this local qualification. Node 22.23.1 emitted the known warning against the
required Node 24.18.0; the command still exited 0.
