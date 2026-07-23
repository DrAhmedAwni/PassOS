# US9 Evidence — Revoke or Reschedule a Pass

**Story**: US9  
**Phase**: 11  
**Recorded**: 2026-07-23  
**Status**: Passed

## Delivered controls

Pass changes require explicit host ownership or administrator organization scope,
recent step-up for high risk, an impact preview, expected Pass version, a reason,
correlation ID, and idempotency key. Intervening scans or lifecycle changes advance
the version and make stale submissions fail.

Narrow reschedules append lifecycle history, invalidate the old credential, issue a
new version, and queue a notification. Expanded time/place or high-risk changes revoke
the old credential, clear active access, return the Pass to pending, and preserve
reapproval lineage. Revocation atomically invalidates every active credential/link.
Notification failure/retry is a separate delivery state and cannot undo the access
change.

## Automated evidence

- Contract: `tests/contract/us9-pass-change.contract.spec.ts`
- Lifecycle, reapproval, rotation, revocation, idempotency, history:
  `tests/integration/us9-pass-change.integration.spec.ts`
- Host/admin scope, cross-tenant, step-up, intervening-version race:
  `tests/security/us9-pass-change.spec.ts`
- Desktop/mobile impact, destructive confirmation, recovery, Arabic RTL:
  `tests/e2e-web/us9-pass-change.spec.ts`
- Database: migration journal accepted `010-pass-changes`; immutable lifecycle
  transitions, host scope, lineage, and credential invalidation columns/indexes exist.
- Repository gate: `corepack pnpm validate:phase11` passed formatting, lint,
  typechecking, all unit/contract/integration/security/architecture tests, scanner and
  web E2E, accessibility, all builds, and generated OpenAPI consistency.

## Acceptance result

No effective revoke or reschedule leaves an old credential usable. Every successful
change is version checked, append audited, scoped, idempotent, and recoverable without
coupling access integrity to notification delivery.
