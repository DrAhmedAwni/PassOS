# Feature Specification: [FEATURE NAME]

**Feature Branch**: `[###-feature-name]`

**Created**: [DATE]

**Status**: Draft

**Input**: User description: "$ARGUMENTS"

## Governance and Source Classification *(mandatory)*

- **Requirement classification**: [Locked Decision / Requirement / Assumption /
  Proposal / Future Enhancement]
- **Governing sources**: [PassOS phase document sections and decision IDs]
- **Upstream/downstream dependencies**: [affected documents, APIs, data, UX, tests]
- **Scope**: [explicit included behavior]
- **Exclusions**: [explicitly excluded behavior]
- **Conflicts or proposed deviations**: [None, or registered conflict/deviation with
  owner, approval state, and remediation/expiry]

## User Scenarios & Testing *(mandatory)*

<!--
  IMPORTANT: User stories should be PRIORITIZED as user journeys ordered by importance.
  Each user story/journey must be INDEPENDENTLY TESTABLE - meaning if you implement just ONE of them,
  you should still have a viable MVP (Minimum Viable Product) that delivers value.

  Assign priorities (P1, P2, P3, etc.) to each story, where P1 is the most critical.
  Think of each story as a standalone slice of functionality that can be:
  - Developed independently
  - Tested independently
  - Deployed independently
  - Demonstrated to users independently
-->

### User Story 1 - [Brief Title] (Priority: P1)

[Describe this user journey in plain language]

**Why this priority**: [Explain the value and why it has this priority level]

**Independent Test**: [Describe how this can be tested independently - e.g., "Can be fully tested by [specific action] and delivers [specific value]"]

**Acceptance Scenarios**:

1. **Given** [initial state], **When** [action], **Then** [expected outcome]
2. **Given** [initial state], **When** [action], **Then** [expected outcome]

---

### User Story 2 - [Brief Title] (Priority: P2)

[Describe this user journey in plain language]

**Why this priority**: [Explain the value and why it has this priority level]

**Independent Test**: [Describe how this can be tested independently]

**Acceptance Scenarios**:

1. **Given** [initial state], **When** [action], **Then** [expected outcome]

---

### User Story 3 - [Brief Title] (Priority: P3)

[Describe this user journey in plain language]

**Why this priority**: [Explain the value and why it has this priority level]

**Independent Test**: [Describe how this can be tested independently]

**Acceptance Scenarios**:

1. **Given** [initial state], **When** [action], **Then** [expected outcome]

---

[Add more user stories as needed, each with an assigned priority]

### Edge Cases

<!--
  ACTION REQUIRED: The content in this section represents placeholders.
  Fill them out with the right edge cases.
-->

- What happens when [boundary condition]?
- How does system handle [error scenario]?

### UX, Accessibility, and Localization States *(mandatory)*

- **Applicable states**: [loading, empty, success, validation, error, permission,
  entitlement, offline, stale, restricted, destructive, recovery, escalation]
- **Context visibility**: [tenant, organization, site, zone, access point,
  environment, support session as applicable]
- **Arabic/RTL and English**: [structural RTL, mixed-direction content, dates,
  numerals, names, phone numbers, form order, scanner terminology]
- **Accessibility**: [keyboard, focus, screen reader, scaling, contrast, reduced
  motion, non-color status, touch targets]

## Requirements *(mandatory)*

<!--
  ACTION REQUIRED: The content in this section represents placeholders.
  Fill them out with the right functional requirements.
-->

### Functional Requirements

- **FR-001**: System MUST [specific capability, e.g., "allow users to create accounts"]
- **FR-002**: System MUST [specific capability, e.g., "validate email addresses"]
- **FR-003**: Users MUST be able to [key interaction, e.g., "reset their password"]
- **FR-004**: System MUST [data requirement, e.g., "persist user preferences"]
- **FR-005**: System MUST [behavior, e.g., "log all security events"]

*Example of marking unclear requirements:*

- **FR-006**: System MUST authenticate users via [NEEDS CLARIFICATION: auth method not specified - email/password, SSO, OAuth?]
- **FR-007**: System MUST retain user data for [NEEDS CLARIFICATION: retention period not specified]

### Key Entities *(include if feature involves data)*

- **[Entity 1]**: [What it represents, key attributes without implementation]
- **[Entity 2]**: [What it represents, relationships to other entities]

## Non-Functional and Operational Requirements *(mandatory)*

### Tenant Isolation, Security, Privacy, and Audit

- **Tenant boundaries**: [records, APIs, queries, jobs, events, caches, reports,
  exports, audit records, files]
- **Authorization and fail-secure behavior**: [role, permission, authority,
  entitlement, scope, step-up, dependency failure]
- **Privacy and audit evidence**: [minimum data, masking, actor, authority, tenant,
  scope, reason, correlation, before/after]

### Performance, Reliability, Offline, and Observability

- **Expected workload and scale**: [measurable target or OPEN DECISION]
- **Latency and throughput objectives**: [measurable targets or OPEN DECISION]
- **Concurrency and atomicity**: [single-use/count/capacity risks]
- **Timeout, retry, degraded, and recovery behavior**: [bounded behavior]
- **Offline behavior**: [policy, bundle security/freshness, event/receipt time,
  synchronization and reconciliation; or N/A]
- **Monitoring signals and test method**: [KPIs, logs, metrics, traces, alerts]

### API, Data, Compatibility, and Migration

- **Contract/versioning impact**: [API, event, configuration, design system]
- **Idempotency and error contract**: [repeat behavior, stable codes, correlation]
- **Data lifecycle and migration/recovery**: [forward migration, recovery or
  compensation, audit history, deletion behavior]

## Success Criteria *(mandatory)*

<!--
  ACTION REQUIRED: Define measurable success criteria.
  These must be technology-agnostic and measurable.
-->

### Measurable Outcomes

- **SC-001**: [Measurable metric, e.g., "Users can complete account creation in under 2 minutes"]
- **SC-002**: [Measurable metric, e.g., "System handles 1000 concurrent users without degradation"]
- **SC-003**: [User satisfaction metric, e.g., "90% of users successfully complete primary task on first attempt"]
- **SC-004**: [Business metric, e.g., "Reduce support tickets related to [X] by 50%"]

## Assumptions

<!--
  ACTION REQUIRED: The content in this section represents placeholders.
  Fill them out with the right assumptions based on reasonable defaults
  chosen when the feature description did not specify certain details.
-->

| ID | Assumption or Open Decision | Owner | Validation Method | Required By | Status |
|----|-----------------------------|-------|-------------------|-------------|--------|
| A-001 | [No silent default or invented SLA/technology/product decision] | [owner] | [method] | [gate/date] | Open |

## Requirements Traceability *(mandatory)*

| Requirement | Source / Decision | Acceptance Criteria | Test Level(s) | Documentation / Dependency |
|-------------|-------------------|---------------------|---------------|----------------------------|
| FR-001 | [source and ID] | [scenario or criterion] | [unit/integration/contract/E2E/etc.] | [affected artifacts] |
