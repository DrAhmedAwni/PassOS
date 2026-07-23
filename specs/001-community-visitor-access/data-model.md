# PassOS R1 Logical Data Model

**Purpose**: Phase 1 logical design. This is not migration SQL. Physical names,
partitioning, and storage tuning are finalized during implementation without changing
the ownership, invariants, or lifecycle described here.

## Global Record Conventions

Tenant-owned records contain `id` (UUID), `tenant_id`, explicit owning scope where
applicable, lifecycle status, `created_at`, `updated_at`, `version`, actor/source and
correlation references for material changes. Time uses UTC instants plus the relevant
IANA site/organization timezone for display and rule evaluation. Business references
are unique within Tenant or narrower explicit scope. Flexible payloads require schema
ID/version, validation, owner, size limit, migration and security classification.

Immutable evidence records do not use destructive update/delete. Corrections append
new evidence. Soft deletion is allowed only for approved directory/configuration
draft records; revocation/deactivation is preferred for governed access records.

## Commercial and Tenant Context

### CustomerAccount

- Fields: ID, legal/display reference, lifecycle, commercial owner, billing reference,
  support tier, region preference, created/updated metadata.
- Relationships: owns one or more Tenants; has Contracts/Subscriptions.
- Invariant: not a Tenant and grants no application Authority.

### Tenant

- Fields: ID, Customer Account ID, canonical name/reference, lifecycle, environment
  eligibility, default locale/timezone, limitation state, production-readiness state.
- Relationships: contains Organizations; scopes all Tenant-owned data.
- Invariant: top application security/data boundary; never represents a Property Renter.
- States: provisioning → active → limited → suspended → offboarding → closed.

### Organization

- Fields: ID, Tenant ID, name/reference, lifecycle, timezone, language set, owner IDs,
  configuration root, UAT/readiness state.
- Relationships: Tenant, Sites, memberships, policies, subscriptions/entitlements.
- States: draft → configuring → UAT-ready → live → limited/inactive → archived.

### Subscription / SubscriptionLine / Entitlement / UsageEvent

- Subscription: Customer/Tenant scope, contract reference, lifecycle, grace/limitation policy.
- Line: product/module/add-on/service, scope, effective dates, capacity/usage limits.
- Entitlement: resolved server-enforced capability, scope, source line, effective dates,
  version and status; never a Permission.
- UsageEvent: append-only meter type, resource/event reference, quantity, validity/
  correction link, occurred/recorded time, idempotency and correlation.
- Invariant: payment failure does not directly create an Access Decision or unsafe lockout.

## Locations and Operating Context

### Site

- Fields: Tenant/Organization, reference/name, type, lifecycle, IANA timezone,
  operating schedule, emergency profile reference, address/geo classification.
- Relationships: Zones, Access Points, Device assignments, Authority scopes.

### Zone

- Fields: Tenant/Organization/Site, reference/name, parent zone, lifecycle, capacity policy.
- Relationships: hierarchical zones and Access Points.

### AccessPoint

- Fields: Tenant/Organization/Site/Zone, reference/name, lifecycle, supported
  directions, operating schedule, risk tier, online/offline eligibility, capacity scope.
- Relationships: Scanner Devices, policies, Movements.
- Invariant: Entry and Exit direction are explicit and never inferred from display text.

### Unit / Household

- Fields: Tenant/Organization/Site, reference, display label, type, lifecycle, capacity/metadata.
- Relationships: typed Identity Relationships.
- Invariant: specialized resource, not an Identity or Tenant.

## Authentication, Identity, and Authority

### Account

- Fields: ID, provider subject, login identifiers (classified), lifecycle, assurance/
  MFA state, last session/security metadata.
- Relationships: zero or more Identity links and Tenant memberships.
- Invariant: separate from Identity; provider subject uniqueness is provider-scoped.
- States: invited/linked → active → locked/suspended → inactive → archived.

### Identity

- Fields: Tenant, canonical reference, type, display attributes, classified contact/
  verification data, lifecycle, merge lineage, data-quality status.
- Relationships: optional Account links; Relationships; Invitations; Passes; restrictions.
- States: active → review → suspended/inactive → archived/anonymized.
- Invariant: may exist without Account. Duplicate merge/split requires privileged,
  previewed, append-audited workflow preserving historical references.

### IdentityAccountLink

- Fields: Tenant, Identity, Account, verification method/evidence, lifecycle/effective dates.
- Uniqueness: active link constraints follow Identity type/policy; no silent reassignment.

### RelationshipType / Relationship

- Type fields: canonical code, presentation terminology per locale/Tenant, direction,
  allowed subject/resource kinds, approval/evidence rules, derived eligibility rules.
- R1 types include Owner of Unit, Property Renter of Unit (normalized from the prior
  ambiguous community “Tenant” wording), Resident of Unit, Family Member, Authorized
  Delegate, and Host of Visitor.
- Relationship fields: Tenant, Organization, source/target, type, evidence,
  approval/status, effective/expiry time, owner, version.
- Invariant: expiry/revocation immediately stops derived eligibility.

### Permission / RoleTemplate / RoleAssignment

- Permission: stable canonical action code, resource type, risk classification.
- RoleTemplate: named governed bundle of Permission codes, version, scope applicability.
- Assignment: Account/Identity membership, role template, scope, effective/expiry,
  grant/revoke evidence.
- Invariant: Role groups Permission; it is not Authority.

### AuthorityGrant

- Fields: Tenant, principal, authority type, resource/scope selector, actions,
  conditions/delegation source, effective/expiry, approval, reason, lifecycle, version.
- States: draft/pending → active → suspended/revoked/expired.
- Invariant: evaluated with Permission and Entitlement; cannot cross Tenant.

### SupportSession

- Fields: Tenant, platform operator, requester/approver, purpose, permitted actions,
  assurance, start/expiry/end, visible status, revoke reason, correlation.
- Invariant: platform role alone is insufficient; every action binds session ID.

## Configuration and Policy

### ConfigurationSchema

- Fields: schema ID/version, domain, JSON Schema, owner, classification, size limits,
  minimum floors, migration adapters, lifecycle.

### ConfigurationVersion

- Fields: Tenant/scope, schema version, parent/source, payload, payload hash, status,
  validation/simulation results, approvals, effective/published/archive times.
- States: draft → validated → review → approved → published → archived.
- Invariant: published payload immutable; rollback creates a new version.

### AccessPolicy / PolicyVersion / ReasonCode

- Policy: scope, lifecycle, owner, active version reference.
- Version: validated rule definition, precedence, applicable contexts, configuration
  versions, simulation/approval/publication evidence.
- ReasonCode: stable code, outcome class, localized safe messages, permitted recovery,
  disclosure class, version/lifecycle.
- Outcomes: ALLOW, DENY, REVIEW, WARNING, ERROR, plus explicitly governed emergency
  classifications where approved; ERROR is never converted to security outcome.

## Invitation, Pass, and Credential

### Invitation

- Fields: Tenant/Organization, host Identity/Relationship/Authority snapshot,
  visitor Identity, Site/Access Point, purpose, requested window/directions,
  required-data policy, approval policy, delivery preference, status/version.
- States: draft → submitted → pending approval → approved/rejected/change-requested →
  authorized → cancelled/expired/completed.
- Invariants: revalidate host/current policy at protected transitions; approval after
  elapsed window cannot silently create usable Pass.

### ApprovalRequest / ApprovalDecision

- Request: Invitation, policy step, required Authority, assigned candidates,
  due/expiry, status.
- Decision: immutable actor/effective Authority, outcome, reason, permitted change,
  occurred/recorded time, context/correlation.

### Pass

- Fields: Tenant/Organization, Invitation/Identity, Pass template/version, scope,
  validity, directions, status, usage policy/counters, reapproval lineage, version.
- States: pending → not-yet-valid → active → suspended → expired/revoked/fully-used/
  cancelled → archived.
- Invariant: separate from QR Credential and payment state.

### QrCredential

- Fields: Tenant, Pass, credential version, lookup digest, public reference metadata,
  validity, status, usage/replay policy, issued/revoked/replaced lineage, key profile ID.
- States: issued → active → rotated/replaced/revoked/expired/fully-used.
- Invariant: raw value not persisted/logged; multiple historical credentials per Pass.

### CredentialUsageReservation

- Fields: Tenant, Credential/Pass, Scan Attempt/Decision, usage/capacity amount,
  created/expiry/completed/released time, status/version/idempotency.
- States: reserved → confirmed or released/expired.

## Scanner and Access Evidence

### ScannerDevice / DeviceEnrollment

- Device: Tenant, hardware/app identity, public-key/reference, lifecycle, integrity/
  managed/update/health state, assigned scope, offline eligibility, last seen.
- Enrollment: short-lived code/reference digest, requester, requested device metadata,
  expiry, review decision and assignment.
- States: unregistered → pending → approved → suspended/revoked/retired; critical-update blocked.

### ScannerOperatorAssignment / OperatorShift

- Assignment: Account/Identity, role/Permission/Authority, Device/Site/Access Point
  scope, effective/expiry.
- Shift: Device, Operator, exact context/direction, network/bundle/queue start state,
  start/end/handoff/force-close, summary and unresolved references.
- Invariant: handoff authenticates a distinct operator and creates a new Shift.

### ScanAttempt

- Fields: immutable Tenant/scope, Device/Operator/Shift, credential digest/reference,
  capture method/result, direction, occurred/recorded times, network/offline state,
  correlation, safe diagnostics.
- Invariant: does not imply Access Decision or Movement.

### AccessDecision

- Fields: immutable Scan Attempt, outcome, stable Reason Code, policy/config/bundle
  versions, evidence references/snapshots, evaluation timings, online/offline,
  reservation reference, occurred/recorded times.
- Invariant: ERROR on technical inability; ALLOW does not imply Movement.

### ConfirmationOpportunity / Confirmation

- Opportunity: Decision, permitted actions/direction, reservation, expiry, status/version.
- Confirmation: immutable opportunity, actor/Device/Shift, action (`ENTRY`, `EXIT`,
  `DID_NOT_ENTER`, `CANCEL`), idempotency key, occurred/recorded time, result.
- Invariant: one logical result per idempotency intent; context revalidated.

### Movement

- Fields: immutable Tenant/Organization/Site/Access Point, Identity/Pass,
  Confirmation/Decision, direction (`ENTRY` or `EXIT`), occurred/recorded/device/
  receipt times where applicable, online/offline, correction lineage, correlation.
- Invariant: only explicit confirmed evidence creates Movement.

### OccupancyProjection / OpenEntry

- Fields: Tenant/scope/Identity or aggregate dimension, source Movement position,
  computed count/state, freshness/confidence, last reconciled time/version.
- Invariant: derived and rebuildable; never an authoritative replacement for Movement.

## Risk, Incident, and Reconciliation

### Restriction

- Fields: Tenant, subject/scope, category/disclosure class, effect, reason/evidence,
  owner, effective/expiry/review, lifecycle/version.
- Invariant: minimum safe disclosure at Scanner; privileged details field-authorized.

### ReviewCase / OverrideDecision

- Review: source Decision/reason, queue scope, evidence, assignment, status/outcome.
- Override: immutable original Decision, actor/effective Authority, new governed
  outcome, reason, scope, time bound, approvals, incident/notification references.
- Invariant: emergency override is explicitly classified and incident-linked.

### Incident / IncidentEvidence

- Incident: category, severity, scope, linked records, owner, containment, resolution,
  root cause/actions, lifecycle.
- Evidence: File reference, integrity/checksum, capture time/source, classification.

### ReconciliationCase / Correction

- Case: discrepancy type, linked attempts/decisions/confirmations/movements/offline
  events, detected time/rule, confidence, assignee/status.
- Correction: immutable actor/Authority, reason, effect on derived state, approvals,
  occurred/recorded time, prior/new evidence references.
- Invariant: original evidence remains unchanged.

## Offline Synchronization

### OfflineBundle

- Fields: Tenant/Organization/Site/Access Point/Device scope, bundle/schema/policy
  versions, issue/expiry, risk tier, allowed directions/actions, content hash/signature
  profile, generation/revocation status.

### OfflineLocalEvent (Scanner local logical model)

- Fields: local ID/idempotency, Device/Tenant/scope, type, local sequence, device time,
  monotonic evidence, bundle/policy version, encrypted payload, checksum, sync status.
- States: pending → sending → acknowledged or conflict/rejected/quarantined.

### SyncSession / SyncReceipt / SyncConflict

- Session: Device, bundle, batch range, start/end, result, clock assessment.
- Receipt: local ID, authoritative resource/result, server receipt time.
- Conflict: local/server facts, type/severity, Reconciliation reference, resolution.

## Notification, Files, Audit, and Reporting

### NotificationIntent / NotificationAttempt

- Intent: Tenant, template/version/locale, recipient reference/classification,
  channel policy, business resource, status/idempotency.
- Attempt: provider/channel, send/result times, safe provider reference/error,
  retry number, delivery status.

### FileRecord

- Fields: Tenant/scope/purpose/classification, opaque object key, original safe name,
  media type/size/checksum, validation/malware/metadata state, uploader/source,
  retention/legal hold, lifecycle and access metadata.
- States: requested → uploading → quarantined → validated/available → expired/deleted/
  held; failed/abandoned cleanup is explicit.

### OutboxEvent / BackgroundJobRecord

- Event: immutable event name/version, Tenant/scope, correlation/causation, actor,
  resource/version, occurred time, idempotency, minimum payload, dispatch state.
- Job record: job type/resource, attempts/status, next retry, last safe error, outcome.

### AuditEvent

- Fields: immutable actor/principal, effective Authority/support session, Tenant/scope,
  source app/module, action/target/version, reason, correlation/causation, occurred/
  recorded times, before/after classified snapshots, outcome.

### MetricDefinition / MetricAggregate / ReportJob / ExportJob

- Definition: stable ID/version, owner, formula, evidence types, dimensions,
  exclusions, timezone, refresh/confidence/masking rules.
- Aggregate: Tenant/scope/window, definition version, value, source position,
  freshness/confidence.
- Jobs: requester/Authority/scope/filter/fields, snapshot time, progress/result,
  File record, expiry, failure/retry and audit.

## Required Index and Constraint Families

- Tenant plus business reference unique indexes for directories/configuration.
- Tenant/status/effective-time indexes for lifecycle and Authority/Entitlement lookup.
- Credential lookup digest unique within Tenant/profile; raw values absent.
- Device/Operator/Shift and Access Point/time indexes for live operations.
- Scan/Decision/Confirmation/Movement correlation and occurred-time indexes.
- Partial/unique constraints enforcing one active credential lineage rule, one
  idempotent confirmation result, and no overuse beyond transactional reservation logic.
- Outbox dispatch, job retry, notification status, offline sync, reconciliation queue,
  audit time/actor/action, report scope/time indexes.
- Query-specific indexes require measured plans; unused/redundant indexes are removed
  only through reviewed migration evidence.

## State-Transition Enforcement

Transitions execute only through owning application services with authorization,
version preconditions, invariant checks, audit/outbox, and stable errors. Direct
status mutation in controllers, clients, triggers, or generic admin tools is prohibited.
