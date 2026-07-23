<!--
Sync Impact Report
- Version change: template (unratified) -> 1.0.0
- Modified principles: placeholder principles -> eight PassOS binding principles
- Added sections: Engineering Constraints; Delivery Workflow and Quality Gates;
  Governance
- Removed sections: none; placeholder sections were concretized
- Templates requiring updates:
  - ✅ .specify/templates/plan-template.md
  - ✅ .specify/templates/spec-template.md
  - ✅ .specify/templates/tasks-template.md
- Agent command guidance requiring updates:
  - ✅ .agents/skills/speckit-specify/SKILL.md
  - ✅ .agents/skills/speckit-tasks/SKILL.md
  - ✅ other installed speckit command files reviewed; no agent-specific naming
    drift or conflicting governance guidance found
- Runtime guidance reviewed: PassOS Master Handoff Manual and all available phase
  documents in Docs/PRD/Pass OS .md Data Base
- Deferred items:
  - The requested source path `Docs/PRD/Pass OS` does not exist; the repository's
    phase-document corpus is `Docs/PRD/Pass OS .md Data Base` and was used.
  - Numeric production SLAs and any unresolved phase-document decisions remain
    approval-required open decisions; implementations may not invent them.
-->
# PassOS Engineering Constitution

## Core Principles

### I. Canonical Domain Integrity

PassOS is a configurable, multi-tenant, white-label-ready Universal QR Access
Operating System. It is Egypt-first, MENA-ready, globally scalable, and MUST support
B2B, B2B2C, and enterprise deployment. Its governed surfaces are five primary
applications (User Web, User Mobile, Admin Web, Admin Mobile, and Scanner / Guard
App) plus the PassOS Platform Console. Every surface MUST use the same governed
source of truth.
The following distinctions are invariants and MUST be preserved in domain models,
APIs, storage, events, UX copy, analytics, and tests:

- Account is not Identity.
- Role is not Permission or Authority.
- Entitlement is not Permission.
- Pass is not QR Credential.
- Scan Attempt is not Access Decision.
- Access Decision is not confirmed Movement.
- Payment status is not access entitlement.

Tenant isolation MUST cover every transactional record, API, query, background
job, event, cache entry, report, export, audit record, and file. Customer or
industry variation MUST use reusable modules, templates, policies, feature flags,
terminology, and versioned configuration. Customer-specific forks are prohibited
unless approved as a platform-level extension. Configuration MUST NOT weaken the
minimum security, privacy, accessibility, audit, tenant-isolation, or semantic-
status rules in this constitution. These rules prevent fragmented product truth,
cross-tenant exposure, and industry-specific divergence.

### II. Code Quality and Architecture

Code MUST be readable, maintainable, modular, typed where supported, and organized
around explicit domain boundaries. Business rules MUST reside in testable domain or
application services; controllers, routes, clients, and UI components MUST remain
thin and MUST NOT duplicate those rules. Shared abstractions MAY be introduced only
for proven reusable concepts.

Public APIs MUST be versioned, tenant-aware, secure by default, backward compatible
within the documented compatibility window, and idempotent wherever an operation
can repeat. Data changes MUST use version-controlled, forward-only migrations with
tested recovery or compensating procedures. UUID identifiers, referential
integrity, controlled soft deletion, immutable audit history, and optimistic
locking where required MUST be preserved.

Errors MUST expose stable machine-readable codes, safe user-facing messages, and
correlation IDs. Security-sensitive behavior MUST fail securely; exceptions,
timeouts, invalid configuration, or unavailable dependencies MUST NOT produce an
Allow decision. Secrets, credentials, tokens, and personal information MUST NOT be
hardcoded, committed, unnecessarily logged, or exposed to clients. Logs, metrics,
and traces MUST be structured, correlation-aware, and privacy-minimized.

Every material implementation change MUST update or reference its governing
requirement, decision, acceptance criteria, tests, documentation, and affected
dependencies. Dead code, commented-out implementations, untracked TODOs, ignored
failures, and unexplained lint or type-check suppressions are prohibited. An
architectural exception MUST document justification, alternatives, security and
tenancy impact, migration implications, approval, and remediation or expiry.

### III. Testing Standards

Quality MUST shift left: testing begins during specification and design. Every
requirement MUST have measurable acceptance criteria and traceability to one or
more tests. Applicable coverage MUST include unit, integration, API contract,
component/UI, end-to-end, security, accessibility, localization, offline,
recovery, regression, smoke, load, stress, and scalability tests.

Critical end-to-end coverage MUST include authentication, invitations, pass
issuance, QR generation and display, scanner validation, Allow/Deny/Review/Error
outcomes, entry and exit confirmation, restrictions, overrides, offline decisions,
synchronization, reconciliation, reporting, billing, administration, and tenant
isolation. Authorization tests MUST cover role, permission, scoped authority,
entitlement, tenant, organization, site, access point, lifecycle state, and step-up
authentication. Multi-tenant tests MUST prove permitted access and prohibited
cross-tenant access. Single-use, count-limited, replay-sensitive, and capacity-
sensitive paths MUST include concurrency and race-condition tests.

Scanner field testing MUST address bright sunlight, low light, glare, damaged QR
codes, weak networks, offline bundles, high throughput, old or low-spec devices,
battery constraints, rotation, gloves, noise, and shift handoff. UX tests MUST cover
all applicable loading, empty, validation, permission, entitlement, error,
restricted, stale, offline, success, destructive, recovery, and escalation states.
Accessibility tests MUST cover keyboard operation, focus, screen readers, text
scaling, contrast, reduced motion, non-color status, and large touch targets.
Arabic and English MUST receive equal testing, including RTL, mixed-direction
content, dates, numerals, names, phone numbers, truncation, form order, and scanner
terminology.

Automated tests MUST be deterministic, isolated, repeatable, and CI-suitable. A
flaky test MUST be fixed or quarantined with an owner and expiry date; indefinite
silent retry is prohibited. Production defects MUST receive regression tests when
technically possible. Test data MUST be synthetic by default; masked production
subsets require documented authorization and tenant-safe handling. Critical and
high-risk paths MUST NOT be released on manual testing alone. Coverage percentage
is supporting evidence, never a substitute for invariant and risk-path testing.

### IV. User Experience Consistency

Phase 7 UX and Phase 8 Design System are binding implementation contracts. User
Web, User Mobile, Admin Web, Admin Mobile, Scanner / Guard App, and Platform Console
MUST use one token-driven component system. Branding MAY alter approved tokens,
terminology, domains, and content, but MUST NOT redefine semantic status, critical
safety behavior, accessibility, or component logic.

Every screen MUST implement all applicable loading, empty, success, validation,
error, permission, entitlement, offline, stale, restricted, destructive, and
recovery states. Each task state SHOULD expose one clear primary action. Relevant
tenant, organization, site, zone, access-point, environment, and support-session
context MUST remain visible. Status MUST use text and iconography in addition to
color; scanner outcomes SHOULD also use shape, sound, and haptics where supported.

Scanner semantics MUST preserve ALLOW, DENY, REVIEW, WARNING, ERROR, and OFFLINE.
Infrastructure or application errors MUST NOT appear as Allow or Deny. Critical,
destructive, privileged, and irreversible actions MUST be visually distinct and
require impact-proportionate confirmation. High-risk actions MUST present scope,
consequences, effective time, reason, approvals, and audit implications before
execution.

Arabic is first-class and RTL behavior MUST be structural. Accessibility is part of
the Definition of Done. Mobile applications MUST prioritize frequent and urgent
workflows rather than mirror the entire web interface. Visitor flows MUST minimize
complexity and unnecessary data collection. Scanner flows MUST prioritize speed,
clarity, minimal exposure, and controlled recovery. Administrative flows MUST
prioritize context, authority, history, validation, preview, auditability, and safe
configuration. A blocked workflow MUST explain the next permitted action,
responsible role, or missing condition without revealing sensitive information.

### V. Performance, Reliability, and Scalability

Every applicable feature specification MUST define expected workload, latency,
throughput, concurrency, timeouts, retries, degraded behavior, monitoring signals,
and test method. Scan Decision Latency, Successful Scan Rate, Entry/Exit Accuracy,
Occupancy Accuracy, Device Availability, Offline Validation Success, gate
throughput, queue length, API latency, error rate, and dashboard loading are
governed product KPIs.

The scanner MUST display bounded evaluating and slow-response states plus a
controlled retry, offline, or escalation path; indefinite spinners are prohibited.
Performance-critical access decisions MUST minimize network round trips and avoid
nonessential synchronous dependencies. Retries MUST be bounded, backed off,
idempotent, and duplicate-safe. Messaging, payment, analytics, and notification
failures MUST NOT corrupt the authoritative access decision. Count-limited,
single-use, and capacity-sensitive decisions MUST be atomic under concurrent scans.

High-volume behavior MUST use suitable indexes, pagination, cursor access where
needed, bounded queries, caching, asynchronous processing, and lifecycle controls.
Unbounded queries or responses, blocking long-running requests, and synchronous
bulk processing are prohibited. Background jobs MUST be tenant-scoped, idempotent,
observable, retry-safe, and resumable where needed.

Reports MUST show freshness and confidence and MUST NOT present Scan Attempts as
confirmed attendance, Movement, or occupancy. Offline bundles MUST be encrypted,
signed, scoped, versioned, expiring, observable, and reconciled after reconnect.
Offline records MUST preserve device event time and server receipt time; conflicts
MUST NOT be silently overwritten. Critical services MUST expose health, metrics,
structured logs, traces, alerts, and dependency status. Capacity tests MUST reflect
representative tenants, datasets, scanners, and concurrency. Regression against an
approved benchmark blocks release unless governed approval accepts it. If no
numeric target is approved, the specification MUST register an open decision and
obtain approval before implementation; teams MUST NOT invent production SLAs.

### VI. Security, Privacy, and Auditability

Zero Trust, least privilege, defense in depth, secure defaults, privacy by design,
comprehensive audit, and fail-secure behavior are mandatory. OAuth2/OIDC, MFA for
privileged users, secure session management, device authorization, scoped
authority, policy evaluation, and step-up authentication MUST be applied according
to approved risk requirements.

QR credentials MUST use minimum-data payloads, signed or opaque secure tokens,
appropriate short validity, replay protection, revocation, and policy-controlled
usage. Both scanner devices and operators MUST be authorized. Offline validation
MUST be explicitly enabled by risk policy and MUST NOT become unrestricted local
acceptance. TLS MUST protect data in transit; approved encryption MUST protect
sensitive data at rest; secrets MUST reside in an approved secrets manager.

Every privileged change, override, access decision, configuration publication,
export, support session, and security-sensitive operation MUST be auditable. Audit
records MUST include actor, effective authority, timestamp, tenant and scope,
source application, reason, correlation ID, and applicable before/after values.
Audit and historical records MUST be append-oriented; corrections create new
evidence rather than rewrite history.

Personal data collection and display MUST be limited to configured purpose and
role. Sensitive fields MUST be masked by default and excluded from logs, telemetry,
analytics, and QR credentials unless explicitly required and approved. No document
or implementation may assert a legal conclusion not established through the
governed decision process.

### VII. Delivery and Release Gates

The mandatory delivery sequence is Specification -> Plan -> Tasks -> Implementation
-> Verification -> Documentation -> Release Review. No feature may enter
implementation without a linked and classified requirement, explicit scope and
exclusions, measurable acceptance criteria, security/privacy review, tenant-
isolation impact, UX/accessibility states, Arabic/RTL needs, API/data impact,
performance expectations, test strategy, and observability requirements.

CI/CD MUST include, as applicable, build, formatting, linting, static analysis,
type checks, unit tests, security scanning, integration tests, packaging,
deployment validation, smoke tests, and post-deployment verification. Production
deployments MUST be immutable, environment-isolated, rollback-ready, monitored,
and protected by controlled secrets and configuration. Database, API,
configuration, event, and design-system changes MUST be versioned. Breaking
changes require migration guidance, compatibility analysis, deprecation notice,
and an approved sunset policy. Emergency changes still require tests,
documentation, audit evidence, and follow-up review.

### VIII. Governance and Change Control

The PassOS phase documents in `Docs/PRD/Pass OS .md Data Base` are the project
knowledge base and implementation authority. Conflicts MUST use this precedence:

1. Locked Decisions.
2. Decision Register.
3. Product Requirements Document.
4. Canonical Domain Model.
5. Configuration Engine.
6. Technical Architecture.
7. Database Design.
8. API Specification.
9. UX Specification.
10. Design System.
11. Screen Inventory.
12. Supporting documents.

A documented superseding decision may override a higher source; no approved
decision may be silently replaced. Upstream changes MUST trigger downstream review.
Every material change MUST update the Decision Register, Change Log, Version
History, dependencies, Traceability Matrix, related specifications, tests, and
documentation. Approved architecture MUST NOT be overwritten without documented
justification and approval.

Assumptions MUST be explicitly classified, assigned an owner and validation method,
and reviewed before production reliance. Unresolved conflicts and proposed
deviations MUST be recorded. Proposals MUST NOT be presented as locked or complete.
Future enhancements remain outside active scope until formally promoted through
change control. Technology choices, legal conclusions, numeric SLAs, and product
decisions MUST NOT be invented where governing sources are silent.

## Engineering Constraints

- Tenant scope MUST be explicit at every boundary and MUST default to no access.
- The canonical operating chain MUST preserve request/invitation, identity and
  relationship, approval, pass issuance, QR credential presentation, Scan Attempt,
  Access Decision, and confirmed Movement as distinct governed stages.
- Nontrivial Access Decisions MUST expose stable, governed reason codes without
  leaking sensitive policy or personal information.
- Online validation is the default source of truth. Offline validation MAY operate
  only under explicit organization, access-point, pass-policy, device, time-window,
  cache, key, and risk controls; approved high-risk flows MAY be online-only.
- Package and subscription Entitlements MUST be enforced server-side and MUST NOT
  be inferred from payment status alone.
- Configuration publication MUST be versioned, validated, auditable, and safely
  recoverable; invalid configuration MUST fail securely.
- Canonical terminology MAY be localized for customers only at presentation
  boundaries; stored meaning, API contracts, events, and analytics MUST remain
  canonical.
- Demo and live environments and data MUST remain isolated.
- Deactivation or revocation SHOULD be preferred over destructive deletion when
  audit and referential integrity are required.
- The current SQL/database foundation MUST NOT be treated as a final schema except
  for concepts subsequently approved by the Domain Model, Technical Architecture,
  Database Design, Security Architecture, and API Specification.
- Implementations MUST conform to the approved architecture, data, API, security,
  reporting, testing, deployment, operations, and documentation phase baselines.
  A change to those baselines requires the governed amendment/deviation process.
- The initial market wedge and release-one vertical MUST remain open until promoted
  through the Decision Register; no implementation plan may silently lock one.
- Observability MUST exclude unnecessary sensitive data while preserving sufficient
  evidence to diagnose decisions, tenant context, and distributed workflows.
- Any constraint whose measurable target is absent MUST be recorded as an open
  decision with owner, validation method, and approval gate.

## Delivery Workflow and Quality Gates

### Definition of Done

A change is done only when all applicable requirements and acceptance criteria are
implemented; canonical semantics and tenant isolation are verified; security,
privacy, UX, accessibility, Arabic/RTL, offline, performance, data, API, migration,
observability, and recovery obligations are satisfied; automated tests pass; and
traceability, decisions, documentation, runbooks, dependencies, and version history
are current. No critical known defect, unexplained suppression, unowned TODO, or
unresolved governance conflict may remain.

### Pull-Request Quality Gate

Each pull request MUST be reviewable in size, state a clear purpose and linked
requirements, explain risk and affected tenants/surfaces, and avoid unrelated
refactoring. Review MUST verify domain boundaries, tenant scoping, fail-secure
behavior, migration/recovery safety, compatibility, tests, observability, privacy,
UX states, Arabic/RTL, accessibility, documentation, and traceability. Constitution
deviations require written justification, alternatives, risk and compensating
controls, accountable approval, and an expiry or remediation plan before merge.

### Release Gate

Release approval requires no unresolved critical defect; high-severity defects
fixed or formally accepted; regression, authorization, tenant-isolation, security,
accessibility, Arabic/English critical-flow, performance, and enabled offline tests
passed; migrations and rollback or recovery tested; monitoring and alerts active;
and documentation and runbooks updated. A failed required gate blocks release unless
the deviation process in Governance is completed. Manual testing alone cannot
approve a critical or high-risk path.

## Governance

This constitution governs engineering execution. The phase-document hierarchy
governs product truth; where this constitution summarizes it, the higher-ranked
source remains authoritative. Specifications, plans, task lists, reviews, and
release records MUST include a Constitution Check and cite evidence for compliance.

Amendments require a written proposal that identifies affected principles and
downstream artifacts, records the rationale and alternatives, assesses security,
privacy, tenancy, compatibility, migration, UX, operations, and traceability impact,
and obtains accountable project approval. The amendment MUST update the Decision
Register, Change Log, Version History, Traceability Matrix, dependencies, templates,
and related documents in the same governed change. Unresolved conflicts MUST remain
visible and MUST NOT be resolved by silent wording changes.

Constitution versions use semantic versioning: MAJOR for incompatible governance or
principle removal/redefinition, MINOR for a new principle or materially expanded
obligation, and PATCH for non-semantic clarification. Ratification date records the
original adoption; Last Amended changes whenever constitutional meaning or wording
changes.

Compliance MUST be reviewed at specification, pre-research planning, post-design
planning, pull request, verification, and release review. Reviewers MUST record pass,
fail, or approved deviation with evidence. Violations require written justification,
risk assessment, compensating controls, accountable approval, and an expiry or
remediation plan. Repeated or expired deviations MUST block release and trigger
governance review.

**Version**: 1.0.0 | **Ratified**: 2026-07-19 | **Last Amended**: 2026-07-19
