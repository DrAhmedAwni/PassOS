# US8 Evidence — Reconcile Movement Evidence

**Story**: US8  
**Phase**: 10  
**Recorded**: 2026-07-23  
**Status**: Passed

## Delivered controls

The detector covers missing exit, exit without entry, late offline sync, duplicate
acceptance, clock integrity, capacity/occupancy divergence, confirmation timeout, and
manual review. Detection is tenant bounded and resumable. Cases link to immutable
source evidence rather than copying or rewriting it.

Correction requires tenant/site authority, a recent step-up, a current impact-preview
version, a reason/rationale, and an idempotency key. It appends a frozen Correction,
advances the case version, rebuilds only derived occupancy/report confidence, and
records an audit event. Cross-tenant, out-of-site, unauthorized, stale step-up, and
stale-preview attempts fail closed.

## Automated evidence

- Contract: `tests/contract/us8-reconciliation.contract.spec.ts`
- Detection, append immutability, idempotency, occupancy, audit:
  `tests/integration/us8-reconciliation.integration.spec.ts`
- Tenant/site/authority/step-up/staleness/privacy:
  `tests/security/us8-reconciliation-authorization.spec.ts`
- Desktop/mobile, Arabic RTL, accessibility, queue/review/empty/stale/conflict:
  `tests/e2e-web/us8-reconciliation.spec.ts`
- Database: migration journal accepted `009-reconciliation`; immutable corrections
  and evidence links, scoped queue indexes, and detection cursor are installed.
- Repository gate: `corepack pnpm validate:phase10` passed formatting, lint,
  typechecking, all unit/contract/integration/security/architecture tests, scanner and
  web E2E, accessibility, all builds, and generated OpenAPI consistency.

## Acceptance result

Original attempts, decisions, confirmations, movements, offline events, and device
facts remain unchanged. Authorized resolution appends governed evidence and updates
derived truth with explicit freshness and reconciled confidence.
