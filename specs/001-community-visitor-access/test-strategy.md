# PassOS Release 1 Test Strategy

## Objectives

Testing must demonstrate tenant isolation, correct authority evaluation, safe credential concurrency, reliable online/offline evidence, auditable operations, bilingual accessibility, and deployable recovery. Tests are organized around user stories and requirements rather than implementation units alone.

## Test Layers

| Layer | Scope | Primary tooling | Required use |
|---|---|---|---|
| Static | Types, lint, dependency boundaries, schema compatibility, secrets, dependencies | TypeScript, ESLint, Nx rules, OpenAPI lint, SAST/SCA | Every change |
| Unit | Domain policies, state machines, value objects, reason codes, redaction | Vitest/Jest and property-based generators | Fast deterministic coverage |
| Component | Nest modules with real PostgreSQL/Redis/storage substitutes at process boundary | Testcontainers | Query isolation, migrations, outbox, transactions |
| Contract | OpenAPI request/response and provider adapter behavior | OpenAPI validators and provider fakes | Consumer/provider compatibility |
| Web E2E | Host, approver, administrator, auditor, support, visitor flows | Playwright | English/Arabic, RTL/LTR, keyboard, accessibility |
| Scanner E2E | Enrollment, shift, scan, confirmation, offline, recovery | React Native integration tests plus physical Android device farm | Camera/device lifecycle and adverse networks |
| Security | AuthN/Z, tenant isolation, replay, abuse, files, export, support | Automated negative suites plus focused penetration test | Release gate |
| Performance | Scan, invitation, reporting, synchronization, contention | k6 or equivalent | Approved OD-001 workloads only |
| Resilience/recovery | Dependency outage, retry, queue, Redis loss, backup restore | Controlled fault injection and restore rehearsals | OD-002 gate |
| UAT | All 14 user stories and measurable success criteria | Scripted pilot personas and evidence capture | Product release approval |

## Critical Decision Tables

Automated table-driven tests cover:

- Tenant + organization + site + access-point scope intersections.
- Permission + relationship + effective authority + purpose + time + step-up.
- Pass and credential lifecycle state against visit window, revocation, usage, direction, and restriction.
- ALLOW, DENY, REVIEW, WARNING, dependency failure, invalid configuration, and timeout outcomes.
- Entry, Exit, Did Not Enter, Cancel, duplicate, stale, and conflicting confirmations.
- Online, offline-enabled, offline-disabled, expired bundle, revoked device, stale bundle, and sync-conflict states.

## Release-Critical Suites

### Tenant isolation

Generate at least two tenants with overlapping human-readable identifiers. Exercise every list, detail, mutation, export, file, audit, report, support, cache, job, and offline synchronization route with mismatched context. Any cross-tenant disclosure or mutation fails the release.

### Credential concurrency and idempotency

Run simultaneous presentations at multiple access points for single-use and count-limited credentials. Inject duplicate HTTP requests, reordered confirmations, timeouts, worker retries, and connection loss after commit. Assert the allowed count, reservation cleanup, decision evidence, and Movement evidence remain correct.

### Offline operation

Test bundle signature and encryption failure, expiry boundaries, device copying, local clock changes, rollback, application restart, storage pressure, partial sync, repeated sync, server conflict, device revocation, and re-enrollment. Physical devices are required for final acceptance.

### Audit completeness

For each sensitive action, correlate API request, authorization decision, domain record, outbox event, worker result, and audit event. Verify append-only behavior and redaction. Acceptance sampling must satisfy SC-008.

### Accessibility and localization

Automated accessibility checks supplement, but do not replace, keyboard and screen-reader review. Every critical task runs in English LTR and Arabic RTL with translated reason codes, correct mixed-direction identifiers/timestamps, and no language fallback. Conformance evidence targets the approved WCAG 2.2 AA scope.

## Performance Qualification

No numeric SLA is inferred. Before load testing, Product, Engineering, and Operations approve OD-001 with named workloads, concurrency, data volume, device/network profile, percentile targets, error budget, warm/cold cache conditions, and observation window. The suite then includes:

- Online scan validation and confirmation under credential contention.
- Invitation creation, approval, credential issuance, and notification bursts.
- Offline batch synchronization after prolonged disconnection.
- Operational dashboards and bounded export generation.
- Tenant onboarding/configuration publication and worker backlog recovery.

Results include raw test definition, build/image digest, environment, dataset, traces, database/queue metrics, and variance across repeated runs.

## Recovery Qualification

OD-002 must approve RPO/RTO and backup/retention assumptions before production sign-off. Evidence includes a clean-environment database restore, object recovery, key/config restoration, queue/outbox recovery, application redeploy, integrity checks, and measured time/data loss. Redis loss must not lose authoritative business state.

## Test Data and Environments

- Use synthetic identities and credentials; production personal data is prohibited in test environments.
- Deterministic seed packs create tenant, organization, location, policy, pass, restriction, and movement scenarios.
- Clock, randomness, provider responses, and correlation IDs are controllable in automated suites.
- Staging mirrors production topology and security boundaries while using isolated keys, providers, and storage.
- Performance tests run in an isolated environment with production-representative topology and approved synthetic scale.

## CI Quality Gates

1. Pull request: format, lint, typecheck, unit, dependency boundaries, schema/OpenAPI checks, SAST/SCA, affected component tests.
2. Main branch: full component/contract suites, migrations from supported baseline, web E2E, container and SBOM checks.
3. Release candidate: scanner device suite, tenant/security suite, accessibility/localization review, performance qualification, restore rehearsal, UAT, and traceability evidence.
4. Production promotion: approved immutable artifact, change record, database compatibility, rollback/roll-forward plan, observability readiness, and no unresolved release-blocking defect.

## Defect Policy and Evidence

Critical defects block release. High-risk defects require documented disposition by the accountable security/product/operations owner; lower severities follow the approved release policy. Evidence is stored by release and linked from the traceability matrix: test definition, result, artifact digest, environment, approver, date, and any accepted exception.
