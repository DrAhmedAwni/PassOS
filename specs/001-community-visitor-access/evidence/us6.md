# US6 Evidence — Confirm Entry or Exit

**Story**: US6  
**Phase**: 8  
**Recorded**: 2026-07-23  
**Status**: Passed

## Delivered controls

| Requirement | Evidence |
|---|---|
| Explicit physical evidence | A scan and ALLOW decision create no Movement; only explicit ENTRY or EXIT confirmation appends Movement |
| Non-movement outcomes | DID_NOT_ENTER and CANCEL complete the opportunity and release its reservation without Movement |
| Idempotency | Matching retries and concurrent double-taps return the original confirmation result and never duplicate Movement |
| Attempt traceability | Original and duplicate confirmation submissions are recorded separately from the one logical immutable Confirmation |
| Concurrency | Opportunity-scoped application locking and PostgreSQL `FOR UPDATE` locks cover opportunity, reservation, Pass, and occupancy projection rows |
| Context revalidation | Device proof, operator authorization, active Shift, Tenant, Access Point, and direction are revalidated at confirmation |
| Lifecycle revalidation | Intervening Pass revocation blocks confirmation, releases the reservation, and creates no Movement |
| Direction integrity | ENTRY and EXIT are distinct; wrong-direction actions return a stable conflict and preserve the pending opportunity for controlled recovery |
| Expiry | The timeout worker expires stale opportunities and releases their authoritative reservations |
| Immutable evidence | Confirmation and Movement are independently identified, frozen in domain/application state, and protected by database update/delete rejection triggers |
| Atomic evidence | Confirmation, optional Movement, reservation state, audit event, outbox event, open-entry state, and occupancy projection update form one transaction boundary |
| Occupancy semantics | Occupancy derives from OpenEntry records sourced only from immutable Movements and never becomes authoritative physical evidence |
| Query boundary | Tenant-scoped Movement listing is bounded and cursor-oriented |
| Scanner UX | Direction/consequence preview, explicit action, countdown expiry, retry, controlled reauthentication, success, sensitive-data clear, and Ready reset are explicit states |
| Localization/accessibility | English and Arabic confirmation copy uses structural LTR/RTL, semantic headings, live announcements, minimum 48px touch targets, and explicit non-ambiguous actions |
| Telemetry | Confirmation result/latency, expiry, duplicates, Movement direction, occupancy freshness, and reservation-leak metrics and alerts exclude visitor data |

## Automated evidence

- Contract: `tests/contract/us6-confirmation.contract.spec.ts`
- State, idempotency, Movement, expiry, revocation, occupancy, audit, and outbox:
  `tests/integration/us6-confirmation-movement.integration.spec.ts`
- Concurrent/reordered/directional safety:
  `tests/security/us6-confirmation-concurrency.spec.ts`
- Scanner confirmation and recovery:
  `tests/e2e-scanner/us6-confirmation.spec.ts`
- PostgreSQL lock definitions:
  `apps/api/src/adapters/postgresql/confirmation-transaction.repository.ts`
- Timeout/release worker:
  `apps/workers/src/confirmations/confirmation-timeout.worker.ts`
- Telemetry: `packages/observability/src/us6-confirmation.ts`
- Database: migration journal contains `007-confirmations-movements:succeeded`
- Database schema: ConfirmationOpportunity, Confirmation, Movement, OpenEntry, and
  OccupancyProjection tables with 28 relevant primary, unique, scope/time,
  idempotency, correlation, freshness, and source-position indexes/constraints
- Immutability: database triggers reject update/delete for Confirmation and Movement
- Repository validation: `corepack pnpm validate:phase8` passed formatting, lint,
  typechecking, unit/contract/integration/security/architecture tests, scanner tests,
  desktop/mobile web E2E, accessibility, all builds, and generated OpenAPI consistency

## Acceptance result

ENTRY and EXIT each append one immutable Movement only after explicit, current,
scope-valid confirmation. Duplicate or concurrent submissions converge on one
logical result. DID_NOT_ENTER, CANCEL, expiry, Pass revocation, context change, and
direction conflict cannot create Movement. Occupancy changes only from confirmed
Movement evidence, and the scanner clears sensitive presentation state before
returning to Ready.

The repository Phase 8 validation command is `corepack pnpm validate:phase8`.

