# Implementation Plan: PassOS Release 1 Community Visitor Access

**Branch**: `001-community-visitor-access` | **Date**: 2026-07-24 | **Spec**: [spec.md](spec.md)

**Input**: Approved feature specification at
`specs/001-community-visitor-access/spec.md`, PassOS Engineering Constitution v1.0.0,
and the governed phase-document corpus under `Docs/PRD/Pass OS .md Data Base`.

## Summary

Build R1 as a production-grade, paid compound/community visitor-access pilot using a
single governed TypeScript monorepo. Admin Web, Platform Console, and one unified
Android/iPhone React Native PassOS Mobile application consume versioned REST/OpenAPI contracts from a NestJS modular
monolith and worker deployment. PostgreSQL is authoritative; Redis is limited to
cache, queues, rate limits, idempotency, and temporary reservations; object storage
is provider-neutral. Core transactions preserve Invitation → Pass → QR Credential →
Scan Attempt → Access Decision → Confirmation → Movement and append immutable audit
evidence. Offline scanning is separately risk-gated, device-bound, encrypted,
minimum-data, and reconciled.

Implementation proceeds in vertical slices. Tenant isolation, authorization,
security, audit, observability, Arabic/RTL, accessibility, contracts, tests,
migrations, documentation, and operational evidence are included in every slice.

## Technical Context

**Language/Version**: Node.js 24 LTS; strict TypeScript pinned to the stable release
compatible with Nx 23/NestJS 11/Expo SDK 55/React Native 0.83; SQL; YAML/OpenAPI 3.1; JSON Schema
2020-12; Kotlin/Gradle and Swift/Objective-C++ only for necessary native integration.

**Primary Dependencies**: Nx integrated monorepo, pnpm, React 19.2, Vite, React
Router, NestJS 11 with Fastify, Expo SDK 55 with React Native 0.83 New
Architecture/Hermes, Expo development builds, Continuous Native Generation, EAS
Build/Submit/Update, TypeORM
behind repository ports, PostgreSQL driver, BullMQ, Redis client, OpenTelemetry,
OpenAPI generation/validation, JSON Schema validation, accessible component/test
utilities. All dependencies require purpose, owner, license and security review.

**Storage**: PostgreSQL 18 current minor (authoritative); Redis (non-authoritative);
S3-compatible object storage through an adapter; encrypted Scanner-local SQLite for
approved offline bundle/queue data only; approved secrets manager.

**Testing**: Vitest, React Testing Library, axe, Playwright, Jest/Jest Expo, React
Native Testing Library, Maestro/Detox development-build tests, Expo Doctor,
EAS/prebuild validation, Testcontainers, OpenAPI compatibility tests, k6, security
scanners, penetration testing, field/device tests, backup/restore and deployment drills.

**Target Platform**: Responsive evergreen administrative web browsers; Expo
development and production builds for supported Android and iPhone user/staff
devices; containerized Linux workloads on Kubernetes; isolated
Local, Development, QA/Test, UAT, Staging, Production, and Disaster Recovery environments.

**Project Type**: Multi-application SaaS platform with administrative web, unified native mobile,
REST API, background workers, shared packages, infrastructure, and documentation.

**Approved Portal Boundary**: The separate PassOS Platform Owner Portal owns client,
compound/organization, site/building, and gate/access-point provisioning. The Client
Control Center manages only assigned users, staff, staff devices/scopes, scoped
visitor approvals, read-only activity/analytics, subscription context, and support
approvals. Residents create visitor invitations in the unified Android/iPhone
application; staff use the same application under an independently authorized
Staff mode. A client approval invokes governed server issuance and does not grant a
general manual Pass-creation capability.

**Performance Goals**: Preserve approved Phase 7 usability targets. OD-001 adopts
the PRD P95 Access Decision ≤2 seconds, P99 ≤5 seconds, and filtered-list ≤3 seconds
as non-contractual R1 pilot SLOs, with the complete workload, capacity, throughput,
percentile, error-budget, and scaling baseline recorded in
`decisions/OD-001-performance.md`. Production-like measurement and named qualified
revalidation remain mandatory before go-live.

**Constraints**: Online-first and fail-secure; conditional risk-tiered offline;
explicit Entry/Exit confirmation; no Movement on ALLOW; no personal data in QR;
server-side authorization; structural Arabic/RTL; WCAG 2.2 AA web target; no customer
forks; no unapproved legal/SLA/provider/cryptographic commitment. OD-002 records the
non-contractual R1 availability, RPO/RTO, backup-retention, restore-exercise, DR, and
degraded-scanner planning baseline; measured restoration and qualified production
revalidation remain mandatory before go-live.

**Scale/Scope**: Paid fixed-term design-partner pilot supporting multiple isolated
Tenants, multiple Organizations/Sites/Access Points per Tenant, multiple concurrent
Scanners, and production-representative Identity/Invitation/Pass/Movement/Audit data.
Binding volume limits and scaling triggers are set by OD-001 benchmark approval.

## Constitution Check

*GATE: passed before Phase 0 research and re-checked after Phase 1 design.*

| Gate | Pre-Research | Post-Design Evidence |
|------|--------------|----------------------|
| Source and traceability | PASS | Spec requirement groups map to modules, contracts, data, tests, operations, and documentation in [traceability.md](traceability.md) |
| Canonical domain integrity | PASS | Separate bounded modules/entities/contracts for Account, Identity, Role, Permission, Authority, Entitlement, Pass, QR Credential, Scan Attempt, Decision, Confirmation, Movement, and Occupancy |
| Tenant isolation and configuration | PASS | Mandatory Tenant context, composite constraints, scoped caches/jobs/events/files/reports, negative isolation tests, configuration inheritance and floors |
| Architecture and data | PASS | Domain/application/port/adapter direction, modular monolith, versioned APIs, idempotency, transactions, migrations, audit and recovery plans |
| Security, privacy, and audit | PASS | Fail-secure flows, OIDC/MFA/step-up, device/operator separation, threat model, minimum-data QR, masking, append-oriented evidence, approval gates |
| UX contract | PASS | Shared tokens/primitives, full screen-state matrix, Arabic/RTL, accessibility, Scanner semantics/field state machine, safe branding |
| Performance and reliability | PASS WITH APPROVAL GATES | Benchmark methods and provisional figures defined; OD-001/OD-002 block binding targets, not architecture |
| Testing | PASS | Layered automated, security, concurrency, offline, recovery, field, accessibility, localization, performance and UAT coverage in [test-strategy.md](test-strategy.md) |
| Delivery readiness | PASS | Vertical slices include migration, contracts, authorization, audit, analytics, tests, telemetry, docs, runbooks and acceptance evidence; deployment/DR defined |

No constitutional violation or approved deviation is introduced. The three source-
approved decision gates (OD-001 performance, OD-002 recovery, OD-003 privacy
lifecycle) are blockers at their stated points and are not waivers.

## Architecture Overview

R1 uses ports-and-adapters within a modular deployment:

```text
PassOS Mobile / Admin Web / Platform Console
                         │
                  REST / OpenAPI v1
                         │
             NestJS API Application Boundary
                         │
        Authorization + Transactional Application Services
                         │
      Canonical Domain Modules and Domain Events
                         │
      Repository / Queue / Provider / Telemetry Ports
                         │
PostgreSQL | Redis | Object Storage | OIDC | Messaging | Workers
```

Detailed C4-style Mermaid diagrams, trust boundaries, data flows, and module map are
in [architecture.md](architecture.md).

### Container Responsibilities

| Container | Responsibility | Trust/data boundary |
|-----------|----------------|---------------------|
| Admin Web | Client invitation creation, configuration, approval, operations, reconciliation, reporting, and audit | Privileged; visible context; step-up for high risk |
| Platform Console | Tenant/package/support/health/platform audit | Platform privilege does not imply Organization Authority |
| PassOS Mobile | Expo Android/iPhone Pass wallet, invitation activation, and permission-controlled staff scanner/operations modes | Expo development builds and generated native projects provide native capability; minimum local data; Pass and Staff authorization contexts remain separate; scanner mode retains independent Device/Operator auth |
| User Web | Migration-only legacy surface, excluded from R1 runtime journeys | MUST NOT be required for user, visitor, or staff acceptance |
| API | Synchronous contracts, authorization, transactions, domain orchestration | All Tenant-owned requests require verified Tenant context |
| Workers | Outbox relay, notifications, import/export/report/file/sync/retention/reconciliation | Idempotent at-least-once jobs with Tenant context |
| PostgreSQL | Authoritative records, outbox, configuration, audit, reporting views | Row/constraint/index/role controls and encrypted backups |
| Redis | Non-authoritative cache, rate limits, idempotency, queue, reservations | Namespaced TTL keys; reconstructable |
| Object Storage | Imports, exports, incident evidence, branding, approved documents | Tenant-scoped opaque keys and server-authorized access |

## Module and Bounded-Context Map

| Context | Owned aggregates / responsibilities | May depend on |
|---------|-------------------------------------|---------------|
| Authentication & Sessions | Account authentication links, sessions, assurance, step-up | OIDC port, Audit |
| Customer Accounts & Tenancy | Customer Account, Tenant, Organization membership/lifecycle | Entitlements, Audit |
| Locations | Site, Zone, Access Point, direction, operating context | Tenancy, Configuration |
| Identity & Relationships | Identity, Account link, Unit/Household, typed relationships, merge/split | Tenancy, Files, Audit |
| Access Control | Permission, Role template, Authority grant/scope, policy enforcement | Tenancy, Entitlements, Identity |
| Commercial Entitlements | Product/module/package, Subscription lines, Entitlement, Usage meter, safe limitation | Customer/Tenant, Audit |
| Invitation & Approval | Invitation, approval request/decision, host allowance | Identity, Access Control, Locations, Notifications |
| Pass & Credential | Pass lifecycle, QR Credential version/usage/revocation | Invitation, Policy, Audit |
| Policy & Decision | Access policy/config version, reason code, Scan Attempt, Access Decision, reservation | Pass, Restrictions, Scanner, Locations |
| Scanner Operations | Device, enrollment, Operator assignment, Shift, health, bundle eligibility | Authentication, Locations, Access Control |
| Confirmation & Movement | Confirmation opportunity/result, Entry/Exit Movement, Occupancy projection | Decision, Scanner, Audit |
| Restrictions & Review | Restriction, Review case/outcome, Override | Identity, Policy, Authority |
| Incidents & Reconciliation | Incident, evidence, discrepancy, correction | Movement, Files, Audit |
| Offline Synchronization | Bundle, local-event acknowledgment, conflict, sync session | Configuration, Policy, Scanner, Reconciliation |
| Configuration | Schemas, templates, versions, inheritance, validation, publication | Tenancy, Entitlements, Audit |
| Notifications | Intent, template version, attempt, delivery outcome | Provider ports, Outbox |
| Reporting & Analytics | Metric definitions, views, aggregates, report/export jobs | Authoritative module read models |
| Audit | Append-oriented audit evidence and security-event correlation | Every context emits; none mutates history |
| Files | File metadata, authorization, scan/lifecycle/evidence | Object-store/scan ports |
| Platform Support | Support purpose/grant/session/action visibility | Tenancy, Access Control, Audit |

Module imports MUST follow the dependency graph in `architecture.md`. Cross-context
mutation occurs through application services or domain contracts, never direct table
access. Circular imports, shared persistence entities, and infrastructure imports in
domain packages fail CI.

## Repository Structure

```text
apps/
├── admin-web/
├── platform-console/
├── api/
├── workers/
├── mobile-app/
└── user-web/                 # migration-only; not an R1 runtime dependency

apps/mobile-app/
├── app.json                  # governed Expo application and plugin configuration
├── eas.json                  # development, preview, and production build profiles
├── src/                      # shared user and staff application code
└── android/ + ios/           # generated locally/by EAS from Expo prebuild; not source of truth

packages/
├── domain/                  # canonical dependency-free domain modules
├── application/             # use cases, transactions, ports
├── api-contracts/           # OpenAPI source/generated schemas
├── api-client/              # generated/validated clients
├── authorization/           # context, permission, Authority, Entitlement evaluation
├── configuration/           # schemas, resolution, feature/entitlement evaluation
├── design-tokens/           # primitive/semantic tokens and theme validation
├── ui-web/                  # accessible token-driven web primitives/patterns
├── localization/            # Arabic/English messages, direction, formats, terminology
├── analytics/               # governed event names and metric definitions
├── observability/           # logs, metrics, traces, redaction, correlation
├── testing/                 # fixtures, tenant matrices, contract/field helpers
├── lint-config/
└── typescript-config/

infrastructure/
├── containers/
├── kubernetes/
├── environments/
├── monitoring/
└── scripts/

docs/
├── architecture/
├── adrs/
├── api/
├── security/
├── operations/
└── testing/

tests/
├── contract/
├── integration/
├── e2e-web/
├── e2e-scanner/
├── security/
├── performance/
├── accessibility/
├── localization/
└── field/
```

**Structure Decision**: An Nx integrated monorepo owns all applications and packages.
Apps may import contracts/application-facing packages but never backend persistence.
Domain imports no framework/infrastructure; adapters implement ports inward.

## Dependency Rules

1. UI → API client/application contracts; no direct database/provider SDK access.
2. API boundary → application services; controllers contain no business rules.
3. Application services → domain and ports; transactions and authorization are explicit.
4. Domain → domain only; no Nest, ORM, Redis, broker, cloud, HTTP, or UI imports.
5. Infrastructure adapters → ports and vendor libraries; adapters cannot redefine rules.
6. Shared packages expose stable public entry points; deep imports fail lint.
7. Tenant-owned cache/job/event/file/report keys include verified Tenant scope.
8. Canonical types have one owning package; apps cannot copy or rename stored meaning.
9. Dependency tags and architecture tests fail circular or forbidden imports.

## Technology Decisions and ADRs

Phase 0 findings are in [research.md](research.md). Accepted and approval-gated
records are indexed in [adrs/README.md](adrs/README.md). ADRs cover repository/build,
deployment style, web runtime, Scanner framework, authentication/authorization,
persistence/migrations, events/outbox/queue, QR/scan consistency, offline storage,
configuration/feature flags, files/notifications, reporting/observability/testing,
infrastructure/recovery, and performance/privacy governance.

Any new provider, dependency, deployment boundary, cryptographic profile, or
constitutional deviation MUST add a superseding ADR before implementation.

## Data Model Design

The full logical model, fields, ownership, validation, relationships, indexes, and
state transitions are in [data-model.md](data-model.md). Binding conventions:

- UUID primary keys; Tenant ID on every Tenant-owned transactional record.
- Foreign keys and unique business references; composite uniqueness includes Tenant.
- `version` for optimistic concurrency on mutable governed records.
- `created_at`, `updated_at`, effective/expiry times, recorded/device/receipt times
  where their meanings differ; timestamps are UTC and display uses site timezone.
- Soft deletion only for approved mutable directories; decisions, movements,
  configuration versions, usage ledger, and audit are append-oriented.
- Flexible JSONB only for validated versioned configuration/rules/provider metadata,
  event envelopes, and audit snapshots; schema version/owner/limits are mandatory.
- Database roles follow least privilege for API, workers, reporting, migrations, and
  break-glass operations. R1 Tenant enforcement uses mandatory repository/query
  predicates plus constraints and negative tests; database row-level security is
  evaluated as defense-in-depth during implementation, not a substitute for either.

### Migration Strategy

1. Generate reviewed, version-controlled forward migrations; seed/reference data is separate.
2. Use expand → dual-compatible deployment → backfill → switch → contract for breaking changes.
3. Backfills are resumable, Tenant-scoped, observable, bounded, and idempotent.
4. Analyze locks, table size, index build, write amplification, and downtime before approval.
5. Test old/new application compatibility and migrations from every supported release.
6. High-risk migrations require verified backup/restore evidence and abort thresholds.
7. Prefer corrective-forward recovery; document any supported down migration explicitly.
8. Configuration schema versions include converters, validation, preview, and rollback-as-new-version.
9. Migration execution records actor, build, checksum, timing, result, and correlation.

## API Contract Plan

The contract-first baseline is [contracts/openapi.yaml](contracts/openapi.yaml).

- REST/JSON under `/v1`; OpenAPI 3.1 is the source for generated clients and contract tests.
- Approved envelope: `{ success, data, meta, errors }`; errors include stable code,
  safe message, correlation ID, optional field details, and no secret/policy leakage.
- Authentication is OAuth2/OIDC bearer for users/server clients plus a separate
  Scanner Device proof bound to Operator session and Shift.
- Required Permission, Authority scope, Entitlement, Tenant/Organization/Site context,
  lifecycle, idempotency, concurrency, audit, analytics, and produced events are
  documented per operation through OpenAPI extensions and linked contract matrices.
- Cursor pagination is default for activity/audit/movement/high-volume streams;
  bounded page pagination is allowed for small configuration directories.
- Mutations that can repeat require `Idempotency-Key`; state changes require version/
  conditional preconditions where stale edits are unsafe.
- Contract change policy: additive within `/v1`; breaking changes require new version,
  migration guide, compatibility tests, deprecation notice, and approved sunset.
- Rate-limit categories are public link, authenticated user, privileged admin,
  Scanner decision, provider callback, export/import, and support. Numeric limits are
  configuration/benchmark decisions; exhaustion returns safe stable errors.

### API Groups

Authentication; Tenants/Organizations; Sites/Access Points; Accounts/Identities/
Relationships; Roles/Permissions/Authorities; Invitations/Approvals; Passes;
QR Credentials; Scanner Devices; Operator Shifts; Scan Validation; Confirmation;
Movements/Occupancy; Reconciliation; Incidents; Restrictions/Reviews/Overrides;
Notifications; Configuration; Reports/Exports; Subscription/Entitlements/Usage;
Audit; Files; Support Sessions.

## Authentication Plan

| Responsibility | Owner |
|----------------|-------|
| Credential authentication, primary MFA, token issuance, provider session | Qualified OIDC provider |
| Account link, memberships, status, profile, accepted assurance claims | PassOS Authentication module |
| Token validation, refresh/session revocation evidence, step-up orchestration | PassOS API plus provider adapter |
| Device enrollment, device credential, revocation, integrity/managed state | Scanner Operations module and native Scanner |
| Operator authentication and Shift binding | OIDC provider plus PassOS Scanner Operations |
| Permission, Authority, Entitlement, policy and resource-state authorization | PassOS Authorization service |
| Tenant administrator membership/Authority grants | Authorized Tenant/Organization workflows |

Tokens and QR secrets are never stored in insecure browser storage. Web uses the
approved secure session pattern selected during the provider integration ADR update;
Scanner keys use platform secure storage. Session expiry/revocation stops protected
actions while preserving correlation and controlled reauthentication.

## Authorization Plan

Each protected operation builds an immutable `AuthorizationContext` and evaluates:

```text
Verified Principal (Account, Device, or Server Client)
AND Active Tenant and Operational Organization
AND Safe Subscription/Grace State and Required Entitlement
AND Required Permission
AND Matching Scoped Authority (resource/site/access-point/time/delegation)
AND Required Assurance/Step-Up
AND Applicable Policy and Resource Lifecycle
AND Separation-of-Duties / Support-Session Constraints
```

- Deny by default on missing/mismatched context, cache failure, stale Authority, or
  invalid configuration; UI visibility never grants access.
- Authority grants are typed, scoped, effective-dated, reviewable, revocable, and audited.
- Support sessions require explicit Tenant grant, purpose, permitted action set,
  visibility, step-up, expiry, and continuous revocation evaluation.
- Versioned caches include Authority/Entitlement/config versions and fail closed on
  invalidation uncertainty.
- Authorization matrix tests prove allowed and prohibited combinations across Tenant,
  Organization, Site, Access Point, Role, Permission, Authority, Entitlement,
  lifecycle, ownership, support, and step-up.

## QR and Scan-Decision Design

### Credential

- Online default is an opaque random reference with no personal data.
- Store only keyed lookup digest, credential version, Pass reference, validity,
  revocation, usage policy/counters, and audit metadata.
- Raw value appears only at issuance/presentation boundaries, is redacted everywhere,
  and can be rotated/replaced independently of Pass.
- QR renderer enforces deterministic encoding, error correction/quiet zone, contrast,
  sizing, print/fullscreen, structural RTL isolation, and safe branding fallback.
- ADR-008 Security approval fixes entropy, encoding, digest, secret rotation, and
  manual-code profile before credential implementation freeze.

### Online Scan Transaction

```text
1. Authenticate Device, Operator, Shift, and Tenant/Site/Access Point/direction.
2. Normalize and digest the presented credential without logging its raw value.
3. Insert Scan Attempt with correlation and timing.
4. Resolve Tenant-scoped Credential and Pass under transaction.
5. Load current relationship, restriction, policy/config, entitlement, location,
   direction, time, device/operator, usage, capacity, and emergency state.
6. Lock/reserve single-use, count, and capacity rows where required.
7. Evaluate deterministic policy and stable reason code.
8. Insert Access Decision with evidence/config/policy versions.
9. For ALLOW, create expiring Confirmation Opportunity/reservation.
10. Commit; publish outbox events; return minimum-data explainable outcome.
```

All exceptions before a committed policy outcome return ERROR and never ALLOW/DENY.
Duplicate presentation suppression improves UX but does not hide security-relevant
attempts. Cross-gate single-use safety is enforced in PostgreSQL, not only Redis.

## Confirmation and Movement Transaction Design

1. Confirm endpoint requires Device, Operator, active Shift, exact scope/direction,
   Decision/Opportunity reference, version, and Idempotency Key.
2. Lock the opportunity and relevant Pass/usage/capacity/open-entry projection.
3. Reject expiry, prior completion, invalid direction, revocation/policy change where
   revalidation is required, or context mismatch with stable recovery codes.
4. `ENTRY` or `EXIT` appends a distinct Movement and completes the opportunity.
   `DID_NOT_ENTER` and `CANCEL` complete/release without Movement according to policy.
5. Update occupancy projection in the same transaction or through a transactionally
   consistent event-owned projection; the Movement remains authoritative.
6. Duplicate requests return the original result. Timeout jobs release reservations.
7. Corrections append Reconciliation/Correction evidence; original records remain immutable.

## Offline Scanner Architecture

Offline is disabled by default and may be enabled only for approved Organization,
policy, Access Point, Device, credential class, time window, and risk tier.

### Bundle

- Server assembles minimum required Credential digests/status, revocations,
  restrictions subset, policies, reason taxonomy, scope, version, issue/expiry,
  permitted directions/actions, and security metadata.
- Bundle is signed, device-bound, versioned, encrypted at rest, and rejected outside
  scope/expiry/config version. Cryptographic profile is ADR-009 approval-gated.
- Scanner UI always shows OFFLINE, bundle age/expiry, policy version, queue depth,
  clock anomaly, and recovery/escalation.

### Local Queue and Sync

- Encrypted SQLite tables contain bundle metadata, minimum lookup indexes, replay/
  usage cache, append-only local attempts/decisions/confirmations/incidents, and sync state.
- Each local event has Device/Tenant/scope, local sequence, device time, monotonic
  evidence where available, bundle/policy version, idempotency ID, and checksum.
- Queue survives restart/handoff, never crosses Device/Tenant, and securely expires.
- Sync sends bounded ordered batches with retry/backoff; server acknowledges each ID,
  preserves device and receipt time, detects conflicts, and creates reconciliation.
- Remote Device revocation, expired bundle, key failure, tamper, or excessive clock
  drift blocks new offline decisions and preserves evidence for controlled recovery.

## Configuration Engine Design

- Schema registry owns versioned JSON Schema definitions, TypeScript generation,
  default values, platform security/accessibility floors, and migration converters.
- Resolution produces an immutable `ResolvedConfiguration` with value, source scope,
  schema version, publication ID, effective time, and hash.
- Lifecycle: Draft → Validate → Review → Approve → Publish → Archive. Scheduled
  publication uses outbox/workers; rollback creates a new published version.
- Simulation evaluates candidate policies against synthetic/approved historical
  cases without mutating production decisions and masks sensitive evidence.
- Cache entries include Tenant/scope/version and are invalidated by publication
  events. Invalid/missing security configuration fails closed to the last approved
  safe version or blocks the affected operation.
- Theme/terminology validation prevents semantic-status, accessibility, QR, or
  canonical-meaning changes.

## Notification and Integration Design

- Provider ports isolate email, SMS, WhatsApp where approved, identity provider,
  billing reference, malware scan, and future hardware/payment integrations.
- Business transaction persists notification intent/outbox; workers render the
  versioned Arabic/English template, apply branding/sensitive-content policy, send,
  store attempt/status/provider reference, and emit audit/analytics.
- Retry is bounded with backoff/jitter; idempotency and provider callback deduplication
  prevent duplicate lifecycle effects. Fallback is configuration-controlled.
- Provider failure never rolls back issued Pass or authoritative Decision/Movement.
- Provider selection requires dependency/license/security/privacy/regional review and ADR update.

## File and Object-Storage Design

- PostgreSQL owns File metadata, Tenant/scope, purpose, classification, uploader,
  object key, checksum, media type, size, scan state, retention/legal-hold state, and audit.
- Upload begins with server authorization and constraints; use short-lived upload or
  proxied stream. Quarantine until type/size/checksum/malware/metadata validation passes.
- Object keys are opaque and Tenant-scoped; downloads require fresh server authorization.
- Strip EXIF/sensitive metadata where required. Encrypt in transit/at rest. No raw
  permanent URLs, provider credentials, or public buckets.
- Import/export/incident lifecycle includes abandoned cleanup, retry, expiry,
  controlled deletion/anonymization, legal hold, and integrity evidence.
- Scanner offline incident evidence is encrypted locally and uploaded through the same pipeline.

## Event and Background-Processing Design

Event envelope fields: event name/version, Tenant/Organization context, correlation,
causation, actor/effective Authority, resource type/ID/version, occurred/recorded time,
idempotency ID, classification, and minimum-data payload.

| Workload | Transactional origin | Worker behavior |
|----------|----------------------|-----------------|
| Notification delivery | Invitation/Pass/config transaction outbox | Render/send/retry/status/dead-letter |
| Import | File accepted and job requested | Validate/preview/process Tenant batches/report partial results |
| Export/report | Authorized job record | Snapshot scope, generate, scan/encrypt, publish expiring delivery |
| Configuration publication | Approved version | Activate, invalidate cache, notify, audit |
| Offline sync | Sync batch accepted | Deduplicate, reconcile conflicts, acknowledge |
| File scan | Upload metadata | Malware/metadata validation and quarantine release |
| Retention | Approved policy schedule | Legal-hold check, bounded action, evidence report |
| Reconciliation detection | Movement/offline/device events | Create discrepancy without rewriting evidence |
| Usage aggregation | Append usage event | Correctable aggregation excluding invalid duplicates/retries |

## Reporting and Analytics Design

- PostgreSQL operational views and versioned aggregate tables are the R1 source;
  warehouse integration is a future adapter.
- Metric registry defines ID, owner, formula/version, evidence types, dimensions,
  exclusions, timezone, update cadence, confidence rules, masking, and drill-down.
- Scan Attempt, Access Decision, Confirmation, Movement, Occupancy, Correction,
  Offline Outcome, Override, Incident, Device Health, and Usage remain distinct.
- Operational screens query bounded, indexed read models. Heavy reports/exports use
  workers with snapshot scope, progress, cancellation, expiry, and audit.
- Freshness and confidence incorporate offline backlog, reconciliation, device health,
  source delay, and incomplete aggregation. Raw scans never equal attendance.
- A read replica/materialized-view cadence is introduced only after measured query
  load; every read path retains Tenant and role/Authority filtering.

## Frontend Architecture

Each web app uses feature libraries with route-level code splitting and the same
generated client, authorization-view helpers, localization, design tokens, analytics,
error model, and test utilities. Application shells remain distinct by persona.

| State class | Owner / persistence rule |
|-------------|--------------------------|
| Remote authoritative data | Query/cache layer; bounded stale time; invalidated by mutation/events; never treated as authorization truth |
| Authentication/session | Approved secure session integration; no token in insecure browser storage |
| Active context | Typed Tenant/Organization/Site state; context version sent and server verified |
| Permission/Authority/Entitlement view | Server response for UX only; hidden UI never grants access |
| Form draft | Local component/form state; sensitive draft persistence prohibited unless approved/encrypted |
| UI/transient state | Component or feature-local; no unrestricted global store |
| Preferences | Language, density, theme within safe non-sensitive storage |
| Analytics | Governed minimum-data event adapter with consent/purpose controls |
| Scanner offline state | Native encrypted store only; separate from web state architecture |

Error normalization maps stable API codes to safe localized messages, recovery
actions, and correlation references. Every feature implements default, loading,
empty, filtered-empty, success, validation, permission, Authority, Entitlement,
read-only, offline, stale, network, system error, warning, archived, and recovery states.

## Design-System Implementation Plan

- Design tokens have primitive, semantic, component, and Tenant-theme layers; build
  to CSS custom properties for web and typed constants for Scanner.
- Shared `ui-web` primitives satisfy keyboard, focus, name/state/value, contrast,
  text scale, reduced motion, touch targets, form validation, live-region, dialog,
  table, chart, and destructive-action contracts.
- Structural RTL changes flow/layout/directional icons/navigation; mixed content uses
  isolation and locale-aware date/number/phone formatting.
- Scanner domain components implement canonical shapes/text/icons plus optional
  audio/haptics, outdoor/high-contrast mode, auto-clear, bounded evaluating, slow,
  error, offline, queue, and confirmation states.
- QR component owns quiet zone, sizing, contrast, fullscreen, print, expiry/revocation,
  and branding validation.
- Theme publication runs automated contrast, token-schema, QR rendering, screenshot,
  RTL, and semantic-status checks; invalid themes use approved safe fallback.
- Visual regression runs across apps, languages, directions, themes, breakpoints,
  text scaling, reduced motion, and scanner field modes.

## Security and Privacy Plan

### Security Controls

- Zero Trust and deny-by-default across user, Device, service, job, file, and support boundaries.
- TLS for transit; approved encryption at rest; secrets manager, rotation, workload
  identity, no credentials in source/images/logs; separate environment secrets.
- Gateway/WAF, validated CORS, CSRF defenses for browser session pattern, CSP, secure
  headers, output encoding, request/schema validation, body/file limits, and bounded rate limits.
- MFA/step-up, token/session rotation/revocation, Device enrollment/revocation,
  app-integrity path, least-privilege database/storage/queue/cluster roles.
- Software composition, secret, SAST, container, IaC, license, and image-signature/
  provenance checks; patch policy and emergency response.
- Security events and audit evidence are correlated but stored/retained/accessed under
  separate purposes; alert on cross-Tenant attempts, privilege escalation, replay,
  Device anomalies, support access, export, config, and audit gaps.

### Privacy Controls

- Data inventory maps purpose, classification, source, controller/owner, allowed roles,
  display/masking, QR/event/log/analytics exclusion, export, lifecycle, and legal hold.
- Visitor flow collects only policy-required data; Scanner receives minimum operational
  fields; QR is opaque; logs/traces redact tokens, credential values, documents,
  restrictions, and unnecessary contacts.
- Sensitive search/report/export fields use explicit field-level Authority and audit.
- Support sessions are visible, purpose-bound, scoped, time-limited, revocable, and audited.
- Correction, export, anonymization/deletion, legal hold, incident evidence, EXIF
  removal, and offboarding are explicit workflows. No undocumented deletion schedule runs.
- OD-003 and qualified regional/legal review approve production lifecycle/hosting rules;
  the plan asserts no legal compliance conclusion.

## Threat Model

Detailed threats, trust boundaries, mitigations, verification, and owners are in
[threat-model.md](threat-model.md). Required threat classes include cross-Tenant
leakage, broken object/function authorization, privilege escalation, QR forgery/
replay/theft, session/Device theft, offline extraction/tamper/stale decisions, API
abuse/rate-limit bypass/injection, malicious upload/export abuse, insider/support
misuse, audit/configuration manipulation, denial of service, provider compromise,
and supply-chain compromise.

## Observability Plan

- Generate/propagate correlation and trace context through web, Scanner, API, outbox,
  workers, providers, sync, report, and audit. Causation links asynchronous work.
- Structured logs use event name, severity, app/module, environment, Tenant/scope
  identifiers when permitted, correlation, safe resource reference, outcome/error
  code, duration, and redaction classification.
- Metrics cover request latency/error/saturation, scan decision percentiles/outcomes,
  confirmation/Movement integrity, queue/outbox lag, retries/dead letters, database
  locks/queries/connections, Redis/cache, storage/provider status, Device health,
  bundle freshness, offline queue/sync/conflict, notifications, report freshness,
  authorization denials, and audit completeness.
- Traces exclude raw QR, access/refresh tokens, passwords, API keys, full documents,
  sensitive restrictions, and unnecessary contact data.
- Health checks distinguish liveness from readiness and dependency degradation;
  readiness fails when critical authoritative dependencies are unsafe.
- Alerts link to owners/runbooks, have severity/deduplication/escalation, and are tested.

## Testing Plan

The complete matrix is in [test-strategy.md](test-strategy.md).

| Level | Mandatory coverage |
|-------|--------------------|
| Unit | Invariants, policy/reasons, Authority/Entitlement, Pass/Credential, Confirmation/Movement, configuration, metrics, failures |
| Integration | PostgreSQL/locks/transactions, Redis TTL/reservations, outbox/queue, object storage, OIDC/provider adapters, migrations |
| API contract | AuthN/Z, Tenant isolation, validation, errors, idempotency, pagination/filtering, rate limits, concurrency, compatibility |
| Web component | All states, forms, permissions/entitlements, Arabic/RTL, accessibility, responsive/theme/QR/print |
| Scanner | Enrollment/revocation, Operator/Shift, capture/outcomes, duplicate/confirmation, offline/restart/sync/conflict, field conditions |
| End-to-end | Complete Organization → Invitation → Pass → Scan → Decision → Confirmation → Movement → Report → Audit chain |
| Security | OWASP web/API, BOLA/BFLA, replay, leakage, session/MFA, Device/offline/file/export/support/config/audit abuse, penetration |
| Non-functional | P50/P95/P99, load/stress/soak/scalability, large datasets, recovery, backup restore, rollback, accessibility/localization |

Every FR/NFR maps to a component and one or more test IDs. Critical/high-risk paths
cannot release on manual testing alone. Flaky tests require owner and expiry.

## CI/CD Plan

```text
Commit
→ Format/Lint/Type/Boundary/Secret/License checks
→ Unit/Component/Accessibility/Localization tests
→ SAST/Dependency/IaC/Container scans
→ Build and OpenAPI compatibility
→ PostgreSQL/Redis/Storage integration and migration tests
→ Package signed immutable artifacts
→ Deploy Test → Smoke/API/E2E/Scanner automation
→ Performance/security/visual/field suites as stage requires
→ UAT approval → Staging → Production progressive rollout
→ Post-release verification → Monitor
```

- Critical failure blocks promotion. High vulnerability/defect needs formal acceptance.
- Artifacts are immutable, signed where supported, traced to source/lockfile/test evidence.
- Database/config/API/event/design-system compatibility gates precede production.
- Production deployment requires change record, migration/recovery plan, monitoring/
  alert/runbook readiness, release notes, support handoff, rollback trigger, and approver.
- Emergency changes still add tests, documents, audit, and follow-up review.

## Environment and Deployment Plan

Detailed environment, network, rollout, recovery, and ownership design is in
[deployment.md](deployment.md).

| Environment | Purpose | Data rule |
|-------------|---------|-----------|
| Local | Developer integration with containers/emulators | Synthetic only |
| Development | Shared continuous integration | Synthetic/generated; no uncontrolled production copy |
| QA/Test | Automated integration, migration, security, accessibility | Versioned synthetic/reference datasets |
| UAT | Pilot workflow and customer acceptance | Approved masked/synthetic Tenant-safe data only |
| Staging | Production-like release rehearsal | Production-shaped synthetic/masked with approval |
| Production | Live isolated service | Governed production data and support controls |
| Disaster Recovery | Recovery/failover exercises and emergency service | Replicated/encrypted according to OD-002 and privacy decisions |

Use IaC, separate accounts/clusters for production/DR vs non-production, environment-
specific secrets/configuration/databases/storage/monitoring, API gateway/load balancer/
CDN, network policies, autoscaling after measurement, feature flags, semantic
versioning, and blue/green or rolling progressive deployment with rollback triggers.

## Backup and Disaster-Recovery Plan

- PostgreSQL automated encrypted backups and point-in-time recovery capability.
- Object storage version/lifecycle/replication or equivalent recovery; configuration
  and infrastructure source-controlled; secret recovery follows controlled reissue.
- Pre-migration backup verification for high-risk changes; restore tests use isolated
  targets and verify referential/audit/Movement/configuration/file integrity.
- DR runbooks define detection, authority, failover, data-loss assessment,
  communication, return-to-primary, evidence, and post-incident review.
- OD-002 supplies the R1 planning values for RPO/RTO, backup retention, exercise
  frequency, DR topology, and degraded Scanner boundaries. The actual production
  region and measured clean-environment recovery evidence remain go-live gates.

## Performance-Validation Plan

For Invitation creation, Pass open/QR readiness, credential resolution, Access
Decision, Confirmation, Scanner Ready return, concurrent single-use scans, dashboard,
search, reports, exports, imports, offline sync, notifications, and large Tenant data:

1. Define start/end measurement point and client/server/network decomposition.
2. Define realistic Tenant/Organization/Site/Scanner/user/data mix and burst/steady workload.
3. Measure P50/P95/P99, throughput, error/timeout/duplicate rate, queueing, resource
   saturation, lock contention, cache behavior, and recovery.
4. Test normal, peak, degraded dependency, weak network, offline/reconnect, and failover.
5. Compare to approved usability targets and provisional PRD benchmarks.
6. Record failure threshold, scaling trigger, capacity headroom, owner, evidence, and approval.
7. Block regression above approved benchmark unless governance accepts it.

OD-001 supplies the measurable R1 workload, latency, throughput, concurrency,
dataset, capacity, and failure thresholds. Load-test evidence and qualified
revalidation remain go-live gates.

## Delivery Slices and Dependency Order

Each slice delivers domain behavior, migration, contract, authorization, UI,
audit/analytics events, tests, telemetry, docs, runbooks where applicable, and
acceptance evidence. Foundation controls are implemented early and exercised by all
later slices; hardening is continuous, with Slice 11 completing release evidence.

| Slice | Vertical outcome | Depends on | Independent acceptance checkpoint |
|-------|------------------|------------|----------------------------------|
| 0 — Engineering Foundation | Monorepo, configs, CI, local containers, observability/secrets/ADR/docs baseline | None | Clean build/test/scan, local environment, boundary enforcement |
| 1 — Tenant & Authentication | OIDC adapter, Tenant/Organization, membership, Role/Permission/Authority/Entitlement, audit/isolation | 0 | Positive/negative Tenant and authorization matrix |
| 2 — Site & Configuration | Site/Zone/Access Point, config schemas/inheritance/version/publish/rollback, Admin context | 1 | Publish/simulate/rollback with floors and context safety |
| 3 — Identity & Host | Account/Identity separation, relationships, units/households, host Authority, imports/data quality | 1–2 | Accountless Identity and active/expired host eligibility |
| 4 — Invitation & Approval | Host flow, approval policies/queue, visitor completion, notifications | 1–3 | Valid/pending/rejected/expired/unavailable approver and delivery retry |
| 5 — Pass & QR Credential | Pass/Credential lifecycle, secure link/QR, revoke/reschedule/reissue/usage | 4 | Separate lifecycle, privacy, replay/revocation, Arabic/RTL/a11y |
| 6 — Scanner Online | Device enrollment/revocation, Operator/Shift, capture, Attempt, policy, Decision/reasons/errors | 1–2,5 | All outcomes, field spike, unauthorized Device/Operator, fail-secure |
| 7 — Confirmation & Movement | Confirmation, Entry/Exit, idempotency/concurrency, Occupancy, reconciliation | 6 | No Movement on ALLOW, duplicate/concurrent safety, corrections |
| 8 — Restrictions/Review/Incidents | Restriction, Review/Warning, Override, incident/evidence | 3,6–7 | Least-privilege escalation/override and minimum exposure |
| 9 — Offline Scanner | Bundle, encrypted local state, queue/sync/conflict/restart/revocation | 2,5–8 plus Security gate | Approved offline continuity and reconciliation; high-risk online-only |
| 10 — Reporting & Operations | Dashboards/reports/exports/audit/device health/usage/support sessions | 1–9 | Metric integrity, freshness/confidence, scoped export/support |
| 11 — Production Hardening | Performance/security/a11y/Arabic/field/DR/rollback/UAT/runbooks/docs/readiness | All | Constitution release gate and paid-pilot acceptance |

## Risk Register

| Risk | P | Impact | Detection | Prevention | Mitigation | Owner | Trigger | Residual / Acceptance |
|------|---|--------|-----------|------------|------------|-------|---------|-----------------------|
| Cross-Tenant leakage | M | Critical | Isolation tests, security telemetry, review | Mandatory context/constraints/scoped adapters | Disable path, incident, rotate/export review | Security + Module Owner | Any cross-scope evidence | Low; Security acceptance only |
| Excessive Authority | M | Critical | Matrix tests, grant review, anomaly alerts | Separate Permission/Authority/Entitlement, expiry, step-up | Revoke, review affected actions | Security/Product | Out-of-scope action or stale grant | Low; Security Owner |
| Premature microservices | M | High | Architecture review, deployment count | ADR-002 modular monolith | Merge service/reduce boundary; extraction only by evidence | Architecture | Proposed new deployable | Low; Architecture approval |
| Over-generalized domain | M | High | Complexity/traceability review | Proven abstractions and explicit modules | Remove abstraction, migration adapter | Architecture/Product | Cross-domain generic model | Medium; Product/Architecture |
| Migration lock/downtime | M | High | Rehearsal, lock/query monitoring | Expand/contract, bounded backfills | Abort/corrective-forward/restore | Data/Operations | Threshold exceeded | Medium; Release authority |
| QR forgery/replay/concurrency | M | Critical | Security/concurrency tests, anomaly metrics | Opaque entropy, digest, atomic reservation | Revoke/rotate, incident, policy tighten | Security/Access | Duplicate or invalid usage | Low; Security |
| Offline stale/tampered decision | M | Critical | Bundle/clock/sync telemetry, field tests | Signed scoped expiry, Device binding, online-only high risk | Block offline, revoke Device, reconcile | Security/Scanner | Invalid bundle/clock/conflict | Medium; Security/Pilot Owner |
| Scanner hardware/field limits | H | High | Mandatory device spike and field suite | Approved device matrix, native Scanner UX | Change device/library; Flutter reevaluation | Scanner/QA/Ops | Benchmark or field failure | Medium; Pilot Owner |
| Weak connectivity/provider outage | H | High | Synthetic probes, provider/queue telemetry | Online-first degraded design, adapters/outbox | Controlled offline, retry/fallback, runbook | Operations | Error/latency/queue threshold | Medium; Operations |
| Notification failure/duplication | H | Medium | Attempt/dead-letter metrics | Outbox, idempotency, bounded retry | Alternate channel/manual recovery | Notifications/Ops | Dead-letter or delivery target miss | Low; Product/Ops |
| Configuration misuse | M | Critical | Simulation/validation/audit/alerts | Floors, approvals, versioning, separation duties | Safe prior version, publish correction | Configuration/Security | Invalid/risky publish | Low; Security/Product |
| White-label a11y/QR failure | M | High | Automated theme/visual/QR checks | Token floors and safe fallback | Reject theme/fallback | Design System/QA | Publication validation fail | Low; Design authority |
| Arabic/RTL defect | M | High | Localization/visual/usability tests | Structural RTL shared primitives | Block release, fix component/content | UX/Frontend/QA | Critical-flow failure | Low; Product/UX |
| Audit incompleteness/manipulation | M | Critical | Completeness reconciliation, append checks | Transactional audit/outbox, restricted roles | Block release, incident/rebuild evidence | Audit/Security | Missing/mutated evidence | Low; Security/Auditor |
| Reporting inconsistency | M | High | Metric reconciliation/freshness tests | Registry, evidence separation, versioned formulas | Qualify confidence, correct aggregate | Analytics/Product | Divergence threshold | Low; Metric Owner |
| Large dataset regression | M | High | Benchmark/query/lock dashboards | Bounded APIs/indexes/async work | Add index/read model/scale worker | Data/Performance | OD-001 threshold | Medium; Architecture/Product |
| Malicious file upload/export abuse | M | Critical | Scan/DLP/security tests/alerts | Quarantine, limits, auth, masking, short links | Delete/quarantine/revoke/incident | Files/Security | Malware/unauthorized export | Low; Security/Privacy |
| Dependency/supply-chain issue | M | Critical | SCA, provenance, release monitoring | Minimal approved deps, lock/digests/signing | Patch/replace/disable | Platform/Security | Critical advisory | Medium; Security |
| Environment drift/failed rollback | M | High | IaC diff, rehearsal, post-check | Immutable IaC, compatibility, rollback triggers | Rollback/corrective deploy/DR | Platform/Ops | Drift or failed verification | Medium; Release authority |
| Insufficient operational ownership | M | High | Readiness checklist/on-call drills | Owners/runbooks/training/alerts | Delay go-live, assign support | Operations/Product | Missing owner/runbook | Low; Pilot Owner |
| Missing legal/privacy decision | H | High | OD-003 gate review | No legal claims or undocumented deletion | Block production data; qualified review | Privacy/Product | Gate incomplete | Medium; Privacy Owner |
| Unapproved numerical target | H | High | OD-001/002 gate and plan check | Mark provisional; benchmark evidence | Block freeze/go-live | Product/Architecture/Ops | Gate incomplete | Medium; accountable decision owner |

## Open Decisions and Clarification Markers

| ID | Decision / marker | Owner | Due gate | Status |
|----|-------------------|-------|----------|--------|
| OD-001 | Performance, scale, concurrency and capacity baseline | Product, Architecture, QA, Pilot Owner | Revalidate before go-live | Recommended R1 planning baseline accepted 2026-07-23; non-contractual |
| OD-002 | Availability, RPO/RTO, backup/restore and degraded-mode baseline | Product, Operations, Security, Architecture, Pilot Owner | Revalidate before go-live | Recommended R1 planning baseline accepted 2026-07-23; recovery evidence pending |
| OD-003 | Purpose-specific retention/deletion/legal-hold/export/queue/audit schedules | Privacy Owner, Security, Product, applicable legal reviewer | Before production personal data | Recommended minimum-data baseline accepted 2026-07-23; qualified regional review pending |
| ADR-005 | OIDC provider | Security, Platform, Procurement/Product | Before auth integration acceptance | Provider-neutral architecture accepted |
| ADR-008 | Online credential crypto/encoding/key profile | Security | Before Slice 5 freeze | Opaque profile architecture accepted |
| ADR-009 | Offline bundle encryption/signature/local-key profile | Security, Scanner | Before Slice 9 | Offline may remain disabled |
| ADR-011 | Object/messaging providers and regions | Security, Privacy, Operations, Product | Before provider acceptance | Adapter architecture accepted |
| ADR-012/013 | Telemetry backend, cloud provider/region and DR topology | Platform, Security, Privacy, Finance/Product | Before Staging procurement | Portable architecture accepted |

No other technical-context clarification remains after Phase 0 research. Missing
approval blocks its dependent slice/gate and is not permission to choose a default.

## Traceability Matrix

The detailed requirement → component → contract/data → test → operations mapping is
in [traceability.md](traceability.md). Core mapping:

| Spec group | Owning contexts | Contract areas | Test focus |
|------------|-----------------|----------------|------------|
| FR-TEN/AUTH/AUTHZ/SUP | Tenancy, Authentication, Access Control, Support | auth, tenants, authorities, support sessions | Tenant isolation, MFA/session, matrix, support scope |
| FR-ID/INV | Identity, Invitation/Approval | identities, relationships, invitations, approvals | Accountless/relationship/import/approval/recovery |
| FR-PASS/CRED/POL/DEC | Pass/Credential, Policy/Decision | passes, credentials, scans | Lifecycle, privacy, reason, replay, concurrency, errors |
| FR-SCAN/CONF/MOV/OFF | Scanner, Confirmation/Movement, Offline Sync | devices, shifts, scans, confirmations, movements, sync | Device/operator/field/idempotency/offline/reconciliation |
| FR-RES/NOT | Restrictions/Review/Incidents, Notifications | restrictions, reviews, overrides, incidents, notifications | Least privilege, exposure, incident, retry/isolation |
| FR-CFG/SUB | Configuration, Commercial Entitlements | configuration, subscriptions, entitlements, usage | Versions/floors/inheritance/safe limitation |
| FR-REP/AUD/PRIV | Reporting, Audit, Files/Privacy | reports, exports, audit, files | Metric integrity, masking, export, append evidence |
| FR-I18N/ACC/OPS + NFRs | All apps/platform | cross-cutting | Arabic/RTL/a11y/performance/recovery/observability/release |

## Developer Quick Start

The runnable validation guide is [quickstart.md](quickstart.md). It covers toolchain,
local dependencies, environment bootstrap, migrations/seeds, app/API/worker/Scanner
launch, contract generation, test suites, and expected end-to-end outcomes without
including implementation bodies or detailed tasks.

## Documentation Update Plan

Each slice updates:

- Decision Register, Change Log, Version History, dependencies and Traceability Matrix.
- Architecture/module/data/API/security/privacy/threat-model documents and ADR status.
- Design tokens/components/content/localization and screen-state evidence where changed.
- Test cases/results, performance/security/accessibility/localization/field reports.
- Deployment/migration/recovery/configuration/monitoring/alert/runbook/release notes.
- Admin, Host, Visitor, Guard, Platform, privacy, audit, support, integration, and
  customer/pilot documentation applicable to the slice.
- AI handoff with decisions, assumptions, risks, artifacts, and continuation steps.

Documentation has explicit owner, purpose, scope, version, status, dependencies,
related documents, review date, and change history. The implementation cannot mark a
slice or release complete while required documentation/evidence is stale.

## Project Structure

### Documentation (this feature)

```text
specs/001-community-visitor-access/
├── spec.md
├── plan.md
├── research.md
├── architecture.md
├── data-model.md
├── threat-model.md
├── test-strategy.md
├── deployment.md
├── traceability.md
├── quickstart.md
├── adrs/
│   ├── README.md
│   └── 001-*.md ... 014-*.md
├── contracts/
│   └── openapi.yaml
└── checklists/
    └── requirements.md
```

### Source Code (repository root)

The planned source tree is the Nx structure defined in **Repository Structure**.
No implementation files or `tasks.md` are generated by this command.

## Complexity Tracking

No constitutional violation requires an exception. The modular monolith, worker
deployment, explicit SQL for transaction hotspots, and conditional offline subsystem
are justified architecture choices documented in ADR-002, ADR-006, ADR-008, and
ADR-009; none weaken security, tenancy, audit, UX, accessibility, or traceability.
