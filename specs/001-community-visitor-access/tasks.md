# Tasks: PassOS Release 1 — Community Visitor Access

**Input**: Design documents from `specs/001-community-visitor-access/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`,
`contracts/openapi.yaml`, `architecture.md`, `threat-model.md`, `test-strategy.md`,
`deployment.md`, and `traceability.md`

**Tests**: Tests are mandatory at every applicable level. Within each story phase,
write the listed tests first and verify that they fail for the expected reason before
implementing the corresponding behavior.

**Organization**: Tasks are grouped by user story. All fourteen stories are P1 in
the approved specification; the order below follows architectural dependency and
the plan's vertical slices.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: May proceed in parallel because it owns different files and has no
  dependency on another incomplete task in the same phase.
- **[Story]**: Maps the task to the authoritative user story in `spec.md`.
- Every checklist item names an exact implementation or evidence path.

---

## Phase 1: Setup — Engineering Foundation

**Purpose**: Establish the governed monorepo, local dependencies, build graph, test
tools, and immutable delivery baseline.

- [X] T001 Record the approved Node.js, pnpm, Nx, TypeScript, NestJS, React, React Native, PostgreSQL, and dependency patch set in `package.json`, `pnpm-workspace.yaml`, `.nvmrc`, and `docs/engineering/dependency-register.md`
- [X] T002 Initialize the Nx integrated workspace and root task graph in `nx.json`, `tsconfig.base.json`, and `package.json`
- [X] T003 [P] Configure formatting, linting, strict TypeScript, import boundaries, and prohibited deep imports in `eslint.config.mjs`, `.prettierrc.json`, and `tools/eslint/`
- [X] T004 [P] Scaffold `apps/api/`, `apps/workers/`, `apps/user-web/`, `apps/admin-web/`, `apps/platform-console/`, and `apps/scanner-app/` with build, test, and serve targets in each `project.json`
- [X] T005 [P] Scaffold shared libraries under `packages/domain/`, `packages/application/`, `packages/api-contracts/`, `packages/api-client/`, `packages/authorization/`, and `packages/configuration/`
- [X] T006 [P] Scaffold experience libraries under `packages/design-tokens/`, `packages/ui-web/`, `packages/localization/`, `packages/analytics/`, `packages/observability/`, and `packages/testing/`
- [X] T007 Configure local PostgreSQL, Redis, S3-compatible storage, mail catcher, and OIDC test issuer in `compose.yaml` and `infra/local/`
- [X] T008 Define validated environment variables and safe example values in `packages/configuration/src/environment.schema.ts`, `.env.example`, and `docs/engineering/configuration.md`
- [X] T009 [P] Configure Vitest, Jest, React Testing Library, Playwright, Detox, Testcontainers, axe, and k6 entry points in `vitest.workspace.ts`, `jest.config.ts`, `playwright.config.ts`, `.detoxrc.js`, and `tests/`
- [X] T010 [P] Configure OpenAPI linting, generation, and compatibility checks from `specs/001-community-visitor-access/contracts/openapi.yaml` in `packages/api-contracts/project.json` and `tools/openapi/`
- [X] T011 [P] Create synthetic seed conventions and two-tenant fixture builders in `packages/testing/src/fixtures/` and `tools/seeds/`
- [X] T012 [P] Configure structured build metadata, SBOM generation, secret scanning, SAST, SCA, container scanning, and signed-artifact placeholders in `.github/workflows/ci.yml` and `infra/supply-chain/`
- [X] T013 Configure affected-project CI stages for format, lint, typecheck, unit, contract, component, integration, E2E, security, and packaging in `.github/workflows/ci.yml`
- [X] T014 [P] Create container build definitions for API, workers, three web apps, and scanner build tooling in `infra/containers/`
- [X] T015 [P] Create Helm chart and environment overlay skeletons in `infra/helm/passos/` and `infra/environments/`
- [X] T016 [P] Add architecture-boundary tests for domain, application, adapter, and UI dependency rules in `tests/architecture/module-boundaries.spec.ts`
- [X] T017 Create developer bootstrap, validation, and troubleshooting scripts matching `quickstart.md` in `tools/dev/` and root `package.json`
- [X] T018 Document scaffold decisions, dependency owners, and local setup validation in `docs/engineering/getting-started.md` and `specs/001-community-visitor-access/adrs/README.md`

**Checkpoint**: A clean checkout installs deterministically, starts local dependencies,
builds every scaffolded application, and runs the empty quality pipeline.

---

## Phase 2: Foundational — Blocking Platform Controls

**Purpose**: Implement controls and shared primitives required by every story.

**⚠️ CRITICAL**: No user-story implementation begins until this phase passes its
tenant-isolation, authorization, migration, audit, and contract checkpoints.

- [X] T019 Create failing two-tenant repository, API, job, cache, file, report, export, and audit isolation tests in `tests/security/tenant-isolation.foundation.spec.ts`
- [X] T020 [P] Create failing authorization decision-table tests for permission, authority, relationship, entitlement, lifecycle, scope, purpose, and step-up in `packages/authorization/src/authorization.service.spec.ts`
- [X] T021 [P] Create failing envelope, stable error, correlation, idempotency, pagination, and language contract tests in `tests/contract/platform-envelope.contract.spec.ts`
- [X] T022 [P] Create failing audit completeness and telemetry redaction tests in `tests/security/audit-redaction.foundation.spec.ts`
- [X] T023 Implement canonical UUID, tenant/scope, lifecycle, version, time, actor, correlation, and classified-field value objects in `packages/domain/src/shared/`
- [X] T024 Implement tenant context resolution that treats headers as requested context rather than authority in `apps/api/src/platform/tenant-context/`
- [X] T025 Implement the central authorization context, policy decision, denial reasons, and enforcement guard in `packages/authorization/src/` and `apps/api/src/platform/authorization/`
- [X] T026 Implement entitlement evaluation as a separate input from permissions and authority in `packages/authorization/src/entitlement-evaluator.ts`
- [X] T027 Implement OIDC adapter ports, secure session validation, MFA/step-up claim handling, revocation, and logout hooks in `packages/application/src/authentication/` and `apps/api/src/adapters/identity/`
- [X] T028 Implement the `/v1` Fastify API boundary, approved envelopes, safe errors, correlation IDs, locale negotiation, request limits, and bounded timeouts in `apps/api/src/platform/http/`
- [X] T029 Implement PostgreSQL connection, transaction manager, tenant-aware repository base, optimistic concurrency, and explicit SQL execution ports in `apps/api/src/adapters/postgresql/`
- [X] T030 Implement the initial global schema conventions, migration journal, and reference-data seed migration in `apps/api/src/migrations/`
- [X] T031 Implement transactional audit-event and outbox writers that commit with governed mutations in `packages/application/src/audit/` and `packages/application/src/outbox/`
- [X] T032 Implement the BullMQ relay and idempotent worker base with bounded retry, dead-letter state, and tenant context in `apps/workers/src/platform/`
- [X] T033 Implement non-authoritative Redis adapters with environment/tenant namespaces, TTLs, fail-safe invalidation, and database-safe fallbacks in `apps/api/src/adapters/redis/`
- [X] T034 Implement S3-compatible object-storage ports with tenant-scoped opaque keys and server-authorized access in `packages/application/src/files/ports/` and `apps/api/src/adapters/storage/`
- [X] T035 Implement file metadata, quarantine, type/size validation, checksum, malware-scan state, and safe download authorization in `packages/domain/src/files/` and `packages/application/src/files/`
- [X] T036 Implement OpenTelemetry-compatible logs, metrics, traces, health/readiness, redaction, and correlation in `packages/observability/src/`, `apps/api/src/platform/telemetry/`, and `apps/workers/src/platform/telemetry/`
- [X] T037 Implement shared Arabic/English catalogs, structural direction, terminology, date/number/phone formatting, and missing-key checks in `packages/localization/src/`
- [X] T038 Implement design tokens, semantic status rules, theme security floors, and accessible web primitives in `packages/design-tokens/src/` and `packages/ui-web/src/`
- [X] T039 Implement generated API schemas/clients and persistence-model exclusion checks in `packages/api-contracts/src/` and `packages/api-client/src/`
- [X] T040 Implement shared synthetic personas, controlled clock/randomness, provider fakes, and tenant matrices in `packages/testing/src/`
- [X] T041 Make the foundational tenant-isolation, authorization, API-contract, audit, and redaction suites pass in `tests/security/`, `tests/contract/`, and `packages/authorization/src/`
- [X] T042 Document the migration, audit/outbox, authorization, redaction, and tenant-boundary implementation in `docs/architecture/foundation.md`
- [X] T043 Capture the foundational Constitution Check and requirement evidence in `specs/001-community-visitor-access/evidence/foundation.md`
- [X] T044 [P] Initiate the qualified OD-001 decision process and record approved workload, latency, throughput, concurrency, dataset, device/network, error-budget, and capacity targets in `specs/001-community-visitor-access/decisions/OD-001-performance.md`
- [X] T045 [P] Initiate the qualified OD-002 decision process and record approved availability, RPO, RTO, backup frequency/retention, DR topology, degraded scanner, and exercise targets in `specs/001-community-visitor-access/decisions/OD-002-recovery.md`
- [X] T046 [P] Initiate the Privacy Owner OD-003 decision process and record purpose-specific classification, minimization, retention, deletion/anonymization, legal-hold, export, queue, audit, and incident schedules in `specs/001-community-visitor-access/decisions/OD-003-privacy.md`

**Checkpoint**: Foundation ready. Cross-tenant access defaults to denial, authorization
uses all required inputs, authoritative changes are transactional and audited, and
shared API/UX/telemetry contracts are enforced.

---

## Phase 3: User Story 1 — Configure a Pilot Organization (Priority: P1) 🎯 MVP

**Goal**: Configure an isolated tenant/organization through UAT readiness using
versioned locations, relationships, policies, modules, and evidence.

**Independent Test**: Provision one entitled synthetic tenant, configure its
organization/site/access points and required evidence, publish a valid version, and
prove every omitted readiness requirement and cross-tenant edit blocks go-live.

### Tests for User Story 1

- [X] T047 [P] [US1] Write contract tests for tenant, organization, site, access-point, configuration version, simulation, publication, and readiness routes in `tests/contract/us1-configuration.contract.spec.ts`
- [X] T048 [P] [US1] Write integration tests for configuration inheritance, immutable publication, rollback-as-new-version, optimistic concurrency, and security floors in `tests/integration/us1-configuration.integration.spec.ts`
- [X] T049 [P] [US1] Write English/Arabic, RTL, keyboard, focus, screen-reader, and all-state Admin Web tests in `tests/e2e-web/us1-organization-setup.spec.ts` and `tests/accessibility/us1-organization-setup.spec.ts`
- [X] T050 [P] [US1] Write tenant-context-switch and cross-tenant configuration mutation tests in `tests/security/us1-configuration-isolation.spec.ts`

### Implementation for User Story 1

- [X] T051 [P] [US1] Implement Tenant, Organization, Site, Zone, AccessPoint, Unit, Household, readiness, and lifecycle domain models in `packages/domain/src/tenancy/`, `packages/domain/src/locations/`, and `packages/domain/src/relationships/resources/`
- [X] T052 [P] [US1] Implement ConfigurationSchema, ConfigurationVersion, AccessPolicy, PolicyVersion, and ReasonCode models in `packages/domain/src/configuration/` and `packages/domain/src/policy/`
- [X] T053 [US1] Add tenant/location/configuration tables, composite tenant constraints, indexes, and seed schemas in `apps/api/src/migrations/002-tenancy-locations-configuration.ts`
- [X] T054 [US1] Implement tenant, organization, location, configuration resolution, validation, simulation, approval, publication, rollback, and readiness use cases in `packages/application/src/tenancy/`, `packages/application/src/locations/`, and `packages/application/src/configuration/`
- [X] T055 [US1] Implement the US1 `/v1` routes from the OpenAPI baseline in `apps/api/src/modules/tenancy/`, `apps/api/src/modules/locations/`, and `apps/api/src/modules/configuration/`
- [X] T056 [US1] Build the guided organization setup, context banner, diff/simulation, publication, blocker, and readiness screens in `apps/admin-web/src/features/organization-setup/`
- [X] T057 [US1] Add configuration publication/readiness audit events, analytics, traces, metrics, and alerts in `packages/analytics/src/us1-configuration.ts` and `packages/observability/src/us1-configuration.ts`
- [X] T058 [US1] Make all US1 tests pass and record readiness, tenancy, localization, accessibility, and audit evidence in `specs/001-community-visitor-access/evidence/us1.md`

**Checkpoint**: User Story 1 is independently demonstrable as the first MVP increment.

---

## Phase 4: User Story 2 — Create an Accountless Visitor Invitation (Priority: P1)

**Goal**: Let an eligible host create one traceable invitation without requiring a
visitor Account.

**Independent Test**: Complete Who → When → Where → Details → Review → Send with an
accountless visitor, then prove expired relationship, entitlement, restriction,
invalid scope, and notification retry behave safely without duplication.

### Tests for User Story 2

- [X] T059 [P] [US2] Write contract tests for identity, relationship, invitation creation/submission, idempotency, and validation errors in `tests/contract/us2-invitation.contract.spec.ts`
- [X] T060 [P] [US2] Write domain and integration tests for accountless Identity, host eligibility revalidation, invitation lifecycle, approval routing, allowance, and duplicate submission in `tests/integration/us2-invitation.integration.spec.ts`
- [X] T061 [P] [US2] Write host flow usability, Arabic/English, RTL, accessibility, privacy, and recovery-state E2E tests in `tests/e2e-web/us2-invitation.spec.ts` and `tests/accessibility/us2-invitation.spec.ts`
- [X] T062 [P] [US2] Write cross-tenant host/visitor search and sensitive-restriction disclosure tests in `tests/security/us2-invitation-isolation.spec.ts`

### Implementation for User Story 2

- [X] T063 [P] [US2] Implement Account, Identity, IdentityAccountLink, RelationshipType, Relationship, and merge-lineage models in `packages/domain/src/identity/` and `packages/domain/src/relationships/`
- [X] T064 [P] [US2] Implement Invitation and host-allowance lifecycle models in `packages/domain/src/invitations/`
- [X] T065 [US2] Add identity, relationship, invitation, and host-allowance tables and tenant-safe indexes in `apps/api/src/migrations/003-identity-invitations.ts`
- [X] T066 [US2] Implement accountless identity capture/revalidation, host eligibility, invitation draft/submit, approval routing, and idempotency use cases in `packages/application/src/identity/` and `packages/application/src/invitations/`
- [X] T067 [US2] Implement identity, relationship, and invitation routes in `apps/api/src/modules/identity/` and `apps/api/src/modules/invitations/`
- [X] T068 [US2] Build the host invitation wizard, review, blocker, retry, and safe recovery states in `apps/user-web/src/features/invitations/`
- [X] T069 [US2] Make all US2 tests pass and record traceability, privacy, audit, localization, and usability evidence in `specs/001-community-visitor-access/evidence/us2.md`

**Checkpoint**: User Story 2 works with provider delivery disabled or failing because
the invitation remains authoritative and visible in product.

---

## Phase 5: User Story 3 — Approve or Reject an Invitation (Priority: P1)

**Goal**: Let an authorized approver approve, reject, or request a permitted change
with minimum disclosure and immutable decision evidence.

**Independent Test**: Exercise approval, rejection, requested change, expired window,
revoked authority, missing approver, and cross-scope queue access.

### Tests for User Story 3

- [x] T070 [P] [US3] Write approval queue and decision contract tests in `tests/contract/us3-approval.contract.spec.ts`
- [x] T071 [P] [US3] Write approval policy, expiry, delegation/escalation, step-up, idempotency, and immutable decision integration tests in `tests/integration/us3-approval.integration.spec.ts`
- [x] T072 [P] [US3] Write approver privacy, tenant/scope, revoked-session, and unrelated-record denial tests in `tests/security/us3-approval-authorization.spec.ts`
- [x] T073 [P] [US3] Write accessible Arabic/English queue, review, decision, empty, expiry, and recovery E2E tests in `tests/e2e-web/us3-approval.spec.ts`

### Implementation for User Story 3

- [x] T074 [P] [US3] Implement ApprovalRequest and immutable ApprovalDecision domain models in `packages/domain/src/approvals/`
- [x] T075 [US3] Add approval request/decision schema, constraints, scope indexes, and audit relationships in `apps/api/src/migrations/004-approvals.ts`
- [x] T076 [US3] Implement approval assignment, queue filtering, decision, expiry, escalation, step-up, and lifecycle orchestration in `packages/application/src/approvals/`
- [x] T077 [US3] Implement approval queue and decision routes in `apps/api/src/modules/approvals/`
- [x] T078 [US3] Build the minimum-data approval queue, review, decision, escalation, and recovery experience in `apps/user-web/src/features/approvals/` and `apps/admin-web/src/features/approvals/`
- [x] T079 [US3] Make all US3 tests pass and record authority, privacy, lifecycle, and audit evidence in `specs/001-community-visitor-access/evidence/us3.md`

**Checkpoint**: Approval decisions are immutable, scoped, and cannot silently issue
a usable Pass outside the approved visit window.

---

## Phase 6: User Story 4 — Issue, Deliver, and Present a Pass (Priority: P1)

**Goal**: Issue a Pass and separate opaque QR Credential, deliver a secure accountless
link, and present every lifecycle state safely in English and Arabic.

**Independent Test**: Issue and open a valid pass on representative devices, switch
language without state loss, and verify pending, future, expired, revoked, used,
invalid, unavailable, and failed-delivery recovery states.

### Tests for User Story 4

- [x] T080 [P] [US4] Write pass, credential issuance, replacement, and public-link contract tests in `tests/contract/us4-pass-credential.contract.spec.ts`
- [x] T081 [P] [US4] Write Pass/Credential lifecycle separation, opaque token digest, rotation, revocation, expiry, and minimum-data integration tests in `tests/integration/us4-pass-credential.integration.spec.ts`
- [x] T082 [P] [US4] Write token enumeration, link expiry, rate-limit, redaction, caching, and credential-log leakage security tests in `tests/security/us4-public-pass.spec.ts`
- [x] T083 [P] [US4] Write accountless visitor usability, Arabic/English RTL, accessibility, QR contrast/size/print, old-device, and all-state E2E tests in `tests/e2e-web/us4-public-pass.spec.ts` and `tests/accessibility/us4-public-pass.spec.ts`
- [x] T084 [P] [US4] Record Security approval of the online credential entropy, digest, encoding, and key-rotation profile in `specs/001-community-visitor-access/adrs/008-credential-and-scan.md`

### Implementation for User Story 4

- [x] T085 [P] [US4] Implement Pass, QrCredential, public link, acknowledgment, and lineage models in `packages/domain/src/passes/` and `packages/domain/src/credentials/`
- [x] T086 [US4] Add pass, credential, public-link, acknowledgment, and lookup-digest schema and indexes in `apps/api/src/migrations/005-passes-credentials.ts`
- [x] T087 [US4] Implement pass issuance, credential generation/digest, rotation, revocation, rendering payload, and secure public-link use cases in `packages/application/src/passes/` and `packages/application/src/credentials/`
- [x] T088 [US4] Implement pass, credential, and accountless public-link routes with abuse controls in `apps/api/src/modules/passes/` and `apps/api/src/modules/public-pass/`
- [x] T089 [US4] Implement outbox-backed bilingual notification intents, templates, adapters, bounded retries, and duplicate protection in `packages/application/src/notifications/`, `apps/workers/src/notifications/`, and `packages/localization/src/notifications/`
- [x] T090 [US4] Build the visitor completion, lifecycle status, instructions, acknowledgment, fullscreen QR, print/save, and recovery experience in `apps/user-web/src/features/public-pass/`
- [x] T091 [US4] Add pass issuance, public-link abuse, credential lifecycle, delivery, and presentation telemetry in `packages/observability/src/us4-pass.ts`
- [x] T092 [US4] Make all US4 tests pass and record security, privacy, QR, localization, accessibility, and delivery evidence in `specs/001-community-visitor-access/evidence/us4.md`

**Checkpoint**: Accountless visitors can securely present a separate credential, and
no unusable Pass state exposes a usable QR.

---

## Phase 7: User Story 5 — Scan and Evaluate a Credential (Priority: P1)

**Goal**: Capture a presentation and produce an explainable, fail-secure Access
Decision without treating the Scan Attempt as Decision or Movement.

**Independent Test**: Exercise ALLOW, DENY, REVIEW, WARNING, ERROR, every major denial
reason, unreadable input, dependency failure, revoked device, and unauthorized
operator while proving no Movement is created.

### Tests for User Story 5

- [x] T093 [P] [US5] Write scan-validation and governed Decision envelope contract tests in `tests/contract/us5-scan-decision.contract.spec.ts`
- [x] T094 [P] [US5] Write policy decision-table tests for credential, Pass, Identity, relationship, restriction, location, time, direction, device, operator, usage, and configuration inputs in `packages/domain/src/policy/access-evaluator.spec.ts`
- [x] T095 [P] [US5] Write PostgreSQL transaction, row-lock, usage-reservation, duplicate presentation, and concurrent single-use/count-limit tests in `tests/integration/us5-scan-concurrency.integration.spec.ts`
- [x] T096 [P] [US5] Write dependency timeout, invalid configuration, unknown/unreadable QR, revoked device, unauthorized operator, and fail-secure tests in `tests/security/us5-scan-failure.spec.ts`
- [x] T097 [P] [US5] Write scanner component and physical-device tests for outcome semantics, bounded evaluating/slow states, camera permission, damaged QR, sunlight, low light, glare, throughput, sound, haptics, Arabic/RTL, and accessibility in `tests/e2e-scanner/us5-scan.spec.ts` and `tests/field/us5-scanner-field.md`

### Implementation for User Story 5

- [x] T098 [P] [US5] Implement ScanAttempt, AccessDecision, ReasonCode evaluation result, and CredentialUsageReservation models in `packages/domain/src/scanning/` and `packages/domain/src/policy/`
- [x] T099 [US5] Add immutable scan-attempt/decision and mutable reservation schema, constraints, credential lookup, scope/time, and correlation indexes in `apps/api/src/migrations/006-scan-decisions.ts`
- [x] T100 [US5] Implement the central access evaluator with explicit ALLOW, DENY, REVIEW, WARNING, and ERROR results in `packages/domain/src/policy/access-evaluator.ts`
- [x] T101 [US5] Implement the atomic scan orchestration transaction with device/operator/shift validation, credential locking, policy/config versions, reservation, audit, and outbox in `packages/application/src/scanning/validate-presentation.use-case.ts`
- [x] T102 [US5] Implement the device-authenticated `/v1/scans/validate` route, idempotency, timeouts, limits, and response mapping in `apps/api/src/modules/scanning/`
- [x] T103 [US5] Implement scanner camera capture, debounce, QR parsing, network request, controlled retry, and error state machine in `apps/scanner-app/src/features/scanning/`
- [x] T104 [US5] Implement distinct ALLOW/DENY/REVIEW/WARNING/ERROR result presentation with safe reasons, next actions, sound, haptics, shapes, and minimum visitor data in `apps/scanner-app/src/features/decisions/`
- [x] T105 [US5] Add scan latency, outcome/reason, error, device, policy version, reservation, and credential-abuse telemetry without raw presentations in `packages/observability/src/us5-scanning.ts`
- [x] T106 [US5] Add scanner operator guidance and credential-compromise response documentation in `docs/operations/scanning.md` and `docs/runbooks/credential-compromise.md`
- [x] T107 [US5] Make all US5 tests pass and record decision-table, concurrency, field, security, audit, and telemetry evidence in `specs/001-community-visitor-access/evidence/us5.md`

**Checkpoint**: Scanning always records a distinct attempt and governed decision;
technical inability remains ERROR and never creates a security outcome or Movement.

---

## Phase 8: User Story 6 — Confirm Entry or Exit (Priority: P1)

**Goal**: Convert a current ALLOW decision into exactly one explicit Entry or Exit
Movement, or record Did Not Enter/Cancel without Movement.

**Independent Test**: Confirm Entry and Exit, repeat and reorder submissions, expire
the opportunity, revoke the Pass between scan and confirmation, and exercise
wrong-direction recovery.

### Tests for User Story 6

- [x] T108 [P] [US6] Write confirmation contract tests for Entry, Exit, Did Not Enter, Cancel, duplicate, stale, and conflict responses in `tests/contract/us6-confirmation.contract.spec.ts`
- [x] T109 [P] [US6] Write confirmation state-machine, idempotency, reservation release, intervening revocation, immutable Movement, and occupancy integration tests in `tests/integration/us6-confirmation-movement.integration.spec.ts`
- [x] T110 [P] [US6] Write concurrent/reordered confirmation and duplicate Movement prevention tests in `tests/security/us6-confirmation-concurrency.spec.ts`
- [x] T111 [P] [US6] Write scanner direction/consequence, timeout, reauthentication, recovery, data-clear, Arabic/RTL, and accessibility tests in `tests/e2e-scanner/us6-confirmation.spec.ts`

### Implementation for User Story 6

- [x] T112 [P] [US6] Implement ConfirmationOpportunity, Confirmation, Movement, OpenEntry, and OccupancyProjection models in `packages/domain/src/confirmations/`, `packages/domain/src/movements/`, and `packages/domain/src/occupancy/`
- [x] T113 [US6] Add confirmation, immutable Movement, occupancy projection, idempotency, reservation, and directional constraints in `apps/api/src/migrations/007-confirmations-movements.ts`
- [x] T114 [US6] Implement the atomic confirmation transaction, context revalidation, reservation completion/release, immutable Movement append, and projection update in `packages/application/src/confirmations/confirm-decision.use-case.ts`
- [x] T115 [US6] Implement confirmation timeout/release worker and stale-opportunity monitoring in `apps/workers/src/confirmations/`
- [x] T116 [US6] Implement confirmation and Movement query routes in `apps/api/src/modules/confirmations/` and `apps/api/src/modules/movements/`
- [x] T117 [US6] Implement scanner confirmation, consequence preview, timeout, retry, controlled reauthentication, success, and Ready reset states in `apps/scanner-app/src/features/confirmation/`
- [x] T118 [US6] Add confirmation expiry, duplicate, Movement, occupancy freshness, and reservation-leak telemetry in `packages/observability/src/us6-confirmation.ts`
- [x] T119 [US6] Make all US6 tests pass and record idempotency, concurrency, Movement, occupancy, scanner UX, and audit evidence in `specs/001-community-visitor-access/evidence/us6.md`

**Checkpoint**: Only explicit confirmation creates immutable Movement; repeated
requests never duplicate physical evidence.

---

## Phase 9: User Story 7 — Operate with Weak or No Network (Priority: P1, Conditional)

**Goal**: Continue explicitly approved low-risk validation using a device-bound,
signed, encrypted, expiring bundle and durable local evidence.

**Independent Test**: Complete an approved offline shift through disconnect, restart,
bundle expiry, queued confirmation, reconnect, duplicate batch, server conflict,
device revocation, and reconciliation while proving offline-disabled/high-risk flows
cannot accept.

### Tests for User Story 7

- [x] T120 [P] [US7] Record Security approval of the offline signature, encryption, key storage, bundle scope, expiry, revocation ceiling, and clock profile in `specs/001-community-visitor-access/adrs/009-offline-scanner.md`
- [x] T121 [P] [US7] Write offline bundle download and synchronization contract tests in `tests/contract/us7-offline.contract.spec.ts`
- [x] T122 [P] [US7] Write bundle generation, signing, encryption metadata, device scope, expiry, version, revocation, and minimum-data integration tests in `tests/integration/us7-offline-bundle.integration.spec.ts`
- [x] T123 [P] [US7] Write tamper, copied-device, rollback, clock-skew, stale, expired, revoked-device, high-risk, and offline-disabled security tests in `tests/security/us7-offline-bundle.spec.ts`
- [x] T124 [P] [US7] Write scanner encrypted-store, crash/restart, storage-pressure, queue ordering, partial/duplicate sync, conflict, and quarantine E2E tests in `tests/e2e-scanner/us7-offline.spec.ts`
- [x] T125 [P] [US7] Write weak-network, prolonged-disconnect, battery, old-device, shift-expiry, and operator-recognition field tests in `tests/field/us7-offline-field.md`

### Implementation for User Story 7

- [x] T126 [P] [US7] Implement OfflineBundle, SyncSession, SyncReceipt, and SyncConflict server models in `packages/domain/src/offline/`
- [x] T127 [P] [US7] Implement OfflineLocalEvent, bundle metadata, queue state, and monotonic evidence models in `apps/scanner-app/src/offline/domain/`
- [x] T128 [US7] Add offline bundle, sync session/receipt/conflict, idempotency, and revocation schema in `apps/api/src/migrations/008-offline-sync.ts`
- [x] T129 [US7] Implement minimum-data bundle projection, signing, generation, publication, expiry, revocation, and device-scope use cases in `packages/application/src/offline/bundles/` and `apps/workers/src/offline-bundles/`
- [x] T130 [US7] Implement encrypted SQLite storage, Android Keystore integration, rollback detection, bundle validation, and durable append queue in `apps/scanner-app/src/offline/storage/` and `apps/scanner-app/android/`
- [x] T131 [US7] Implement offline policy evaluation, visible OFFLINE semantics, local decision/confirmation creation, queue health, and fail-closed blockers in `apps/scanner-app/src/offline/evaluation/`
- [x] T132 [US7] Implement bundle download and idempotent batch synchronization routes with server conflict preservation in `apps/api/src/modules/offline/`
- [x] T133 [US7] Implement reconnect synchronization, acknowledgement watermark, retry/backoff, conflict display, and quarantine handling in `apps/scanner-app/src/offline/sync/`
- [x] T134 [US7] Add bundle age, expiry, queue depth, conflict, clock, revoked-device contact, and sync-backlog telemetry and runbooks in `packages/observability/src/us7-offline.ts` and `docs/runbooks/offline-scanning.md`
- [ ] T135 [US7] Make all US7 tests pass and record crypto approval, physical-device, tamper, restart, sync, conflict, accessibility, and audit evidence in `specs/001-community-visitor-access/evidence/us7.md`

**Checkpoint**: Offline remains disabled by default; enabling it requires the recorded
security approval and complete US7 acceptance evidence.

---

## Phase 10: User Story 8 — Reconcile Movement Evidence (Priority: P1)

**Goal**: Detect and resolve evidence discrepancies by appending governed corrections
without rewriting original attempts, decisions, confirmations, or Movements.

**Independent Test**: Resolve missing exit, exit without entry, late offline sync,
duplicate acceptance, clock, capacity, occupancy, timeout, and manual correction
cases and verify derived reports update with freshness/confidence.

### Tests for User Story 8

- [x] T136 [P] [US8] Write reconciliation list and correction contract tests in `tests/contract/us8-reconciliation.contract.spec.ts`
- [x] T137 [P] [US8] Write discrepancy detection, immutable correction, occupancy rebuild, approval, idempotency, and source-preservation integration tests in `tests/integration/us8-reconciliation.integration.spec.ts`
- [x] T138 [P] [US8] Write site-scope, step-up, sensitive evidence, stale context, and cross-tenant denial tests in `tests/security/us8-reconciliation-authorization.spec.ts`
- [x] T139 [P] [US8] Write accessible reconciliation queue, evidence timeline, impact preview, decision, escalation, empty, stale, and conflict E2E tests in `tests/e2e-web/us8-reconciliation.spec.ts`

### Implementation for User Story 8

- [x] T140 [P] [US8] Implement ReconciliationCase and immutable Correction models and discrepancy taxonomy in `packages/domain/src/reconciliation/`
- [x] T141 [US8] Add reconciliation, correction, detection cursor, evidence links, and scope indexes in `apps/api/src/migrations/009-reconciliation.ts`
- [x] T142 [US8] Implement discrepancy detectors and resumable tenant-bounded reconciliation jobs in `apps/workers/src/reconciliation/`
- [x] T143 [US8] Implement evidence review, impact preview, authority/approval, correction append, and occupancy/report rebuild use cases in `packages/application/src/reconciliation/`
- [x] T144 [US8] Implement reconciliation queue and correction routes in `apps/api/src/modules/reconciliation/`
- [x] T145 [US8] Build the reconciliation queue, immutable timeline, impact preview, correction, escalation, freshness, and confidence screens in `apps/admin-web/src/features/reconciliation/`
- [x] T146 [US8] Add discrepancy backlog, age, correction, conflict, occupancy rebuild, and evidence-integrity telemetry in `packages/observability/src/us8-reconciliation.ts`
- [x] T147 [US8] Make all US8 tests pass and record discrepancy, immutability, authorization, reporting-impact, and audit evidence in `specs/001-community-visitor-access/evidence/us8.md`

**Checkpoint**: Reconciliation changes derived truth only through appended, authorized,
audited evidence.

---

## Phase 11: User Story 9 — Revoke or Reschedule a Pass (Priority: P1)

**Goal**: Let authorized hosts/administrators change or end future access while
rotating credentials and preserving lifecycle history.

**Independent Test**: Reschedule and revoke passes across reapproval-required,
delivery-failure, already-used, intervening scan, and out-of-scope cases.

### Tests for User Story 9

- [x] T148 [P] [US9] Write pass reschedule, revoke, reissue, and optimistic-concurrency contract tests in `tests/contract/us9-pass-change.contract.spec.ts`
- [x] T149 [P] [US9] Write lifecycle, reapproval, credential rotation/revocation, old-token denial, notification isolation, and history integration tests in `tests/integration/us9-pass-change.integration.spec.ts`
- [x] T150 [P] [US9] Write host/admin scope, high-risk step-up, cross-tenant, and intervening scan race tests in `tests/security/us9-pass-change.spec.ts`
- [x] T151 [P] [US9] Write impact preview, reason, destructive confirmation, delivery failure, Arabic/RTL, and accessibility E2E tests in `tests/e2e-web/us9-pass-change.spec.ts`

### Implementation for User Story 9

- [x] T152 [US9] Extend Pass and QrCredential transition rules and reapproval lineage in `packages/domain/src/passes/pass.ts` and `packages/domain/src/credentials/qr-credential.ts`
- [x] T153 [US9] Add reschedule/reissue lineage, lifecycle transition, and credential invalidation migration changes in `apps/api/src/migrations/010-pass-changes.ts`
- [x] T154 [US9] Implement impact preview, host/admin authorization, reschedule, revoke, reapproval, atomic credential rotation, and notification intent use cases in `packages/application/src/passes/change-pass.use-case.ts`
- [x] T155 [US9] Implement pass reschedule/revoke/reissue routes in `apps/api/src/modules/passes/`
- [x] T156 [US9] Build host/admin change preview, reason, approval, confirmation, delivery-status, and recovery experiences in `apps/user-web/src/features/pass-management/` and `apps/admin-web/src/features/pass-management/`
- [x] T157 [US9] Make all US9 tests pass and record lifecycle, race, credential invalidation, authorization, notification, and audit evidence in `specs/001-community-visitor-access/evidence/us9.md`

**Checkpoint**: Old credentials cannot remain usable after an effective revoke or
reapproval-triggering reschedule.

---

## Phase 12: User Story 10 — Enroll and Revoke a Scanner Device (Priority: P1)

**Goal**: Enroll, approve, scope, monitor, update-block, and remotely revoke scanner
devices using separate device identity.

**Independent Test**: Approve one enrollment, reject/expire another, change scope,
enforce a critical update, revoke an active device, and prove the next scan stops
without losing its local queue.

### Tests for User Story 10

- [x] T158 [P] [US10] Write enrollment request/decision and device revocation contract tests in `tests/contract/us10-device-enrollment.contract.spec.ts`
- [x] T159 [P] [US10] Write enrollment expiry, proof-of-possession, duplicate device, scoped assignment, health/update state, and revocation integration tests in `tests/integration/us10-device-enrollment.integration.spec.ts`
- [x] T160 [P] [US10] Write stolen-secret, replayed enrollment, unauthorized admin, cross-site, revoked-proof, and device-credential rotation security tests in `tests/security/us10-device-identity.spec.ts`
- [x] T161 [P] [US10] Write scanner pending/rejected/approved/update-blocked/revoked states and Admin Web device-management E2E tests in `tests/e2e-scanner/us10-enrollment.spec.ts` and `tests/e2e-web/us10-device-admin.spec.ts`

### Implementation for User Story 10

- [x] T162 [P] [US10] Implement ScannerDevice and DeviceEnrollment lifecycle, public-key identity, assignment, integrity, health, update, and offline-eligibility models in `packages/domain/src/scanner-devices/`
- [x] T163 [US10] Add scanner-device/enrollment schema, proof digest, lifecycle, scope, and last-seen indexes in `apps/api/src/migrations/011-scanner-devices.ts`
- [x] T164 [US10] Implement short-lived enrollment issuance, proof-of-possession, approval/rejection, assignment, credential rotation, health, update policy, and revocation use cases in `packages/application/src/scanner-devices/`
- [x] T165 [US10] Implement enrollment/decision/revocation routes and device-proof verification in `apps/api/src/modules/scanner-devices/`
- [x] T166 [US10] Build Scanner enrollment/revocation/update states in `apps/scanner-app/src/features/enrollment/` and Admin device inventory/approval/health screens in `apps/admin-web/src/features/scanner-devices/`
- [x] T167 [US10] Add device enrollment, proof failure, health, update, last-seen, revocation, and compromised-device telemetry/runbook in `packages/observability/src/us10-devices.ts` and `docs/runbooks/device-compromise.md`
- [x] T168 [US10] Make all US10 tests pass and record device identity, enrollment, scope, revocation, queue-safety, and audit evidence in `specs/001-community-visitor-access/evidence/us10.md`

**Checkpoint**: A device credential alone never grants operator authority, and a
revoked device cannot perform another scan.

---

## Phase 13: User Story 11 — Start, Handoff, and End an Operator Shift (Priority: P1)

**Goal**: Bind scanner operations to the authenticated person, device, place,
direction, time, network state, bundle state, and queue state.

**Independent Test**: Complete normal start/end, valid and unauthorized handoff,
session expiry during scan, supervised force-close, and unresolved queue/incident
preservation.

### Tests for User Story 11

- [x] T169 [P] [US11] Write shift start, handoff, end, and device-proof contract tests in `tests/contract/us11-operator-shift.contract.spec.ts`
- [x] T170 [P] [US11] Write assignment, exact scope, distinct receiving operator, session expiry, handoff continuity, force-close, and summary integration tests in `tests/integration/us11-operator-shift.integration.spec.ts`
- [x] T171 [P] [US11] Write operator/device identity separation, expired assignment, wrong access point/direction, and unauthorized force-close security tests in `tests/security/us11-shift-authorization.spec.ts`
- [x] T172 [P] [US11] Write scanner start/handoff/end, blockers, reauthentication, unresolved evidence, Arabic/RTL, accessibility, and physical-device tests in `tests/e2e-scanner/us11-shift.spec.ts`

### Implementation for User Story 11

- [x] T173 [P] [US11] Implement ScannerOperatorAssignment and OperatorShift lifecycle, context, handoff, force-close, and summary models in `packages/domain/src/operator-shifts/`
- [x] T174 [US11] Add operator-assignment and shift schema, one-active-shift constraints, scope, time, device, and operator indexes in `apps/api/src/migrations/012-operator-shifts.ts`
- [x] T175 [US11] Implement start, reauthenticate, handoff, end, force-close, session-expiry, and evidence-preservation use cases in `packages/application/src/operator-shifts/`
- [x] T176 [US11] Implement operator shift routes and scan/confirmation shift-context enforcement in `apps/api/src/modules/operator-shifts/` and `apps/api/src/modules/scanning/shift-context.guard.ts`
- [x] T177 [US11] Build scanner login, readiness checklist, start, handoff, expiry, force-close, end-summary, and unresolved-evidence experiences in `apps/scanner-app/src/features/shifts/`
- [x] T178 [US11] Add shift coverage, handoff, force-close, expired session, queue/incidents, and assignment telemetry in `packages/observability/src/us11-shifts.ts`
- [x] T179 [US11] Make all US11 tests pass and record identity separation, scope, handoff, recovery, field UX, and audit evidence in `specs/001-community-visitor-access/evidence/us11.md`

**Checkpoint**: Every scanner action is attributable to an active device/operator
shift and exact operating context.

---

## Phase 14: User Story 12 — Handle Review, Warning, Override, and Incident (Priority: P1)

**Goal**: Resolve approved exceptions and capture incidents without informal bypass,
excessive disclosure, or hidden authority.

**Independent Test**: Exercise Review with/without a supervisor, Warning
acknowledgment, allowed/prohibited/time-bounded override, sensitive restriction, and
rapid incident capture/return to Ready.

### Tests for User Story 12

- [x] T180 [P] [US12] Write restriction, review outcome, override, and incident contract tests in `tests/contract/us12-exceptions.contract.spec.ts`
- [x] T181 [P] [US12] Write restriction precedence/disclosure, review queue, warning acknowledgment, override expiry/approval, incident evidence, and immutable history integration tests in `tests/integration/us12-exceptions.integration.spec.ts`
- [x] T182 [P] [US12] Write least-privilege, sensitive-field masking, supervisor absence, prohibited override, cross-tenant, and step-up security tests in `tests/security/us12-exceptions-authorization.spec.ts`
- [x] T183 [P] [US12] Write scanner and Admin Web Review/WARNING/override/incident all-state, Arabic/RTL, accessibility, and rapid-return E2E tests in `tests/e2e-scanner/us12-exceptions.spec.ts` and `tests/e2e-web/us12-review.spec.ts`

### Implementation for User Story 12

- [x] T184 [P] [US12] Implement Restriction, ReviewCase, WarningAcknowledgment, OverrideDecision, Incident, and IncidentEvidence models in `packages/domain/src/restrictions/`, `packages/domain/src/reviews/`, and `packages/domain/src/incidents/`
- [x] T185 [US12] Add restriction/review/override/incident schema, disclosure, effective-time, evidence, and queue indexes in `apps/api/src/migrations/013-restrictions-reviews-incidents.ts`
- [x] T186 [US12] Implement restriction evaluation, safe disclosure, warning acknowledgment, review routing/outcome, scoped override, incident capture, and escalation use cases in `packages/application/src/exceptions/`
- [x] T187 [US12] Implement restriction, review, override, and incident routes in `apps/api/src/modules/exceptions/`
- [x] T188 [US12] Build scanner Warning/Review/escalation/incident flows in `apps/scanner-app/src/features/exceptions/`
- [x] T189 [US12] Build supervisor restriction/review/override/incident queue, evidence, authority, reason, impact, approval, and expiry screens in `apps/admin-web/src/features/exceptions/`
- [x] T190 [US12] Add review wait, warning, override, disclosure, incident, supervisor availability, and escalation telemetry/runbooks in `packages/observability/src/us12-exceptions.ts` and `docs/runbooks/access-exceptions.md`
- [x] T191 [US12] Make all US12 tests pass and record least-privilege, disclosure, override, incident, scanner recovery, and audit evidence in `specs/001-community-visitor-access/evidence/us12.md`

**Checkpoint**: No unavailable supervisor or technical failure becomes an implicit
Allow; exceptions remain explicit, scoped, reasoned, and audited.

---

## Phase 15: User Story 13 — View Operational Reports and Audit Evidence (Priority: P1)

**Goal**: Present trustworthy, tenant-safe reports and audit evidence that distinguish
attempts, decisions, confirmations, Movements, corrections, and derived occupancy.

**Independent Test**: Reconcile every displayed metric to seeded source evidence,
verify freshness/confidence during delayed offline sync, and prove unauthorized
fields/search/export/audit access stays masked or absent.

### Tests for User Story 13

- [x] T192 [P] [US13] Write report, export, Movement, reconciliation, and audit query contract tests in `tests/contract/us13-reporting.contract.spec.ts`
- [x] T193 [P] [US13] Write metric-definition/version, aggregate rebuild, source reconciliation, timezone, freshness, confidence, pagination, and asynchronous export integration tests in `tests/integration/us13-reporting.integration.spec.ts`
- [x] T194 [P] [US13] Write report/search/export/file/audit tenant isolation, field authorization, step-up, formula-injection, and download-link security tests in `tests/security/us13-reporting-export.spec.ts`
- [x] T195 [P] [US13] Write accessible Arabic/English dashboard, filters, drill-down, masking, empty/stale/partial/failed export, and audit E2E tests in `tests/e2e-web/us13-reporting.spec.ts` and `tests/accessibility/us13-reporting.spec.ts`
- [x] T196 [P] [US13] Define and review canonical R1 metric formulas, evidence types, exclusions, timezone, freshness, confidence, masking, and owners in `packages/analytics/src/metric-definitions/r1.ts` and `docs/product/report-definitions.md`

### Implementation for User Story 13

- [x] T197 [P] [US13] Implement MetricDefinition, MetricAggregate, ReportJob, ExportJob, and report filter/scope models in `packages/domain/src/reporting/`
- [x] T198 [US13] Add reporting definitions, aggregates, jobs, export-file links, and tenant/time indexes plus source-safe SQL views in `apps/api/src/migrations/014-reporting.ts`
- [x] T199 [US13] Implement tenant/authority-filtered report queries, definitions, freshness/confidence, evidence drill-down, audit query, and cursor pagination in `packages/application/src/reporting/`
- [x] T200 [US13] Implement resumable aggregate refresh and tenant-bounded asynchronous export workers with CSV injection defense and expiry in `apps/workers/src/reporting/`
- [x] T201 [US13] Implement report, export, Movement, reconciliation, and audit routes in `apps/api/src/modules/reporting/` and `apps/api/src/modules/audit/`
- [x] T202 [US13] Build operational dashboard, report filters, metric definitions, freshness/confidence, drill-down, correction, occupancy, export, and all-state screens in `apps/admin-web/src/features/reporting/`
- [x] T203 [US13] Build permission-separated audit search, sensitive-field view, correlation timeline, and export experience in `apps/admin-web/src/features/audit/`
- [x] T204 [US13] Add report query/refresh/export performance, backlog, stale aggregate, masking denial, audit access, and download telemetry/runbooks in `packages/observability/src/us13-reporting.ts` and `docs/runbooks/reporting-exports.md`
- [x] T205 [US13] Make all US13 tests pass and record metric reconciliation, tenant/privacy, localization, accessibility, export, audit, freshness, and confidence evidence in `specs/001-community-visitor-access/evidence/us13.md`

**Checkpoint**: No dashboard or export presents Scan Attempts as confirmed attendance,
Movement, or occupancy.

---

## Phase 16: User Story 14 — Govern Tenants, Entitlements, and Support (Priority: P1)

**Goal**: Provision and operate paid pilot tenants, packages, entitlements, usage,
safe limitations, and explicit tenant-scoped support sessions.

**Independent Test**: Provision/entitle one tenant, safely limit another, simulate
billing/provider failure, start/expire/revoke a visible support session, and prove
platform role alone cannot view or mutate organization data.

### Tests for User Story 14

- [x] T206 [P] [US14] Write subscription, entitlement, usage, tenant lifecycle, and support-session contract tests in `tests/contract/us14-platform-governance.contract.spec.ts`
- [x] T207 [P] [US14] Write package resolution, capacity usage, grace/limitation, provider failure, support expiry/revocation, and offboarding-foundation integration tests in `tests/integration/us14-platform-governance.integration.spec.ts`
- [x] T208 [P] [US14] Write platform-role-without-authority, support purpose/scope/action, step-up, cross-tenant, export, and hidden-persistence security tests in `tests/security/us14-support-access.spec.ts`
- [x] T209 [P] [US14] Write Platform Console context, impact preview, support visibility, limitation, suspension, offboarding, Arabic/English, and accessibility E2E tests in `tests/e2e-web/us14-platform-console.spec.ts`
- [x] T210 [P] [US14] Write billing, notification, analytics, Redis, and subscription-provider failure tests proving authoritative gate truth remains safe in `tests/resilience/us14-provider-failure.spec.ts`

### Implementation for User Story 14

- [x] T211 [P] [US14] Implement CustomerAccount, Subscription, SubscriptionLine, Entitlement, UsageEvent, support tier, Tenant lifecycle, limitation, and SupportSession models in `packages/domain/src/commercial/`, `packages/domain/src/tenancy/`, and `packages/domain/src/support/`
- [x] T212 [US14] Add commercial, entitlement, usage, support-session, lifecycle, scope, effective-time, and idempotency schema in `apps/api/src/migrations/015-commercial-support.ts`
- [x] T213 [US14] Implement tenant provisioning, package/entitlement resolution, usage metering/correction, capacity, grace/limitation/suspension, and safe provider degradation use cases in `packages/application/src/commercial/`
- [x] T214 [US14] Implement purpose-bound support request/approval, explicit authority, step-up, visibility, action enforcement, extension, expiry, revocation, and end use cases in `packages/application/src/support/`
- [x] T215 [US14] Implement subscription, entitlement, usage, tenant lifecycle, and support-session routes in `apps/api/src/modules/commercial/` and `apps/api/src/modules/support/`
- [x] T216 [US14] Build the runtime portfolio analytics dashboard, Customer Account, tenant, package, entitlement, usage, capacity, limitation, provider health, release eligibility, and offboarding screens in `apps/platform-console/src/main.tsx` with typed calls in `apps/platform-console/src/platform/api.ts` and aggregate-only cross-client metrics in `apps/api/src/adapters/postgresql/platform-analytics.service.ts`
- [x] T217 [US14] Build owner support request/extension/end/audit screens in `apps/platform-console/src/main.tsx`, tenant approval/reject/revoke/history screens and the shared visible session indicator in `apps/admin-web/src/AdminApp.tsx`, and enforce the tenant boundary in `apps/api/src/modules/support/support.controller.ts`
- [x] T218 [US14] Add entitlement/usage/limitation, support-session, provider-failure, cross-scope denial, expiry, and platform audit telemetry/runbooks in `packages/observability/src/us14-platform.ts` and `docs/runbooks/platform-support.md`
- [x] T219 [US14] Make all US14 tests pass and record entitlement separation, safe limitation, support authority, tenant isolation, provider resilience, and audit evidence in `specs/001-community-visitor-access/evidence/us14.md`

**Checkpoint**: Commercial state never becomes access authority, and platform
privilege never implies organization authority.

---

## Phase 17: Polish and Cross-Cutting Qualification

**Purpose**: Complete controls that span stories and qualify the integrated release.

- [x] T220 [P] Revalidate OD-001 approvals against implemented workloads and update capacity assumptions in `specs/001-community-visitor-access/decisions/OD-001-performance.md`
- [ ] T221 [P] Revalidate OD-002 approvals against the deployed topology and update recovery assumptions in `specs/001-community-visitor-access/decisions/OD-002-recovery.md`
- [x] T222 [P] Revalidate OD-003 approvals against the implemented data inventory and lifecycle controls in `specs/001-community-visitor-access/decisions/OD-003-privacy.md`
- [ ] T223 [P] Record qualified OIDC, storage, notification, cloud/region, observability, and malware-scanning provider selections in `specs/001-community-visitor-access/adrs/005-authentication-authorization.md`, `specs/001-community-visitor-access/adrs/011-files-and-notifications.md`, and `specs/001-community-visitor-access/adrs/013-infrastructure-and-recovery.md`
- [x] T224 Implement approved privacy classification, masking, lifecycle, retention, legal-hold, export, correction, anonymization/deletion, and offboarding jobs in `packages/application/src/privacy/` and `apps/workers/src/privacy/`
- [x] T225 Implement production Helm resources, network policies, pod security, autoscaling, disruption budgets, secrets integration, backups, storage lifecycle, and environment separation in `infra/helm/passos/` and `infra/environments/`
- [x] T226 Implement deployment workflow with signed digest promotion, migration prechecks, canary/progressive traffic, smoke tests, feature/module controls, rollback, and post-deploy verification in `.github/workflows/release.yml` and `tools/deployment/`
- [x] T227 [P] Complete security abuse suites for every threat in `threat-model.md` in `tests/security/threat-model/`
- [x] T228 [P] Complete full English/Arabic, structural RTL/LTR, mixed-direction content, date/number/name/phone, terminology, truncation, and fallback tests in `tests/localization/r1-critical-flows.spec.ts`
- [x] T229 [P] Complete WCAG 2.2 AA scope, keyboard, focus, screen-reader, text-scaling, contrast, reduced-motion, non-color status, and touch-target tests in `tests/accessibility/r1-critical-flows.spec.ts`
- [ ] T230 Execute approved OD-001 load, stress, scalability, concurrent scan, invitation burst, offline sync, report/export, queue recovery, and saturation suites in `tests/performance/` and record results in `specs/001-community-visitor-access/evidence/performance.md`
- [ ] T231 Execute OD-002 clean-environment PostgreSQL/object/config/key restore, Redis-loss, outbox/queue recovery, integrity, failover, and measured RPO/RTO exercises from `tests/recovery/` and record results in `specs/001-community-visitor-access/evidence/recovery.md`
- [ ] T232 Execute the scanner physical-device matrix for sunlight, low light, glare, damaged QR, weak/offline network, throughput, low-spec hardware, battery, rotation, gloves, noise, sound, haptics, update, and handoff in `tests/field/r1-device-matrix.md`
- [x] T233 Run complete cross-tenant, authorization, entitlement, support, file, cache, job, event, report, export, audit, offline, and privacy regression suites and record results in `specs/001-community-visitor-access/evidence/security-regression.md`
- [x] T234 Validate every OpenAPI route, stable error/reason code, envelope, idempotency behavior, pagination limit, compatibility rule, and generated client in `tests/contract/r1-openapi.contract.spec.ts`
- [x] T235 Rehearse every database migration from supported baselines, analyze locks/query plans, validate resumable tenant-bounded backfills, and record roll-forward/recovery evidence in `tests/migrations/` and `specs/001-community-visitor-access/evidence/migrations.md`
- [x] T236 Finalize production dashboards, alerts, synthetic checks, SLO placeholders linked only to approved OD-001/OD-002 values, and runbook links in `infra/observability/`
- [x] T237 [P] Complete operator, host, visitor, administrator, platform, privacy, audit, support, onboarding, and incident documentation in `docs/user/`, `docs/admin/`, `docs/platform/`, and `docs/operations/`
- [x] T238 [P] Complete data/API/architecture/security/privacy/UX/deployment integration documentation in `docs/architecture/` and `docs/integrations/`
- [x] T239 Validate the complete seeded acceptance path and all troubleshooting expectations from `specs/001-community-visitor-access/quickstart.md` and record results in `specs/001-community-visitor-access/evidence/quickstart.md`
- [ ] T240 Execute representative Host, Visitor, Guard, Supervisor, Administrator, Auditor, and Platform UAT for SC-001 through SC-014 and record results in `specs/001-community-visitor-access/evidence/uat.md`
- [x] T241 Reconcile every FR and SC entry to implemented code, automated/manual evidence, operations, documentation, owner, and exception in `specs/001-community-visitor-access/traceability.md`
- [x] T242 Update the Decision Register, Change Log, Version History, dependency register, ADR statuses, threat model, architecture diagrams, and AI handoff in `specs/001-community-visitor-access/` and `docs/governance/`

**Checkpoint**: Integrated R1 satisfies the approved performance, recovery, privacy,
security, accessibility, localization, field, migration, and UAT gates.

---

## Phase 18: Final Verification and Release Evidence

**Purpose**: Demonstrate constitutional compliance and production readiness using
immutable release evidence.

- [ ] T243 Verify every task and linked requirement has passing evidence or an approved constitutional deviation in `specs/001-community-visitor-access/evidence/release-traceability.md`
- [ ] T244 Record the final Constitution Check, deviations, owners, compensating controls, approvals, and expiries in `specs/001-community-visitor-access/evidence/constitution-check.md`
- [ ] T245 Execute the full CI/CD quality pipeline and capture commit, lockfile, SBOM, image digests, signatures, scans, tests, and provenance in `specs/001-community-visitor-access/evidence/build-release.md`
- [ ] T246 Confirm zero unresolved critical defects and record every high-severity fix or formal disposition in `specs/001-community-visitor-access/evidence/defect-disposition.md`
- [ ] T247 Verify production configuration, secrets, key rotation/recovery, provider status, capacity, monitoring, alerts, runbooks, support coverage, and rollback readiness in `specs/001-community-visitor-access/evidence/operations-readiness.md`
- [ ] T248 Verify pilot organization/site/device/network/training/safety qualification and offline enablement scope in `specs/001-community-visitor-access/evidence/pilot-readiness.md`
- [ ] T249 Rehearse production deployment, migrations, canary, module/feature disabling, application rollback, corrective roll-forward, and post-deployment checks in staging and record results in `specs/001-community-visitor-access/evidence/deployment-rehearsal.md`
- [ ] T250 Obtain Product, Security, Privacy, Architecture, Operations, QA, Accessibility/Localization, and Pilot Owner approvals in `specs/001-community-visitor-access/evidence/release-approvals.md`
- [ ] T251 Deploy the approved immutable release through `tools/deployment/promote.ps1` and record environment, artifact digests, change record, approvers, and timestamps in `specs/001-community-visitor-access/evidence/production-deployment.md`
- [ ] T252 Execute production tenant-isolation, authorization, invitation, Pass, scan, confirmation, notification, report, audit, support, and offline-disabled/enabled-scope smoke tests from `tests/smoke/production/`
- [ ] T253 Complete post-deployment telemetry review, incident watch, reconciliation/backlog check, pilot sign-off, and rollback-or-continue decision in `specs/001-community-visitor-access/evidence/post-deployment.md`

---

## Phase 19: Unified Mobile Scope Correction

**Purpose**: Replace the deferred User Mobile and Android-only scanner direction
with one governed Android/iPhone PassOS Mobile application for users and staff.

- [x] T254 Record the approved Expo unified-mobile scope, superseded User Web/Android-only/bare-React-Native decisions, platform boundaries, acceptance requirements, and toolchain constraints in `specs/001-community-visitor-access/spec.md`, `specs/001-community-visitor-access/plan.md`, and `specs/001-community-visitor-access/research.md`
- [x] T255 Convert PassOS Mobile to Expo SDK 55 with governed Android/iOS identifiers, app plugins, development builds, Continuous Native Generation, and EAS profiles in `apps/mobile-app/app.json`, `apps/mobile-app/eas.json`, and `apps/mobile-app/package.json`
- [x] T256 Integrate Expo PassOS Mobile into Nx/pnpm with export, typecheck, lint, Jest Expo, Expo Doctor, prebuild, Android, iOS, Metro, and EAS qualification targets in `apps/mobile-app/project.json`, `package.json`, and `pnpm-workspace.yaml`
- [x] T257 [P] Add Expo configuration, prebuild, mode-isolation, deep-link, and Android/iPhone contract tests in `tests/architecture/mobile-surface.spec.ts` and `tests/contract/mobile-app.contract.spec.ts`
- [x] T258 Define Expo development-build, CNG, mobile mode, navigation, session, app/deep-link, platform-security, and minimum local-data boundaries in `apps/mobile-app/src/platform/` and `specs/001-community-visitor-access/architecture.md`

**Checkpoint**: A buildable Android/iPhone application foundation exists and the
old User Web/Android-only direction is no longer represented as the R1 target.

---

## Phase 20: Mobile Pass and Invitation Experience

**Purpose**: Make PassOS Mobile the complete user and visitor surface.

- [x] T259 [P] [US2] Add mobile invitation activation/guest-session/recovery tests plus Admin Web host invitation/authorization/delivery tests in `apps/mobile-app/src/features/invitations/__tests__/`, `apps/admin-web/`, and `tests/e2e-mobile/us2-invitation.spec.ts`
- [x] T260 [US2] Implement host/client invitation creation, review, authorization, retry, and blockers in Admin Web, with deep-link activation and bounded guest recovery in PassOS Mobile
- [x] T261 [P] [US4] Add failing mobile Pass wallet, lifecycle, QR presentation, language, accessibility, and screen-capture safety tests in `apps/mobile-app/src/features/pass-wallet/__tests__/` and `tests/e2e-mobile/us4-pass-wallet.spec.ts`
- [x] T262 [US4] Implement Pass wallet, lifecycle states, acknowledgments, fullscreen QR, brightness control, app-link recovery, and Arabic/English presentation in `apps/mobile-app/src/features/pass-wallet/`
- [x] T263 [P] [US9] Add Pass administration tests for Admin Web revoke, reschedule, reissue, delivery status/retry, plus mobile replacement-device activation and safe recovery
- [x] T264 [US9] Preserve mobile Pass status/replacement-device recovery while moving privileged revoke, reschedule, reissue, and delivery recovery controls to Admin Web
- [x] T265 [US2] Implement platform-protected mobile session/credential storage and lifecycle clearing with Expo SecureStore and config-plugin-generated Android Keystore/iOS Keychain boundaries in `apps/mobile-app/app.json` and `apps/mobile-app/src/platform/secure-storage/`
- [x] T266 [US4] Implement push notification, universal/app link, install-resume, signed-out-resume, expiry, revocation, and already-activated routing in `apps/mobile-app/src/platform/linking/` and `apps/mobile-app/src/platform/notifications/`

**Checkpoint**: Users and guest visitors complete invitation and QR Pass journeys
through Admin Web administration and PassOS Mobile activation/presentation without
depending on User Web.

---

## Phase 21: Permission-Controlled Staff Mode

**Purpose**: Move existing scanner capabilities into the unified mobile application
without weakening device/operator authorization.

- [x] T267 [P] [US5] Add failing Pass/Staff mode-isolation, camera permission, scan, decision, disclosure, and automatic-clear tests in `apps/mobile-app/src/features/staff/__tests__/` and `tests/e2e-mobile/us5-staff-scan.spec.ts`
- [x] T268 [US5] Migrate QR camera capture and ALLOW/DENY/REVIEW/WARNING/ERROR presentation into permission-controlled Staff mode in `apps/mobile-app/src/features/staff/scanning/`
- [x] T269 [US6] Migrate Entry/Exit confirmation, consequence preview, timeout, idempotent retry, reauthentication, and ready reset into `apps/mobile-app/src/features/staff/confirmation/`
- [x] T270 [US7] Implement equivalent encrypted offline bundle, evaluation, SQLite queue, synchronization, rollback detection, and fail-closed behavior on Android and iPhone using Expo-compatible modules and config plugins in `apps/mobile-app/src/features/staff/offline/` and `apps/mobile-app/app.json`
- [x] T271 [US10] Migrate device enrollment, approval, health, update, suspension, loss, and revocation flows into `apps/mobile-app/src/features/staff/enrollment/`
- [x] T272 [US11] Migrate staff authentication, readiness, shift start/pause/handoff/end, expiry, and unresolved-evidence flows into `apps/mobile-app/src/features/staff/shifts/`
- [x] T273 [US12] Migrate Warning, Review, escalation, override, and incident flows into `apps/mobile-app/src/features/staff/exceptions/`
- [x] T274 [US5] Implement role-aware Pass/Staff mode switching that independently revalidates account, permission, Authority, Entitlement, Device, Operator, and Shift context in `apps/mobile-app/src/platform/modes/`

**Checkpoint**: Authorized staff can scan using the same installed application while
ordinary users cannot discover or invoke staff capabilities.

---

## Phase 22: Unified Mobile Qualification and Legacy Retirement

**Purpose**: Qualify both native platforms and remove User Web from runtime
dependencies before release evidence resumes.

- [x] T275 [P] Complete Arabic/English, structural RTL/LTR, VoiceOver/TalkBack, text scaling, contrast, reduced motion, non-color status, touch-target, rotation, and safe-area tests in `tests/accessibility/mobile/` and `tests/localization/mobile/`
- [ ] T276 Execute Expo prebuild/Doctor/export, EAS Android emulator/device builds and iPhone simulator/device builds, record toolchain/signing evidence, and add CI build jobs in `.github/workflows/mobile.yml` and `specs/001-community-visitor-access/evidence/mobile-builds.md`
- [ ] T277 Execute Detox critical journeys on Android and iPhone plus the expanded physical-device matrix in `tests/e2e-mobile/` and `tests/field/r1-device-matrix.md`
- [x] T278 Remove User Web from runtime deployment, routing, quickstart, smoke, and release requirements while retaining only governed migration evidence in `package.json`, `infra/helm/passos/`, `specs/001-community-visitor-access/quickstart.md`, and `tests/smoke/production/`
- [x] T279 Update mobile store distribution, signing/key custody, privacy declarations, support, incident, upgrade, rollback, and minimum-version runbooks in `docs/operations/mobile/` and `docs/user/mobile/`
- [x] T280 Reconcile FR-MOB-001 through FR-MOB-008 and affected US2/US4/US5–US7/US9–US12 requirements to code, tests, evidence, operations, and ownership in `specs/001-community-visitor-access/traceability.md`
- [ ] T281 Execute representative Android/iPhone User, Guest Visitor, Staff, and dual-role UAT and record results in `specs/001-community-visitor-access/evidence/uat.md`

---

## Phase 23: Convergence

- [x] T282 CRITICAL Apply verified OIDC session context and global fail-closed authorization to every protected API route, retaining explicitly public routes only, per Constitution VI and FR-AUTH-001–003/FR-AUTHZ-001–003 (contradicts)
- [x] T283 CRITICAL Replace production runtime in-memory repositories with tenant-scoped PostgreSQL repositories and transactional audit/outbox persistence across configuration, invitation, Pass, scan, confirmation, offline, reconciliation, reporting, commercial, and support modules per Constitution I–II and FR-TEN-001–003/FR-AUD-001–003 (contradicts)
- [x] T284 CRITICAL Implement the Expo app runtime bootstrap with bounded session restoration, authoritative principal/mode context, Pass loading, API services, loading/error/recovery states, and lifecycle clearing per FR-MOB-002/FR-MOB-003/FR-MOB-005 and US2/US4/US5 (partial)
- [x] T285 CRITICAL Align notification delivery and Expo custom/universal link parsing with `/public/pass-links/{linkToken}#credential={credentialPresentation}`, then securely activate, persist, refresh, acknowledge, and recover the delivered Pass per FR-MOB-006 and FR-CRED-002 (contradicts)
- [x] T286 Integrate Staff enrollment, authentication, readiness, shift, scan, confirmation, exception, incident, offline, synchronization, and safe-reset navigation with the protected API in `apps/mobile-app/src/features/staff/` per US5/US6/US7/US10/US11/US12
- [x] T287 Complete signed offline-bundle verification, device/scope/version/expiry enforcement, SQLCipher installation, durable queue replay, authoritative receipt/conflict handling, and fail-closed recovery in the Expo app per FR-OFF-001–003
- [x] T288 Integrate revoke, reschedule, reissue, notification status/retry, and lifecycle history in Admin Web, while retaining only Pass status and permitted replacement-device activation in the mobile Pass Wallet, through protected API commands per FR-PASS-003 and US9
- [x] T289 Wire the governed notification provider adapter and Pass delivery worker into runtime configuration with bounded duplicate-safe retry, status visibility, and provider-failure recovery per FR-NOT-001–003
- [x] T290 Implement the OpenAPI `/auth/session` and `/auth/step-up` operations with verified account, membership, assurance, tenant, permission, Authority, Entitlement, Device, Operator, assignment, and Shift context per FR-AUTH-001–003 (missing)
- [x] T291 Require and validate Expo runtime API/link environment configuration in local, preview, and production profiles, with Arabic/English actionable failure states and no placeholder production domain per FR-MOB-001 and the plan runtime decision (partial)

**Checkpoint**: PassOS Mobile is qualified on Android and iPhone, all R1 users and
staff use it, and web access is restricted to the PassOS owner and client administrators.

---

## Phase 24: Platform Owner Intelligence

- [x] T292 Add provider-independent billing profiles, usage invoices, report schedules, export runs, and daily aggregate metrics in `apps/api/src/migrations/025-platform-business-intelligence.ts`
- [x] T293 Implement owner-only health, onboarding, security/privacy, finance, schedule, and export operations in `apps/api/src/adapters/postgresql/platform-intelligence.service.ts` and `apps/api/src/modules/analytics/platform-intelligence.controller.ts`
- [x] T294 Implement daily metric preaggregation and queued/scheduled CSV/JSON export processing in `apps/workers/src/analytics/platform-intelligence.worker.ts`
- [x] T295 Build bilingual Platform Owner health, onboarding, security/privacy, revenue/billing, and scheduled-report workspaces in `apps/platform-console/src/main.tsx`
- [x] T296 Add the owner-intelligence routes to `specs/001-community-visitor-access/contracts/openapi.yaml` and regenerate `packages/api-contracts/src/generated/openapi.ts`
- [x] T297 Extend real PostgreSQL and owner DOM qualification for pricing, invoice calculation, health, onboarding, daily aggregation, export completion, and all new navigation in `tools/qualification/owner-portal-runtime.ts` and `apps/platform-console/src/main.spec.tsx`
- [x] T298 Record provider independence, privacy boundaries, operations, evidence, and traceability in `Docs/platform/platform-support-guide.md`, `specs/001-community-visitor-access/evidence/us14.md`, and `specs/001-community-visitor-access/traceability.md`

**Checkpoint**: The platform owner can manage and monitor the PassOS business and
operations without selecting a payment, notification, or report-delivery provider.

---

## Dependencies and Execution Order

### Phase Dependencies

1. **Phase 1 — Setup** has no dependency.
2. **Phase 2 — Foundational** depends on Phase 1 and blocks every story.
3. **US1** begins after Foundation and supplies configured tenant/location/policy context.
4. **US2** begins after US1; **US3** begins after US2.
5. **US4** begins after US2 and requires US3 only for approval-required invitations.
6. **US10** and **US11** may begin after US1/Foundation and run in parallel with US2–US4.
7. **US5** requires US4, US10, and US11 for full acceptance.
8. **US6** requires US5.
9. **US7** requires US5, US6, US10, and US11 and remains conditional on its security gate.
10. **US8** requires US6 and consumes US7 evidence when offline is enabled.
11. **US9** requires US4 and must regression-test against US5/US6 concurrency.
12. **US12** requires US5 and integrates with US8 for correction/escalation.
13. **US13** requires US5, US6, US8, and US12 to validate all report evidence classes.
14. **US14** may begin after Foundation/US1 but completes after reporting/audit integration.
15. **Phases 19–22** supersede the former User Web/Android-only surface decisions and
    must complete before Phase 17 qualification is considered current.
16. **Phase 17** depends on all selected stories and Phases 19–22; **Phase 18**
    depends on Phase 17.

### User Story Dependency Graph

```text
Setup → Foundation → US1
                     ├─→ US2 → US3 ─┐
                     │    └────→ US4 ├─→ US5 → US6 → US7 (conditional)
                     ├─→ US10 → US11 ┘          │      │
                     │                          ├─→ US8 ←┘
                     │                          └─→ US12
                     ├────────────────→ US14          │
                     └──────── US4 → US9              │
                                  US6 + US8 + US12 ─→ US13
All selected stories → Cross-Cutting Qualification → Release Evidence
```

### Within Each User Story

1. Tests are written first and fail for the intended missing behavior.
2. Domain models and approved decisions precede schema changes.
3. Migrations precede repositories and application services.
4. Application services precede API routes and UI integration.
5. Telemetry, documentation, and evidence complete the story.
6. The story checkpoint must pass before dependent stories rely on it.

---

## Parallel Opportunities

- T003–T006, T009–T012, and T014–T016 may proceed in parallel after their parent
  scaffold exists.
- Foundation test authoring T019–T022 is parallel; adapter and shared-package work
  may be split by owned directory after T023–T030 establish contracts.
- Within every user-story phase, all `[P]` test tasks can be authored concurrently.
- US10/US11 can proceed alongside US2–US4 after US1/Foundation.
- US9 can proceed alongside US7/US8 after US4.
- US14 domain/platform work can proceed alongside gate workflow stories, then
  integrate with US13 reporting and audit.
- OD-001, OD-002, and OD-003 decision work T044–T046 starts during Foundation;
  revalidation T220–T222 and provider approvals T223 can proceed concurrently but
  block their named qualification or production gate.
- Documentation tasks T237–T238 and independent security/localization/accessibility
  qualification T227–T229 can run concurrently once affected feature behavior is stable.

### Parallel Example: User Story 5

```text
T093 Contract tests: tests/contract/us5-scan-decision.contract.spec.ts
T094 Decision tables: packages/domain/src/policy/access-evaluator.spec.ts
T095 Concurrency tests: tests/integration/us5-scan-concurrency.integration.spec.ts
T096 Failure/security tests: tests/security/us5-scan-failure.spec.ts
T097 Scanner/field tests: tests/e2e-scanner/us5-scan.spec.ts and tests/field/us5-scanner-field.md
```

### Parallel Example: User Story 13

```text
T192 Contract tests: tests/contract/us13-reporting.contract.spec.ts
T193 Source reconciliation: tests/integration/us13-reporting.integration.spec.ts
T194 Export security: tests/security/us13-reporting-export.spec.ts
T195 Web/accessibility: tests/e2e-web/us13-reporting.spec.ts and tests/accessibility/us13-reporting.spec.ts
T196 Metric definitions: packages/analytics/src/metric-definitions/r1.ts
```

---

## Implementation Strategy

### MVP First

1. Complete Setup and Foundational phases.
2. Complete US1 and demonstrate an isolated, versioned, UAT-ready pilot
   organization with safe blockers.
3. Do not treat this configuration MVP as a production visitor-access release.

### First End-to-End Gate Increment

1. Add US2, US3, and US4 for Invitation → Approval → Pass → Credential.
2. Complete US10 and US11 for governed Device → Operator → Shift context.
3. Add US5 and US6 for Scan Attempt → Decision → Confirmation → Movement.
4. Stop and validate the full online critical path before enabling offline behavior.

### Incremental Completion

1. Add conditional US7 only after its approved cryptographic and field gates.
2. Add US8, US9, and US12 for operational correction and exception handling.
3. Add US13 and US14 for reports, audit, commercial governance, and scoped support.
4. Complete cross-cutting qualification and release evidence without deferring
   constitutional safety, tenant, audit, accessibility, or localization obligations.

---

## Notes

- `[P]` means different owned files and no dependency on another incomplete task.
- User-story labels map directly to `spec.md`; requirements map through
  `traceability.md`.
- Offline implementation may be built and tested but must remain disabled unless its
  security and pilot approvals pass.
- OD-001, OD-002, and OD-003 are decision tasks, not permission to invent values.
- Every task must leave format, lint, typecheck, relevant tests, documentation, and
  traceability clean; unexplained suppressions and unowned TODOs are prohibited.
- Commit after each task or coherent task group and preserve immutable evidence links.

---

## Phase 25: Convergence

- [x] T299 CRITICAL Replace the wildcard client-administrator grant with explicit least-privilege user, staff, device, activity, reporting, and support permissions, while denying tenant/property configuration and platform operations server-side, per Constitution VI and FR-AUTHZ-001–003 (contradicts)
- [x] T300 Make tenant provisioning atomically create the initial client administrator, compound/organization, site/building, and gate/access point with audit/outbox evidence in the Platform Owner workflow per US1/AC1 and FR-TEN-001–003/FR-AUD-001–002 (partial)
- [x] T301 Move initial and subsequent client property/location onboarding to the Platform Owner portal and expose assigned client structure as read-only context in the Client Control Center per US1 and the approved application boundary (contradicts)
- [x] T302 Rebuild the Client Control Center information architecture so client administrators manage users and staff, decide scoped resident visitor requests, and view properties, passes, scans, subscription state, and support without property creation or general manual Pass issuance per US2/US10/US13/US14 (contradicts)
- [x] T303 Implement guided tenant-scoped user and staff provisioning with fixed least-privilege roles, organization/site assignment, host eligibility for users, auditable account/identity relationships, and safe duplicate handling per FR-ID-001–003/FR-AUTHZ-001–003/FR-AUD-001–002 (partial)
- [x] T304 Add privacy-safe client dashboard analytics, read-only property inventory, account/staff/device status, Pass/scan/Movement metrics, and support visibility with tenant isolation per FR-TEN-001–003/FR-REP-001–003/FR-PRIV-001–002 (partial)
- [x] T305 Complete OpenAPI, migration, English/Arabic, accessibility, authorization-negative, real DOM, PostgreSQL runtime, documentation, evidence, and traceability qualification for the finalized Client Control Center per FR-I18N-001–003/FR-ACC-001–002/FR-OPS-001–003 (partial)
