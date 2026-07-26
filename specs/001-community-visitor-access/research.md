# PassOS R1 Architecture Research and Decisions

**Feature**: `001-community-visitor-access`  
**Date**: 2026-07-19  
**Status**: Complete for Phase 0; approval-gated vendor, legal, SLA, and cryptographic
profiles remain recorded decisions rather than invented commitments.

## Source Review

The research applies the Master Handoff precedence and preserves Phase 0 decisions
DEC-001–DEC-030, Business Architecture decisions BA-DEC-001–BA-DEC-025, the Phase 5
R1 scope and open-decision register, and the Phase 6–20 implementation contracts.
The requested source folder is absent; the governed corpus is
`Docs/PRD/Pass OS .md Data Base`, consistent with the constitution and specification.

Current official platform references were checked for time-sensitive compatibility:

- [Node.js release status](https://nodejs.org/en/about/previous-releases): Node 24 is
  LTS in July 2026; production uses LTS rather than Node 26 Current.
- [React versions](https://react.dev/versions): React 19.2 is the current documented
  stable line.
- [NestJS 11 migration guide](https://docs.nestjs.com/migration-guide): NestJS 11
  supports Node 20+ and recommends the latest LTS.
- [React Native versions](https://reactnative.dev/versions): React Native 0.86 is an
  active release; 0.87 is not stable until August 2026.
- [Nx Nest support](https://nx.dev/docs/technologies/node/nest/introduction) and
  [Nx React Native support](https://nx.dev/docs/technologies/react/react-native/introduction)
  confirm current NestJS 11 and React Native integration.
- [PostgreSQL version policy](https://www.postgresql.org/support/versioning/):
  PostgreSQL 18 is supported through 2030 and is the R1 baseline.

Exact dependency minors and patches MUST be locked in the repository lockfile and
container manifests at scaffold time after license, vulnerability, and compatibility
review. Floating production versions are prohibited.

## Decision 1 — Repository and Build System

**Decision**: Use one pnpm workspace managed by Nx in integrated-monorepo mode.

**Rationale**: The product has three React applications, one React Native scanner,
NestJS API/workers, shared contracts, design tokens, localization, authorization,
and test utilities. Nx supplies enforceable module boundaries, affected builds,
task caching, and first-party integration for React, NestJS, and React Native while
pnpm supplies deterministic workspace dependency management.

**Alternatives considered**:

- Separate repositories: rejected because canonical types, UI contracts, and release
  governance would drift.
- pnpm workspaces without a task graph: viable but weaker boundary and affected-CI
  enforcement for this number of applications.
- Turborepo: viable task runner, but Nx has broader integrated generators and boundary
  rules for the chosen stack.

## Decision 2 — R1 Deployment Architecture

**Decision**: Implement a modular monolith API plus separately deployed worker
processes. Preserve bounded modules and ports so selected workloads can be extracted
later without changing domain semantics or contracts.

**Rationale**: Invitation, credential, decision, confirmation, Movement, entitlement,
configuration, and audit workflows need strong transactional consistency. A modular
deployment minimizes distributed failure modes and operations cost for the pilot
while workers independently scale asynchronous workloads.

**Alternatives considered**:

- Full microservices: rejected for R1 due transaction complexity, operational cost,
  test surface, and premature failure boundaries.
- One undifferentiated application: rejected because it would hide module ownership
  and prevent safe extraction.
- Selective services now: deferred until measured scale or security isolation evidence
  justifies extraction.

## Decision 3 — Runtime and Web Stack

**Decision**: Node.js 24 LTS, TypeScript with strict mode, NestJS 11 using Fastify,
React 19.2 with Vite, React Router, a server-state query library, and generated
OpenAPI clients. The exact TypeScript-compatible patch set is pinned at scaffold.

**Rationale**: This is the current supported LTS/stable combination. Fastify is a
Nest-supported adapter suited to the latency-sensitive scan API. Vite produces
separate authenticated SPAs without introducing unnecessary server-component or SSR
complexity; the accountless Pass does not depend on search-engine indexing.

**Alternatives considered**:

- Express adapter: broader middleware ecosystem but lower performance and no R1 need
  that outweighs Fastify.
- Next.js/React server components: rejected because the product is API-first and the
  extra server-rendering boundary increases deployment and security complexity.
- Vanilla browser application: rejected by approved direction and maintainability needs.

## Decision 4 — Unified Mobile Framework

**Decision**: Expo SDK 55 with React Native 0.83, Android and iPhone from Release 1,
using the New Architecture and Hermes. One PassOS Mobile binary provides a minimum-data Pass mode
and a permission-controlled Staff mode. The staff scanner remains a native
operational state machine, not shared web UI. A device spike MUST validate both
platforms, camera, low-light/outdoor throughput, platform-protected encrypted
storage, app/deep links, background synchronization, accessibility, Arabic/RTL,
sound, haptics, and battery before mobile qualification is accepted.

**Rationale**: Expo preserves TypeScript and React Native skills while providing a
governed package compatibility set, app configuration, development builds,
Continuous Native Generation, EAS Build/Submit/Update, and supported modules for
camera QR capture, secure storage, SQLite, notifications, deep links, screen
capture controls, brightness, localization, and haptics. Development builds retain
custom native capability and avoid treating Expo Go as a production runtime. Expo
SDK 55 officially maps to React Native 0.83 and React 19.2. Android builds require
the governed JDK/Android SDK toolchain; iPhone local builds require macOS/Xcode,
while EAS provides governed remote Android/iOS builds and signing workflows.

**Alternatives considered**:

- Flutter: strong rendering and tooling but introduces Dart, duplicate domain/client
  skills, and a separate package ecosystem. It remains the fallback if the mandatory
  device spike fails its approved thresholds.
- Responsive PWA: rejected because secure device identity, reliable camera control,
  encrypted offline queues, background sync, and managed-device behavior are core.
- Separate user and scanner binaries: rejected for R1 because the owner selected one
  application; it remains an option if store policy, device-management, or field
  qualification demonstrates that separation is required.
- Bare React Native CLI 0.86: superseded by the owner-approved Expo requirement.
  Expo SDK 55's official React Native 0.83 compatibility line is used instead of an
  unsupported Expo/React Native version combination.

## Decision 5 — Authoritative Storage

**Decision**: PostgreSQL 18 current minor is the authoritative transactional and
initial reporting database. Redis is non-authoritative. S3-compatible object storage
is accessed through a provider-neutral adapter. Scanner-local SQLite is restricted to
encrypted offline bundle metadata, queues, and minimum cached policy data.

**Rationale**: PostgreSQL supports transactions, constraints, locks, JSONB for
schema-governed payloads, full audit relationships, and operational reporting. The
five-year supported major provides a suitable pilot-to-production horizon.

**Alternatives considered**:

- SQLite as platform database: prohibited and insufficient for concurrency/tenancy.
- Document database: rejected because canonical relationships and integrity dominate.
- Redis as primary store: prohibited for authoritative evidence.

## Decision 6 — Database Access and Migrations

**Decision**: Use TypeORM behind repository ports for general persistence and
version-controlled migrations. Use explicit parameterized SQL repositories for scan,
confirmation, Movement, reconciliation, reporting, and migration operations where
locking/query control is safety-critical. Domain objects do not import ORM entities.

**Rationale**: Nest integration, transactions, migrations, and broad maintainability
serve standard modules, while explicit SQL prevents ORM abstraction from obscuring
row locking, atomic reservations, tenant predicates, and reporting plans.

**Alternatives considered**:

- Prisma: strong developer tooling, but lower-level concurrency paths would still
  require raw SQL and a second migration discipline.
- Pure SQL/query builder everywhere: maximum control but higher routine mapping cost.
- Active Record entities in domain code: rejected because persistence would leak
  into domain boundaries.

## Decision 7 — Authentication Provider Boundary

**Decision**: Integrate a standards-based OAuth2/OIDC provider through a PassOS
identity adapter. The provider authenticates credentials, MFA, and primary sessions;
PassOS owns Account linking, tenant membership, permission, Authority, Entitlement,
step-up policy, support-session grants, Scanner Device identity, and audit evidence.
Provider procurement remains approval-gated; no provider-specific domain types enter
the core.

**Alternatives considered**:

- Custom password/token service: rejected for security and lifecycle risk.
- Provider-specific authorization: rejected because PassOS scope and entitlement
  semantics are canonical and must remain portable.

## Decision 8 — Authorization

**Decision**: Implement a central server-side authorization service and reusable
policy-enforcement guard. Every operation evaluates active Tenant, Organization,
subscription/grace, Entitlement, Account/Device state, Permission, scoped Authority,
resource ownership/state, applicable policy, and step-up. PostgreSQL remains the
source of Authority truth; Redis may cache versioned decisions with fail-closed
invalidation and short TTLs.

**Alternatives considered**:

- UI-only rules: prohibited.
- Role-only RBAC: rejected because Authority and Entitlement are distinct.
- External policy engine in R1: deferred; it adds a runtime dependency before policy
  semantics and workload are proven.

## Decision 9 — API and Contract Workflow

**Decision**: Contract-first REST/JSON APIs under `/v1`, OpenAPI 3.1 source control,
approved response envelope, stable errors/correlation IDs, cursor pagination for
high-volume streams, idempotency keys for repeatable mutations, and generated web/
scanner clients. Persistence models are never exported.

**Alternatives considered**:

- GraphQL: rejected for R1 because REST contracts align with approved architecture,
  device/offline workflows, auditing, rate limits, and generated clients.
- Shared handwritten client types: rejected due contract drift.

## Decision 10 — Domain Events, Outbox, and Queue

**Decision**: Raise in-process domain events inside module transactions, persist
external work in a PostgreSQL transactional outbox, and dispatch idempotent BullMQ
jobs through Redis to worker processes. The outbox is authoritative; queue delivery
is at-least-once and every consumer uses event/idempotency identifiers. A broker port
allows later migration to a managed message bus.

**Rationale**: This avoids dual-write loss while supporting notification, import,
export, reporting, file scan, retention, configuration publication, synchronization,
and reconciliation workloads. BullMQ documents retry and idempotent job patterns.

**Alternatives considered**:

- In-process only: rejected for crash recovery and long-running jobs.
- Managed broker immediately: provider and workload are not approved; operational
  overhead is unjustified for the pilot.
- Queue without outbox: rejected due database/queue dual-write failure.

## Decision 11 — Redis Boundaries

**Decision**: Redis may hold rate-limit counters, short-lived session/token support,
idempotency state, cache entries, queue state, and temporary scan/confirmation
reservations. Keys MUST include environment and Tenant scope where applicable, carry
bounded TTLs, and be reconstructable. Redis loss cannot erase Pass, Decision,
Movement, Audit, Authority, Entitlement, or Configuration truth.

## Decision 12 — QR Credential Profile

**Decision**: Default R1 online QR is an opaque, high-entropy credential reference.
Only a keyed lookup digest and metadata are stored; raw credential values are never
logged. Credential rotation, version, validity, revocation, usage limits, replay,
wrong-scope checks, and deterministic QR rendering are separate from Pass state.
The precise entropy, digest, encoding, and key-rotation profile requires Security
approval in ADR-012 before credential implementation freezes.

**Alternatives considered**:

- Personal-data payload: prohibited.
- Self-contained signed credential as default: adds offline exposure and revocation
  complexity; retained only for an approved offline profile.
- Static record identifier: rejected for enumeration and replay risk.

## Decision 13 — Scan and Confirmation Consistency

**Decision**: Scan validation uses a PostgreSQL transaction that records Scan Attempt,
resolves the scoped Credential/Pass, validates Device/Operator, evaluates policy,
atomically reserves usage/capacity where needed, records Access Decision and reason,
then creates a short-lived confirmation opportunity. Confirmation is a distinct
idempotent transaction that revalidates reservation/context and appends Movement.

**Alternatives considered**:

- Redis-only reservation: rejected because it cannot be authoritative.
- Create Movement on ALLOW: prohibited.
- Optimistic retry without locking for single-use paths: rejected due double acceptance.

## Decision 14 — Offline Bundle and Local Storage

**Decision**: Offline is feature/risk gated. A device-bound, signed, versioned,
minimum-data bundle is stored in encrypted SQLite; encryption keys are protected by
Android Keystore, hardware-backed where supported. Local events form an encrypted,
append-oriented queue with device time, monotonic ordering evidence, idempotency ID,
bundle/policy version, and sync status. The exact bundle signature/encryption profile
requires Security approval and a field prototype before Slice 9.

**Alternatives considered**:

- Full Tenant replica: prohibited.
- Plain SQLite/AsyncStorage: rejected for sensitive offline evidence.
- Unlimited offline validity: prohibited.

## Decision 15 — Configuration Schema

**Decision**: Define configuration schemas with JSON Schema 2020-12 and versioned
domain metadata, store validated payloads in PostgreSQL JSONB, and generate typed
TypeScript accessors. Resolution order is platform → Tenant → Organization → Site →
Access Point. Published versions are immutable; rollback publishes a new version.

**Alternatives considered**:

- Unvalidated JSON: prohibited.
- One relational table per configuration property: inflexible for versioned schemas.
- Customer code forks: prohibited.

## Decision 16 — Files and Object Storage

**Decision**: Use an S3-compatible storage port with Tenant-scoped opaque keys,
PostgreSQL metadata, server-authorized short-lived links, validation, size/type limits,
malware scanning, checksum/integrity, metadata removal where required, lifecycle,
legal hold, and audit. The cloud provider is an infrastructure ADR, not a domain choice.

## Decision 17 — Notifications

**Decision**: Use provider adapters and versioned Arabic/English templates. Persist
notification intent with the business transaction via outbox; workers apply bounded
timeout/retry/backoff, channel fallback only when configured, delivery status,
dead-letter review, and duplicate protection. Provider failure never rolls back Pass
issuance or changes Access Decisions.

## Decision 18 — Frontend State and Design System

**Decision**: Separate remote server state, session/context, form drafts, local UI
state, preferences, analytics, and Scanner offline state. Do not use one unrestricted
global store. Web design tokens compile to CSS custom properties; shared accessible
primitives implement Phase 7/8 contracts, structural RTL, safe white-label validation,
QR print/display rules, and full state matrices.

## Decision 19 — Reporting

**Decision**: R1 reporting reads Tenant-filtered PostgreSQL views and maintained
aggregates; read replicas may be introduced after measurement. Large reports/exports
run asynchronously. Metric definitions, formula versions, freshness, confidence,
masking, drill-down, and ownership are versioned. A warehouse is deferred.

## Decision 20 — Observability

**Decision**: Instrument Node, web, workers, and Scanner with OpenTelemetry-compatible
traces/metrics, structured JSON logs, correlation/causation IDs, health/readiness,
queue/job/device/bundle monitoring, and security/audit event separation. Exporters
remain vendor-neutral; the deployment ADR selects storage/visualization providers.

## Decision 21 — Testing Toolchain

**Decision**: Vitest for TypeScript domain/application/web units, React Testing
Library and axe for web components/accessibility, Playwright for web E2E/visual,
Jest plus React Native Testing Library for Scanner units/components, Detox for native
E2E, Testcontainers for PostgreSQL/Redis/object-storage integration, OpenAPI schema
compatibility tests, and k6 for load/concurrency. Security scanning and manual field/
penetration testing complement automation.

## Decision 22 — Deployment and Kubernetes Strategy

**Decision**: Containerize API/workers/web applications and deploy with Helm-managed
Kubernetes manifests through Infrastructure as Code. Production and disaster recovery
use isolated clusters/accounts from non-production; each environment has separate
secrets, configuration, databases, object-storage boundaries, and observability.
Tenants are logical application/data isolation boundaries, not Kubernetes namespaces.
Cloud provider and region remain an approved infrastructure/privacy decision.

## Decision 23 — Feature Flags and Entitlements

**Decision**: R1 uses the governed PassOS Configuration Engine for release flags,
modules, entitlements, security profiles, and eligibility. A third-party feature-flag
SaaS is not needed initially. Evaluation is server-side and versioned; client flags
only improve UX.

## Decision 24 — Backup and Recovery

**Decision**: Implement encrypted automated PostgreSQL backups with point-in-time
recovery capability, object-version/lifecycle recovery, configuration export,
secrets-recovery runbooks, migration prechecks, restore exercises, DR environment,
failover/communication runbooks, and evidence capture. OD-002 governs numeric RTO,
RPO, retention, and exercise frequency before implementation freeze.

## Decision 25 — Performance Validation

**Decision**: Preserve approved usability metrics and treat PRD latency figures as
provisional pilot benchmarks. Phase 1 defines workload models and measurement points;
OD-001 must approve final targets before implementation freeze. Report P50/P95/P99,
error rate, resource saturation, queueing, duplicate behavior, and recovery for each
critical flow. No benchmark silently becomes a contractual SLA.

## Decision 26 — Privacy Lifecycle

**Decision**: Implement classification, purpose, masking, export, correction,
anonymization/deletion workflow, legal hold, support visibility, and lifecycle hooks,
but do not activate undocumented production deletion schedules. OD-003 requires the
Privacy Owner to approve schedules and applicable regional/legal review before
production personal data.

## Dependency Governance

Every runtime dependency requires purpose, owner, license approval, maintained release
history, vulnerability monitoring, update policy, data-access review, and a removal/
replacement strategy. Renovation is scheduled; automatic production major upgrades
are prohibited. Lockfile and container digests are reviewed as release evidence.

## Remaining Approval Gates (Not Technical Unknowns)

| Gate | Required decision | Blocking point |
|------|-------------------|----------------|
| OD-001 | Final benchmark workload and target set | Before implementation freeze |
| OD-002 | Availability, RTO/RPO, backup/restore and degraded-mode targets | Before implementation freeze |
| OD-003 | Privacy retention/deletion/legal-hold schedules | Before production personal data |
| ADR-005 | Qualified OIDC provider procurement | Before authentication integration acceptance |
| ADR-012 | Online credential cryptographic profile | Before credential implementation freeze |
| ADR-014 | Offline bundle/local cryptographic profile | Before Slice 9 implementation |
| ADR-020/022 | Cloud, region, and observability backend | Before staging infrastructure procurement |
| ADR-017 | Messaging providers/channels | Before external delivery acceptance |

These gates do not change R1 scope or architecture boundaries. Failure to approve a
gate blocks the dependent slice rather than authorizing an invented default.
