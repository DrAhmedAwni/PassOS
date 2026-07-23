# US5 Evidence — Scan and Receive an Access Decision

**Story**: US5  
**Phase**: 7  
**Recorded**: 2026-07-23  
**Status**: Passed

## Delivered controls

| Requirement | Evidence |
|---|---|
| Separate records | Every validation creates an immutable ScanAttempt and a governed AccessDecision with independent IDs; scanning creates no Movement |
| Complete outcomes | The central evaluator explicitly returns ALLOW, DENY, REVIEW, WARNING, or fail-secure ERROR with a safe ReasonCode |
| Complete policy input | Decision-table coverage includes credential, Pass, Identity, relationship, restriction, location, time, direction, device, operator, shift, usage, policy, and configuration state |
| Technical safety | Dependency/configuration failure, unreadable presentation, revoked device, unauthorized operator, and inactive shift return ERROR rather than a security decision |
| Usage concurrency | Credential-scoped locking and PostgreSQL `SELECT ... FOR UPDATE` serialize count-limit evaluation across API replicas |
| Reservation integrity | Only ALLOW and WARNING create one expiring usage reservation; DENY, REVIEW, and ERROR do not consume or reserve usage |
| Atomic evidence | Attempt, decision, optional reservation, audit evidence, outbox intent, and idempotency mapping form one transaction bundle |
| Secret handling | Raw presentations and device proofs are absent from attempts, decisions, audit evidence, outbox payloads, logs, and telemetry |
| Device route | `/v1/scans/validate` requires device proof and matching idempotency, enforces a 2 KiB request limit, validates direction/context, and returns the governed decision envelope |
| Scanner behavior | Camera permission, canonical QR parsing, 1.2-second debounce, evaluating/slow states, two bounded retries, and blocked recovery are explicit states |
| Decision UX | Outcomes have distinct icon, shape, color, sound, haptic, safe reason, and one primary action with English/Arabic and RTL/LTR parity |
| Minimum disclosure | Decision presentation exposes no visitor attributes |
| Database integrity | Immutable-record triggers, tenant constraints, correlation/scope/time/credential indexes, and mutable reservation lifecycle constraints are installed |
| Telemetry | Privacy-safe latency, outcome/reason, ERROR, device, policy-version, reservation, credential-abuse metrics, spans, logs, and alerts are defined |
| Operations | Operator scanning guidance and the credential-compromise containment/investigation/recovery runbook are published |

## Automated evidence

- Contract: `tests/contract/us5-scan-decision.contract.spec.ts`
- Decision table: `packages/domain/src/policy/access-evaluator.spec.ts` — 22 tests
- Concurrency/integrity: `tests/integration/us5-scan-concurrency.integration.spec.ts`
- Failure/security: `tests/security/us5-scan-failure.spec.ts`
- Scanner behavior/presentation: `tests/e2e-scanner/us5-scan.spec.ts` — 7 tests
- Field protocol: `tests/field/us5-scanner-field.md`
- Database: migration journal contains `006-scan-decisions:succeeded`
- Database schema: ScanAttempt, AccessDecision, and CredentialUsageReservation tables
  plus 17 primary, unique, scope/time, credential, reason, correlation, and active
  reservation indexes
- PostgreSQL concurrency primitive:
  `apps/api/src/adapters/postgresql/scan-decision.repository.ts`
- Audit/outbox evidence: integration tests prove one minimum-data audit event and outbox
  intent per transaction bundle and absence of raw presentations
- Telemetry: `packages/observability/src/us5-scanning.ts`
- Repository validation: `corepack pnpm validate:phase7` passed formatting, lint,
  typechecking, unit/contract/integration/security/architecture tests, scanner tests,
  desktop/mobile web E2E, accessibility, all builds, and generated OpenAPI consistency

## Field evidence boundary

The field protocol defines acceptance conditions for sunlight, low light, glare,
damaged QR, sustained throughput, slow networks, noisy environments, haptics with
gloves, Arabic/RTL, large text, screen readers, and representative older devices.
Physical-device execution remains a release-readiness activity under T232; Phase 7
delivers the executable scanner checks and controlled field procedure without claiming
unperformed physical observations.

## Acceptance result

Online validation now records a distinct attempt and governed decision. Duplicate
client attempts are idempotent, concurrent single-use scans yield only one eligible
reservation, technical inability remains ERROR, and scanning alone never creates a
Movement. The scanner communicates every outcome without relying on color and provides
one controlled next action.

The repository Phase 7 validation command is `corepack pnpm validate:phase7`.

