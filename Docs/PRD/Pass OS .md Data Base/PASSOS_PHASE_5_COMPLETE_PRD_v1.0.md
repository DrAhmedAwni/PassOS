# PassOS Project Brain — Phase 5 Complete Product Requirements Document

**Document ID:** PASSOS-PB-05  
**Document Type:** Master Product Requirements Document  
**Version:** 1.0  
**Status:** Active Product Requirements Baseline  
**Owner:** Ahmed / PassOS Product Brain  
**Created:** 2026-07-13  
**Last Updated Phase:** Phase 5 — Complete PRD  
**Depends On:** PASSOS-PB-00, PASSOS-PB-01, PASSOS-PB-02, PASSOS-PB-03, PASSOS-PB-04  
**Market Context:** Egypt-first, MENA-ready, globally configurable  
**Initial Commercial Package:** PassOS Community Access  
**Confidentiality:** Internal Product, Design, Engineering, QA, Operations, Commercial, and AI Source of Truth  

---

# 0. Classification and Requirement Rules

## 0.1 Classification

| Classification | Meaning |
|---|---|
| **Locked Decision** | Approved and binding requirement or product rule |
| **Research-Based** | Requirement or direction supported by evidence |
| **Assumption** | Working condition requiring validation |
| **Proposal** | Recommended implementation or target pending validation |
| **Future Enhancement** | Deliberately deferred capability |
| **Superseded** | Historical requirement replaced by this PRD |

## 0.2 Requirement Keywords

- **MUST**: Mandatory for the specified release or capability.
- **MUST NOT**: Prohibited behavior.
- **SHOULD**: Expected unless documented justification exists.
- **MAY**: Optional or configurable behavior.
- **DEFERRED**: Not part of the active release.
- **CONDITIONAL**: Required only when the associated module, risk level, package, or integration is enabled.

## 0.3 Priority

| Priority | Meaning |
|---|---|
| **P0** | Required for safe production use or release viability |
| **P1** | Required for the complete release outcome |
| **P2** | Important enhancement after core workflow stability |
| **P3** | Future optimization or strategic expansion |

## 0.4 Release Labels

| Label | Meaning |
|---|---|
| **R0** | Internal foundation and alpha |
| **R1** | Paid design-partner pilot |
| **R2** | Community production release |
| **R3** | Facility, beach, and seasonal access expansion |
| **R4** | Workforce, vendor, contractor, and enterprise expansion |
| **R5** | Vehicle, hardware, multi-vertical, and regional scale |

---

# 1. Purpose

This PRD defines the complete product requirements for PassOS as a production-ready Universal QR Access Operating System.

It specifies:

- Product objectives
- Release boundaries
- Application surfaces
- Personas and actors
- Roles, permissions, and authority
- End-to-end workflows
- Functional requirements
- Non-functional requirements
- Business rules
- QR and credential requirements
- Rule-engine requirements
- Offline behavior
- Reporting and analytics
- Notifications
- APIs and integrations
- Subscription, entitlement, and billing behavior
- Privacy, security, and audit requirements
- Acceptance criteria
- Release strategy
- Product roadmap
- Dependencies and traceability

This PRD is the primary product contract for:

- Founders
- Product managers
- Business analysts
- UX and UI teams
- Architects
- Backend, frontend, and mobile engineers
- QA and automation teams
- DevOps and SRE
- Operations and support
- Customer success
- Sales and implementation
- Future AI sessions

---

# 2. Scope

## 2.1 Target Platform Scope

PassOS consists of:

### User Applications

- User Web
- User Mobile

### Administrative Applications

- Admin Web
- Admin Mobile

### Operations Application

- Scanner / Guard App

### Platform Operations

- PassOS Platform Console

### Shared Platform Services

- Authentication
- Tenant and organization
- Identity and relationships
- Permission and authority
- Pass and credential
- Rule engine
- QR engine
- Scanner device governance
- Movement and occupancy
- Configuration
- Notifications
- Reporting
- Audit
- Privacy
- Subscription and entitlement
- Usage
- Billing
- Integrations
- Support tooling

## 2.2 R1 Commercial Scope

**Locked Decision**

R1 proves the complete compound/community visitor-access chain:

```text
Organization Setup
→ Resident/Host Identity and Relationship
→ Invitation
→ Optional Approval
→ Pass Issuance
→ Accountless Pass Delivery
→ QR Scan
→ Policy Evaluation
→ Explainable Decision
→ Confirmation
→ Entry or Exit Movement
→ Notification
→ Reporting
→ Audit
```

## 2.3 R1 Required Application Surfaces

| Surface | R1 Status |
|---|---|
| Admin Web | Required |
| Scanner / Guard App | Required |
| Responsive User Web | Required |
| User Mobile | Limited design foundation; recurring-user release may overlap R1/R2 |
| Admin Mobile | Deferred to R2 unless pilot approval/incident need justifies limited scope |
| Platform Console | Required for tenant, support, entitlements, and operations |

## 2.4 R1 Exclusions

R1 MUST NOT require:

- Full event marketplace
- Full property-management system
- General CRM
- Payroll or HRIS
- Full accounting product
- Mandatory National ID OCR
- Biometrics
- Proprietary gate hardware
- Automated barrier actuation
- AI risk scoring
- Unlimited offline access
- Native visitor app
- Customer-specific code branch
- On-premise deployment
- Cross-tenant identity federation
- Advanced parking
- Native wallet credentials

---

# 3. Status

**Locked Decision**

This PRD is the active product baseline.

Requirements may be:

- Implemented
- in design
- in development
- in verification
- released
- deferred
- superseded

No implementation is considered compliant unless it satisfies:

- The requirement
- its acceptance criteria
- linked business rules
- security expectations
- audit expectations
- failure states
- traceability
- applicable non-functional requirements

---

# 4. Assumptions

| ID | Assumption | Validation |
|---|---|---|
| PRD-ASM-001 | Initial pilot has at least one staffed gate | Pilot qualification |
| PRD-ASM-002 | Visitors can receive a secure web link or QR through at least one messaging channel | Usability and delivery tests |
| PRD-ASM-003 | R1 can operate without automated barrier integration | Site approval |
| PRD-ASM-004 | Android devices are available for scanner operation | Device inventory |
| PRD-ASM-005 | A customer owner can define host/resident authority | Discovery and configuration |
| PRD-ASM-006 | Customer provides a usable resident/unit dataset | Data-readiness review |
| PRD-ASM-007 | Gate connectivity is sufficient for online-first validation with controlled degraded mode | Site measurements |
| PRD-ASM-008 | Customer accepts accountless visitor passes | Commercial and legal confirmation |
| PRD-ASM-009 | Entry and exit can be explicitly recorded | Workflow observation |
| PRD-ASM-010 | Pilot scale is within the initial architecture’s measured capacity | Load testing |
| PRD-ASM-011 | Egypt privacy and legal configuration can be completed before production | Counsel review |
| PRD-ASM-012 | Customer assumes responsibility for physical-security policy and emergency procedure | Contract |
| PRD-ASM-013 | Messaging and payment services are external providers | Vendor selection |
| PRD-ASM-014 | R1 pricing and package limits are configured manually in Platform Console | Operational readiness |
| PRD-ASM-015 | One tenant can contain multiple organizations and sites | Domain and architecture validation |

---

# 5. Dependencies

## 5.1 Product Dependencies

- Phase 0 governance baseline
- Phase 1 evidence and research gaps
- Phase 2 strategy
- Phase 3 business architecture
- Phase 4 domain model
- Legal and privacy review
- Scanner field test
- Infrastructure and architecture design
- Data migration process
- Customer pilot access
- Messaging provider
- Optional payment provider
- Mobile device selection
- Support and incident process

## 5.2 External Dependencies

- Email delivery provider
- SMS provider
- WhatsApp Business provider if enabled
- Push provider for native apps
- Payment provider if payment module is enabled
- Cloud hosting
- file/object storage
- identity provider for enterprise SSO
- hardware controller integration in later releases
- maps or geolocation provider if enabled
- app stores
- device-management system where applicable

---

# 6. Related Documents

| Document | Relationship |
|---|---|
| PASSOS-PB-00 | Governance, decisions, risks, terminology |
| PASSOS-PB-01 | Evidence and research |
| PASSOS-PB-02 | Strategy, goals, positioning, KPIs |
| PASSOS-PB-03 | Business architecture, tenant, subscription, billing |
| PASSOS-PB-04 | Canonical entities, aggregates, invariants, events |
| PASSOS-PB-06 | Information Architecture |
| PASSOS-PB-07 | UX Specifications |
| PASSOS-PB-08 | Design System |
| PASSOS-PB-09 | Screen Inventory |
| PASSOS-PB-10 | Configuration Engine |
| PASSOS-PB-11 | Technical Architecture |
| PASSOS-PB-12 | Database Design |
| PASSOS-PB-13 | API Specification |
| PASSOS-PB-14 | Security Architecture |
| PASSOS-PB-15 | Reporting and Analytics |
| PASSOS-PB-16 | QA and Testing |
| PASSOS-PB-17 | Deployment and SRE |
| PASSOS-PB-18 | Operations |
| PASSOS-PB-19 | Documentation |
| PASSOS-PB-20 | AI Handoff |

---

# 7. Product Objectives

## OBJ-001 — Trusted Access Outcome

PassOS MUST convert a valid request or entitlement into an explainable access decision and confirmed movement.

## OBJ-002 — One Shared Platform

All applications MUST operate on the same canonical tenant, identity, authority, pass, decision, movement, and audit records.

## OBJ-003 — Configurable Multi-Industry Foundation

The platform MUST support new verticals through modules, templates, policies, terminology, and configuration rather than separate codebases.

## OBJ-004 — Field Reliability

The Scanner App MUST remain usable under real gate conditions, including weak networks, bright sunlight, low light, noise, operator shift changes, and device degradation.

## OBJ-005 — Safe Authority

The platform MUST distinguish commercial entitlement, role, permission, and scoped authority.

## OBJ-006 — Auditable Operations

Every sensitive action and access outcome MUST be traceable.

## OBJ-007 — Privacy by Default

PassOS MUST collect and display the minimum data necessary for the configured workflow.

## OBJ-008 — Commercial Scalability

The platform MUST support packages, modules, usage, limits, billing, implementation, white label, partners, and support tiers.

## OBJ-009 — Reliable Reporting

PassOS MUST distinguish scans, decisions, confirmations, movements, and occupancy.

## OBJ-010 — Implementation Repeatability

A standard customer MUST be onboardable using repeatable workflows, import templates, configuration, training, UAT, and go-live controls.

---

# 8. Success Metrics

## 8.1 North-Star Metric

**Valid Confirmed Access Movements**

## 8.2 Pilot Targets

**Proposal**

- 1,000+ real access attempts
- 90%+ visitor pass presentation without support
- 95%+ decision completion without supervisor intervention
- 98%+ movement confirmation or reconciliation
- 50%+ reduction in selected manual coordination
- Zero cross-tenant access
- Zero duplicate acceptance in controlled single-use tests
- 100% required sensitive actions audited
- No unresolved critical security incident
- 80%+ trained operator shift coverage

## 8.3 Product Health Metrics

- P50/P95/P99 decision latency
- Scanner crash-free shifts
- QR decode success
- notification delivery
- offline bundle freshness
- duplicate rate
- override rate
- false denial
- false allow
- movement correction rate
- data freshness
- support tickets per 1,000 attempts
- tenant activation time
- implementation hours

---

# 9. Product Actors and Personas

## 9.1 Platform Actors

### Platform Owner

Accountable for PassOS commercial and platform operation.

### Platform Super Administrator

Manages tenants, packages, entitlements, platform operators, release controls, support, and security.

### Platform Support Operator

Uses controlled tenant-scoped support sessions.

### Platform Billing Operator

Manages subscriptions, invoices, payments, credits, and collection.

### Platform Security Operator

Manages incidents, privileged access, device threats, and security response.

### Platform Product/Release Operator

Manages feature availability, controlled rollout, and configuration schemas.

## 9.2 Customer Governance Actors

### Customer Account Owner

Commercial authority for the purchasing customer.

### Tenant Owner

Highest customer authority inside the Tenant Account.

### Organization Owner

Accountable for an operating organization.

### Security Administrator

Owns operational access rules, scanner devices, restrictions, and supervisor roles.

### Privacy/Data Administrator

Owns data-purpose, retention, data requests, and sensitive configuration.

### Billing Administrator

Views subscription, usage, invoices, and payments without automatic access to sensitive movement data.

### Audit/Compliance Viewer

Reviews approved audit and compliance reports.

## 9.3 Operational Actors

### Site Manager

Owns site setup and operating status.

### Access Supervisor

Handles reviews, overrides, incidents, shift monitoring, and reconciliation.

### Scanner Operator / Guard

Scans credentials and confirms movement under assigned authority.

### Reception Operator

Searches, verifies, checks in, and escalates accountless visitors.

### Implementation Administrator

Configures and imports data during onboarding.

## 9.4 End-User Actors

### Resident / Owner / Tenant

Recurring community user with a relationship to a unit or household.

### Authorized Host

May invite visitors under configured limits.

### Family Member / Delegate

May have limited invitation or self-access authority.

### Visitor

Receives an accountless or account-linked pass.

### Member

Recurring member with membership entitlement.

### Employee

Recurring workforce identity.

### Vendor / Contractor

Temporary or recurring external worker with sponsor and document requirements.

### Event Attendee

Receives or imports an event pass.

### Driver / Vehicle User

Presents a vehicle-linked credential in later modules.

## 9.5 External System Actors

- Messaging provider
- payment provider
- identity provider
- HR system
- property-management system
- ticketing platform
- hardware controller
- OCR provider
- BI system
- partner platform

---

# 10. Roles, Permissions, and Authority Levels

## 10.1 Canonical Model

```text
Entitlement
AND Permission
AND Authority Scope
AND Active Membership
AND Valid Session
AND Applicable Policy
= Authorized Action
```

## 10.2 Default Role Templates

### Platform Roles

| Role | Scope |
|---|---|
| Platform Owner | Global |
| Platform Super Admin | Global |
| Platform Support | Scoped support |
| Platform Billing | Customer/subscription |
| Platform Security | Security scope |
| Platform Release Manager | Product/release |

### Customer Roles

| Role | Default Scope |
|---|---|
| Tenant Owner | Tenant |
| Organization Owner | Organization |
| Organization Admin | Organization |
| Security Admin | Organization/Sites |
| Privacy Admin | Tenant/Organization data governance |
| Billing Admin | Customer/Tenant commercial |
| Site Manager | Site |
| Access Supervisor | Site/Access Points |
| Scanner Operator | Assigned Access Points |
| Auditor | Read-only defined scope |
| Host/Resident | Own identity/relationships and invitation allowance |
| Member/Employee | Own credential and allowed workflows |

## 10.3 Authority Levels

| Level | Description |
|---|---|
| A0 | No operational authority |
| A1 | Self-service only |
| A2 | Delegated limited action |
| A3 | Site operational action |
| A4 | Organization administration |
| A5 | Tenant governance |
| A6 | Platform scoped operation |
| A7 | Platform privileged governance |

Authority level is descriptive only. Actual permission and scope remain explicit.

## 10.4 Separation of Duties

The platform MUST support separation between:

- Billing and identity administration
- Restriction creator and approver
- Override requester and approver
- Configuration author and publisher
- Import preparer and approver
- Platform support and platform billing
- Security incident investigator and ordinary operator
- Data export requester and approver where configured

## 10.5 High-Risk Actions

High-risk actions MUST require one or more of:

- MFA
- step-up authentication
- reason
- second approval
- time-limited authority
- notification
- enhanced audit
- session re-verification

High-risk actions include:

- pass override
- restriction creation
- sensitive export
- authority grant
- device approval
- offline-policy change
- retention change
- custom domain
- support impersonation
- tenant suspension
- platform entitlement change

---

# 11. Application Scope

# 11.1 User Web

## Purpose

Provide accountless and authenticated access experiences without requiring app installation.

## R1 Capabilities

- Open secure pass link
- display QR
- show validity
- show site, gate, instructions, and status
- select language
- privacy notice
- resend or recover pass through allowed workflow
- accept invitation details
- complete missing visitor information
- update permitted information
- cancel invitation where allowed
- contact host/support
- display printable pass
- show expired/revoked/used states
- show recovery action
- authenticated host invitation flow
- host invitation history
- revoke/reschedule/resend
- view visitor status

## Later Capabilities

- bookings
- payments
- recurring user portal
- account management
- identity verification
- memberships
- workforce workflows
- facility access

# 11.2 User Mobile

## Purpose

Provide recurring users a secure pass wallet and frequent access workflow.

## Planned Capabilities

- Login
- biometric local unlock
- rotating QR
- pass wallet
- resident self-entry
- invitations
- family/delegate management
- bookings
- notifications
- incident/support
- offline presentation where permitted
- account and privacy controls
- device binding
- push notifications
- app update enforcement

# 11.3 Admin Web

## Purpose

Primary configuration, administration, governance, and reporting workspace.

## R1 Capabilities

- Tenant and organization setup
- sites, zones, access points
- identities
- units/households
- relationships
- memberships
- roles, permissions, authority
- host invitation policies
- pass templates
- access policies
- scanner devices
- operator assignments
- approvals
- restrictions
- incidents
- invitations and passes
- scan/decision/movement search
- reconciliation
- reports
- notifications
- imports
- audit
- configuration publishing
- subscription/usage view
- support access review
- privacy and retention configuration foundation

# 11.4 Admin Mobile

## Purpose

Urgent supervision, approvals, incident response, alerts, and operational visibility.

## R2 Capabilities

- MFA login
- approval queue
- incident alerts
- live gate health
- scanner health
- override approval
- restriction review
- emergency controls
- movement/occupancy snapshot
- push notifications
- organization switch
- secure session

Admin Mobile MUST NOT attempt to replicate all Admin Web configuration in early releases.

# 11.5 Scanner / Guard App

## Purpose

Dedicated field application for credential capture, access decision, confirmation, movement, and incident handling.

## R1 Capabilities

- Device enrollment
- operator login
- shift start/end
- access-point selection or assignment
- camera scanning
- manual code entry if allowed
- pass lookup if authorized
- online validation
- controlled offline validation
- allow/deny/review/warning/error
- reason and next action
- identity minimum display
- confirmation
- entry/exit direction
- duplicate warning
- supervisor escalation
- override request
- incident capture
- device/network/sync status
- local encrypted queue
- shift handoff
- logout/force close
- remote revoke

# 11.6 PassOS Platform Console

## Purpose

Operate the SaaS platform.

## R1/R2 Capabilities

- Customer Accounts
- Tenant Accounts
- organization overview
- tenant provisioning
- packages
- subscription
- entitlements
- usage
- billing references
- feature flags
- release channels
- support session
- security events
- environment management
- white-label configuration eligibility
- partner records
- platform audit
- account recovery administration under controlled rules
- tenant limitation/suspension workflow
- data export/offboarding workflow
- system health overview

---

# 12. Core Product Modules

## MOD-001 Platform and Tenancy

- Customer Account
- Tenant Account
- organizations
- portfolios
- lifecycle
- ownership
- regions
- locale
- timezone

## MOD-002 Authentication and Accounts

- Login
- OTP
- password/passkey where used
- MFA
- sessions
- recovery
- device/session management
- organization membership

## MOD-003 Identity and Relationships

- Person identity
- household/unit
- company
- vehicle later
- account links
- relationship types
- verification levels
- merge/split
- import

## MOD-004 Roles, Permissions, and Authority

- Permission definitions
- role templates
- assignments
- authority grants
- scope
- expiry
- approvals
- explicit deny
- periodic review

## MOD-005 Location and Access Topology

- Site
- zone
- access point
- source/destination
- direction
- schedules
- operating state
- capacity
- emergency profile

## MOD-006 Requests and Approvals

- Visitor invitations
- access requests
- approvals
- reschedule
- cancellation
- payment/document conditions
- booking later

## MOD-007 Pass and Credential

- Pass templates
- pass issuance
- validity
- usage
- scope
- revocation
- QR credentials
- rotation
- printable/web presentation
- credential lifecycle

## MOD-008 Scanner Operations

- Device enrollment
- operator shifts
- scan
- manual lookup
- decision
- confirmation
- offline
- sync
- escalation
- incidents

## MOD-009 Movement and Occupancy

- Entry
- exit
- check-in
- check-out
- transfers
- confirmation
- correction
- reconciliation
- occupancy ledger

## MOD-010 Restrictions and Incidents

- Access restrictions
- review conditions
- watch conditions
- override
- incident
- evidence
- resolution
- appeal/review

## MOD-011 Notifications

- Operational notification
- security alert
- approval request
- pass delivery
- host status
- admin alert
- channel fallback
- delivery tracking

## MOD-012 Configuration and Templates

- Configuration schemas
- inheritance
- draft
- validate
- approve
- publish
- rollback
- terminology
- industry templates
- branding
- localization

## MOD-013 Reporting and Analytics

- Operational
- security
- movement
- occupancy
- usage
- adoption
- audit
- executive
- export

## MOD-014 Subscription and Entitlements

- Package
- module
- capacity
- usage
- quota
- grace
- limitation
- renewal
- safe suspension

## MOD-015 Billing and Payments

- Billing account
- invoice
- payment reference
- credits
- settlement
- payment condition
- payment provider integration

## MOD-016 Privacy and Audit

- Audit event
- notices
- consent/lawful basis
- retention
- legal hold
- data-subject requests
- sensitive export
- support sessions

## MOD-017 Integrations

- API clients
- webhooks
- provider connections
- imports
- exports
- property/HR/ticketing/payment/messaging/hardware adapters

---

# 13. End-to-End User Journeys

# 13.1 Accountless Visitor Invitation

## Actors

Host, Visitor, optional Approver, Scanner Operator.

## Preconditions

- Host has active relationship and invitation authority.
- Site and access point are active.
- Visitor module is entitled.
- Pass template and access policy are active.

## Flow

1. Host starts invitation.
2. Host enters visitor name and contact channel.
3. Host selects date/time, site/gate if required, visit purpose, group/vehicle if permitted.
4. System validates host authority and limits.
5. System requests approval if policy requires.
6. Approved request creates or resolves provisional Identity.
7. System issues Pass.
8. System creates Credential and secure pass link.
9. Notification service sends invitation.
10. Visitor opens pass without account.
11. Visitor completes required information and notice acknowledgement.
12. At gate, operator scans QR.
13. Device and operator are validated.
14. Credential and Pass are resolved.
15. Rule engine evaluates current state.
16. Scanner displays outcome.
17. Operator confirms entry.
18. Movement is created.
19. Host receives status notification if configured.
20. Exit is scanned and confirmed.
21. Reports and audit update.

## Failure Paths

- Host authority expired
- invitation limit reached
- approval rejected
- notification failed
- visitor cannot open link
- QR expired
- wrong gate
- early/late arrival
- visitor restricted
- duplicate use
- no network
- scanner unauthorized
- operator unauthorized
- confirmation not completed
- exit missing

## Acceptance

All outcomes MUST be reason-coded and auditable.

# 13.2 Recurring Resident Self-Access

1. Resident authenticates.
2. Account links to active resident Identity.
3. Relationship and tenant status are verified.
4. User Mobile presents rotating credential.
5. Scanner validates credential.
6. Current relationship, restrictions, site, time, direction, device, and policy are evaluated.
7. Decision is shown.
8. Movement confirmed.
9. Occupancy updates.
10. Credential rotation continues.

# 13.3 Visitor Reschedule or Revocation

1. Host opens invitation.
2. System verifies ownership and authority.
3. Host changes time or cancels.
4. If rescheduled, policy determines whether approval is repeated.
5. Existing Pass is updated through extension/reissue policy or revoked and reissued.
6. Existing Credential is rotated/revoked.
7. Visitor receives updated status.
8. All changes are audited.

# 13.4 Supervisor Review

1. Scanner receives Review outcome.
2. Operator sees minimum reason and escalation action.
3. Review request is created.
4. Supervisor authenticates and opens case.
5. Supervisor reviews relevant evidence.
6. Supervisor allows, denies, requests more information, or escalates.
7. New decision is issued.
8. Movement requires confirmation.
9. Review and outcome are audited.

# 13.5 Offline Visitor Entry

1. Device has approved current offline bundle.
2. Operator shift is active.
3. Credential is scanned.
4. Local engine validates profile, signature/token presence, time, pass subset, restrictions subset, use cache, access point, and bundle freshness.
5. Decision is produced with offline reason context.
6. Operator confirms movement.
7. Decision and movement are queued locally.
8. Device reconnects.
9. Server validates sync and detects conflicts.
10. Reconciliation case is opened if required.
11. Occupancy confidence is updated.

# 13.6 Missing Exit Reconciliation

1. System detects open entry beyond configured period.
2. Reconciliation case is created.
3. Supervisor reviews visitor, host, gate, incident, and device history.
4. Supervisor selects correction outcome.
5. Correction movement is appended.
6. Occupancy recalculates.
7. Audit and report reflect original and corrected state.

# 13.7 Contractor Access

1. Sponsor creates contractor request.
2. Contractor/company identity is resolved.
3. Required documents are uploaded or referenced.
4. Documents are verified and expiry stored.
5. Approval case runs.
6. Pass is issued with site, zone, schedule, and validity.
7. Scanner evaluates document status, sponsor, relationship, zone, time, and restriction.
8. Movement is confirmed.
9. Expiry or revocation terminates eligibility.

# 13.8 Subscription Limitation

1. Subscription approaches expiry or overdue threshold.
2. Customer Owner and Billing Admin are notified.
3. Grace starts.
4. Noncritical creation/configuration capabilities are limited first.
5. Existing safety-sensitive operations follow configured transition policy.
6. Customer resolves payment/renewal or enters controlled suspension.
7. Entitlements update.
8. All changes are auditable.

---

# 14. Functional Requirements — Platform and Tenancy

## FR-TEN-001 Tenant Provisioning

**Priority:** P0  
**Release:** R0/R1  
**Classification:** Locked Decision

The Platform Console MUST create a Tenant Account with:

- Customer Account
- tenant type
- region
- timezone
- default locale
- currency
- package/subscription reference
- environment type
- security profile
- support plan
- owner invitation
- audit record

### Acceptance Criteria

- Tenant ID is immutable.
- Tenant cannot be Production Ready without an owner.
- Duplicate customer names do not cause identifier collision.
- Creation is audited.
- Demo/Sandbox/Production type is visible.

## FR-TEN-002 Organization Management

The system MUST support multiple Organizations per Tenant.

Acceptance:

- Organization belongs to exactly one Tenant.
- Organization type selects default template only.
- Organization owner, policy owner, data owner, and security owner are assignable.
- Organization lifecycle state is enforced.

## FR-TEN-003 Portfolio Hierarchy

**Priority:** P1  
**Release:** R2

The system SHOULD support portfolios/groups with inherited configuration and scoped reporting.

## FR-TEN-004 Lifecycle Enforcement

Tenant and Organization states MUST affect permitted operations.

Examples:

- Archived organization cannot issue Passes.
- Suspended tenant cannot create new operational records except allowed transition actions.
- Historical records remain available according to role and retention.

## FR-TEN-005 Environment Isolation

Demo, Sandbox, UAT, and Production data MUST be isolated.

- Production credential MUST NOT validate in Demo.
- Demo credential MUST NOT validate in Production.
- Exports indicate environment.
- Support sessions indicate environment.

---

# 15. Functional Requirements — Authentication and Accounts

## FR-AUTH-001 Accountless Visitor Access

**Priority:** P0  
**Release:** R1

Visitors MUST be able to open a secure Pass without creating an Account when policy allows.

Acceptance:

- Link is unguessable.
- Link can expire or be revoked.
- Sensitive data is minimized.
- Pass state is current.
- Visitor can select Arabic/English.
- Visitor can recover through allowed workflow.

## FR-AUTH-002 User Authentication

Authenticated users MUST support one or more configured methods:

- Email OTP
- phone OTP
- password
- passkey
- enterprise SSO
- trusted external identity

R1 may use a restricted subset.

## FR-AUTH-003 MFA

MFA MUST be required for privileged roles.

## FR-AUTH-004 Session Management

Users MUST view and revoke active sessions where appropriate.

Sessions MUST have:

- issue time
- expiry
- device context
- tenant context
- step-up state
- revocation

## FR-AUTH-005 Account Recovery

Recovery MUST:

- verify control of trusted method
- apply risk checks
- notify user
- revoke or review risky sessions
- audit privileged account recovery

## FR-AUTH-006 Organization Membership

Account membership MUST be separate from Identity and have its own state and validity.

---

# 16. Functional Requirements — Identity and Relationships

## FR-ID-001 Identity Creation

The system MUST create an Identity without requiring an Account.

## FR-ID-002 Minimum Data

Identity forms MUST be configured by workflow and MUST NOT require National ID by default.

## FR-ID-003 Identity Types

R1 MUST support:

- Person
- Household/Unit resource
- Company where contractor workflow is enabled

Later releases SHOULD support vehicle, group, and asset subjects.

## FR-ID-004 Identity Search

Authorized users MUST search within allowed tenant/organization scope.

Search MUST:

- mask sensitive data
- respect role
- avoid cross-tenant results
- log sensitive lookups where configured

## FR-ID-005 Identity Status

Identity states MUST include active, review, suspended, inactive, archived, and anonymized behavior.

## FR-ID-006 Account Link

A user MUST be able to claim or receive a link to an Identity through approved verification.

## FR-ID-007 Relationship Management

The system MUST support typed, directed, time-bound relationships.

R1 relationship types include:

- Owner of Unit
- Tenant of Unit
- Resident of Unit
- Family Member
- Authorized Delegate
- Host of Visitor

## FR-ID-008 Relationship Approval

Configured relationship types MUST support approval and evidence.

## FR-ID-009 Expiry

Expired relationships MUST stop granting derived eligibility.

## FR-ID-010 Merge and Split

Admin Web SHOULD provide controlled duplicate merge and incorrect-merge split workflows.

---

# 17. Functional Requirements — Roles, Permissions, and Authority

## FR-RPA-001 Permission Catalog

The system MUST maintain stable permission codes.

## FR-RPA-002 Role Templates

The system MUST support:

- Platform role templates
- tenant templates
- organization templates
- industry-template defaults
- custom customer roles within safe limits

## FR-RPA-003 Authority Scope

Authority MUST support scope by:

- Tenant
- organization
- portfolio
- site
- zone
- access point
- module
- resource
- time
- direction
- identity class
- device where applicable

## FR-RPA-004 Authority Validity

Authority MUST have effective dates and lifecycle.

## FR-RPA-005 Delegation

Authority delegation MUST NOT exceed grantor authority.

## FR-RPA-006 Explicit Deny

The authorization engine MUST support explicit deny.

## FR-RPA-007 Review

Privileged authority SHOULD support periodic access review.

## FR-RPA-008 Separation of Duties

Configured sensitive actions MUST support maker/checker approval.

## FR-RPA-009 Audit

Role and authority changes MUST include:

- actor
- grantor
- scope
- reason
- before/after
- effective period
- approval

---

# 18. Functional Requirements — Location and Access Topology

## FR-LOC-001 Site Management

Admin Web MUST create and manage Sites with timezone, type, status, operating schedule, and emergency profile.

## FR-LOC-002 Zone Hierarchy

The system MUST support nested Zones without cycles.

## FR-LOC-003 Access Point

Each Access Point MUST define:

- Site
- source/destination zone when applicable
- direction
- status
- allowed credential modes
- assigned policy
- operating schedule
- offline capability
- device assignments

## FR-LOC-004 Direction

Entry and Exit MUST be explicit.

## FR-LOC-005 Operating State

Site or Access Point closure MUST affect decisions with reason codes.

## FR-LOC-006 Capacity

Capacity SHOULD be configurable for facility and later releases.

## FR-LOC-007 Emergency Profile

Emergency behavior MUST be versioned, authorized, and incident-linked.

---

# 19. Functional Requirements — Requests, Invitations, and Approvals

## FR-REQ-001 Create Visitor Invitation

Authorized Host MUST create a visitor invitation with:

- Visitor name
- contact channel
- date/time
- site
- purpose where required
- group count if allowed
- vehicle if allowed
- instructions
- optional notes
- notice/consent state where required

## FR-REQ-002 Validate Host Authority

The system MUST validate current host relationship, limits, organization state, and entitlement before submission.

## FR-REQ-003 Provisional Identity

The system MUST create or resolve a provisional visitor Identity.

## FR-REQ-004 Approval Policy

Invitation MAY require:

- no approval
- automatic policy approval
- single approval
- multi-step approval
- supervisor approval
- security review

## FR-REQ-005 Reschedule

Authorized Host/Admin MUST reschedule within policy.

## FR-REQ-006 Cancel

Cancellation MUST revoke or invalidate linked active credentials according to policy.

## FR-REQ-007 Recurring Visitor

**Priority:** P1  
**Release:** R2

Recurring visitor invitations MUST support:

- recurrence
- maximum uses
- relationship/sponsor
- review
- expiry

## FR-REQ-008 Group Visitor

The system MUST support group count or named participants according to policy.

## FR-REQ-009 Approval Case

Approvals MUST support:

- assigned approver
- due time
- status
- reason
- escalation
- separation of duties
- audit

## FR-REQ-010 Request History

Host and Admin MUST view permitted history.

---

# 20. Functional Requirements — Pass and QR Credential

## FR-PASS-001 Pass Issuance

The system MUST issue a Pass only from:

- approved request
- authorized assignment
- booking
- imported external entitlement
- authorized manual issuance

## FR-PASS-002 Pass Data

Pass MUST include:

- subject
- template/version
- validity
- scope
- usage policy
- policy bindings
- source
- state
- revocation information

## FR-PASS-003 Pass States

The system MUST enforce Draft, Pending Activation, Active, Partially Used, Fully Used, Suspended, Revoked, Expired, Cancelled, and Archived behavior.

## FR-PASS-004 Credential Separation

A Pass MUST support credential reissue or rotation without changing Pass identity.

## FR-PASS-005 Default QR Profile

R1 MUST support opaque server-validated QR credentials.

## FR-PASS-006 Rotating QR

**Priority:** P1  
**Release:** R2

Recurring User Mobile SHOULD support short-lived rotating QR.

## FR-PASS-007 Signed Offline Credential

**Conditional**

Signed offline credentials MAY be enabled only for approved risk tiers, devices, access points, and validity windows.

## FR-PASS-008 QR Privacy

QR content MUST NOT include unnecessary PII.

## FR-PASS-009 Revocation

Revocation MUST invalidate online credentials immediately after authoritative state propagation.

## FR-PASS-010 Printable Pass

R1 MUST support printable/portable pass presentation where policy allows.

## FR-PASS-011 Pass Status

User-facing pass MUST show:

- active
- not yet valid
- expired
- revoked
- cancelled
- used
- review required
- unavailable

## FR-PASS-012 Use Limits

Pass MUST support:

- single use
- count limited
- unlimited within validity
- per-day limit
- direction-specific use
- group allowance

## FR-PASS-013 Reissue

Reissue MUST revoke or retire prior credential according to security profile.

---

# 21. Functional Requirements — Scanner Device and Operator

## FR-SCN-001 Device Enrollment

Scanner App MUST NOT operate in production before device enrollment and approval.

## FR-SCN-002 Device Key

Approved device MUST have device-specific secure identity/key material.

## FR-SCN-003 Device Assignment

Device MUST be assigned to allowed tenant, organization, site, and access points.

## FR-SCN-004 Operator Login

Operator MUST authenticate independently from device.

## FR-SCN-005 Shift Session

Scanner App MUST support shift start, active session, pause, handoff, and end.

## FR-SCN-006 Access-Point Context

Scanner MUST know active access point and direction.

## FR-SCN-007 Scan

Scanner MUST decode supported QR profiles and submit an idempotent scan request.

## FR-SCN-008 Manual Entry

Manual code entry MAY be allowed by policy and MUST be separately audited.

## FR-SCN-009 Decision Display

Scanner MUST show:

- Outcome
- reason
- required action
- subject minimum information
- validity/usage context where useful
- confirmation action
- escalation action

## FR-SCN-010 Multimodal Feedback

Outcome MUST use:

- text
- icon
- shape/state
- color
- audio where enabled
- haptic where enabled

## FR-SCN-011 Privacy Display

Scanner MUST minimize visible personal data and prevent unnecessary shoulder-surfing exposure.

## FR-SCN-012 Confirmation

Scanner MUST not create Movement until required confirmation is received.

## FR-SCN-013 Duplicate Handling

Scanner MUST distinguish:

- exact retry
- rapid repeat
- already used
- legitimate multi-use
- concurrent conflict
- offline duplicate

## FR-SCN-014 Supervisor Escalation

Review outcomes MUST support supervisor workflow.

## FR-SCN-015 Device Health

Scanner MUST display:

- network
- sync
- offline bundle
- battery
- time/clock health
- device authorization
- app version
- camera state

## FR-SCN-016 Remote Revocation

Platform or authorized customer admin MUST revoke a device.

## FR-SCN-017 Lost Device

Lost state MUST prevent new trusted online use and expire offline capability.

## FR-SCN-018 App Update

Critical security updates MUST support minimum-version enforcement.

---

# 22. Functional Requirements — Rule Engine

## FR-RULE-001 Deterministic Evaluation

For identical immutable inputs and engine version, evaluation MUST be deterministic.

## FR-RULE-002 Input Context

Rule engine MUST evaluate applicable:

- Tenant
- organization
- subscription/entitlement
- identity
- relationship
- restriction
- pass
- credential
- site
- zone
- access point
- direction
- time
- use count
- capacity
- booking
- payment
- document
- device
- operator
- network/offline state
- emergency state

## FR-RULE-003 Outcome Types

Engine MUST support:

- Allow
- Deny
- Review
- Warning
- Error
- Emergency Allow
- Emergency Deny

## FR-RULE-004 Reason Codes

Every nontrivial outcome MUST have stable reason codes.

## FR-RULE-005 Recovery

Reason definitions SHOULD include operator, user, admin, and supervisor recovery actions.

## FR-RULE-006 Error Behavior

Evaluation error MUST NOT default to Allow.

## FR-RULE-007 Policy Version

Decision MUST record policy and configuration versions.

## FR-RULE-008 Simulation

Admin Web MUST support policy/configuration simulation before publishing.

## FR-RULE-009 Priority

Policy evaluation precedence MUST be deterministic and testable.

## FR-RULE-010 Explicit Deny

Explicit deny MUST override allow unless an authorized emergency policy applies.

## FR-RULE-011 Atomic Use

Single-use and count-limited decisions MUST reserve use atomically.

## FR-RULE-012 Capacity Reservation

Capacity-sensitive access SHOULD reserve capacity until confirmation or timeout.

## FR-RULE-013 Override Eligibility

Decision MUST indicate whether override is allowed and required authority.

## FR-RULE-014 Rule Explainability

Admins MUST inspect which rule categories caused the outcome without exposing sensitive internal implementation to ordinary users.

---

# 23. Functional Requirements — Access Decision and Movement

## FR-MOV-001 Scan Attempt Record

Every submitted scan MUST create or resolve an idempotent Scan Attempt record.

## FR-MOV-002 Evaluation Record

Each decision MUST reference an evaluation snapshot.

## FR-MOV-003 Decision Validity

A decision MUST have a bounded confirmation window where required.

## FR-MOV-004 Confirmation

Confirmation MUST identify method, actor/device, timestamp, and confidence.

## FR-MOV-005 Movement Creation

One confirmation MUST create at most one Movement of the intended type.

## FR-MOV-006 Entry and Exit

R1 MUST support Entry and Exit.

## FR-MOV-007 Missing Exit

System MUST detect and report unresolved open entries according to policy.

## FR-MOV-008 Correction

Movement correction MUST append a correction and preserve the original.

## FR-MOV-009 Reconciliation Case

Conflict or inconsistency MUST support Reconciliation Case workflow.

## FR-MOV-010 Occupancy

Occupancy MUST derive from Movements and corrections.

## FR-MOV-011 Confidence

Occupancy SHOULD display confidence/degraded state when offline or unresolved events exist.

## FR-MOV-012 Historical Search

Authorized Admin users MUST search by:

- Identity
- pass
- credential reference
- site
- access point
- device
- operator
- reason
- date/time
- outcome
- movement status

---

# 24. Functional Requirements — Offline

## FR-OFF-001 Explicit Enablement

Offline mode MUST be disabled by default and enabled by approved policy.

## FR-OFF-002 Scope

Offline authorization MUST be scoped by:

- Tenant
- organization
- site
- access point
- device
- credential/pass profile
- risk tier
- validity window

## FR-OFF-003 Offline Bundle

Bundle MUST be:

- versioned
- signed
- encrypted where appropriate
- short-lived
- minimum-data
- device-bound
- revocable
- auditable

## FR-OFF-004 Local Decision

Offline decision MUST identify:

- bundle version
- policy version
- device
- operator
- local time
- clock health
- result
- reason

## FR-OFF-005 Local Storage

Queued offline data MUST be encrypted and access-controlled.

## FR-OFF-006 Sync

Sync MUST be idempotent and preserve:

- device time
- server receipt time
- decision
- confirmation
- movement
- conflict result

## FR-OFF-007 Conflict

Server MUST detect:

- duplicate use
- revoked pass
- stale relationship
- expired bundle
- clock problem
- capacity conflict
- device revocation

## FR-OFF-008 Reconciliation

Conflicts MUST create visible Reconciliation Cases.

## FR-OFF-009 Offline Health

Scanner MUST show bundle expiry and stale risk.

## FR-OFF-010 Emergency

Emergency mode MUST be separate from ordinary offline mode.

---

# 25. Functional Requirements — Restrictions, Incidents, and Overrides

## FR-RIO-001 Restriction Creation

Restriction MUST include:

- Subject
- scope
- type
- reason
- evidence
- effective period
- review date
- creator
- approver where required
- visibility
- policy effect

## FR-RIO-002 Restriction Expiry

Restrictions MUST support automatic expiry and review.

## FR-RIO-003 Restriction Appeal

**Priority:** P2

The platform SHOULD support appeal/correction workflow.

## FR-RIO-004 Incident

Incident MUST support:

- category
- severity
- scope
- linked records
- owner
- evidence
- status
- containment
- resolution
- root cause
- actions

## FR-RIO-005 Override

Override MUST:

- reference original decision
- require authority
- require reason
- require step-up where configured
- create new outcome
- be time-bounded
- be audited

## FR-RIO-006 Emergency Override

Emergency override MUST be explicitly classified and trigger incident/notification rules.

## FR-RIO-007 Rate Monitoring

Override frequency MUST be reportable.

---

# 26. Functional Requirements — Notifications

## FR-NOT-001 Notification Types

R1 MUST support:

- Pass delivery
- invitation status
- approval request
- approval outcome
- host arrival/entry/exit notification
- pass revoked/rescheduled
- scanner/device alert
- subscription warning
- security alert
- support communication

## FR-NOT-002 Channels

Configurable channels:

- Email
- SMS
- WhatsApp
- Push
- In-app
- Admin inbox

## FR-NOT-003 Localization

Templates MUST support Arabic and English.

## FR-NOT-004 Delivery Tracking

System MUST track provider status and failure reason.

## FR-NOT-005 Fallback

Critical operational notification SHOULD support configured fallback channel.

## FR-NOT-006 Idempotency

Retries MUST not create uncontrolled duplicate messages.

## FR-NOT-007 Privacy

Message content MUST match channel sensitivity.

## FR-NOT-008 Template Version

Delivery MUST reference template version.

## FR-NOT-009 Preferences

Authenticated users SHOULD control nonmandatory preferences.

## FR-NOT-010 Marketing Separation

Marketing consent and operational notifications MUST be separated.

---

# 27. Functional Requirements — Configuration Engine

## FR-CFG-001 Configuration Hierarchy

System MUST resolve:

```text
Platform Baseline
→ Tenant
→ Organization
→ Site
→ Access Point
```

## FR-CFG-002 Schema

Configuration MUST use versioned schema.

## FR-CFG-003 Draft and Publish

Configuration MUST support:

- Draft
- validation
- review
- approval
- schedule
- publish
- rollback
- history

## FR-CFG-004 Security Minimum

Tenant configuration MUST NOT weaken platform mandatory security.

## FR-CFG-005 Inheritance

UI MUST show inherited and overridden values.

## FR-CFG-006 Industry Template

Admin MUST instantiate an industry template.

## FR-CFG-007 Terminology

Customer terminology MUST not change canonical internal meaning.

## FR-CFG-008 Branding

Branding MUST use approved design tokens and accessibility validation.

## FR-CFG-009 Feature Flags

Feature flags MUST have owner, scope, lifecycle, and audit.

## FR-CFG-010 Simulation

Configuration affecting access MUST support test/simulation before production publication.

## FR-CFG-011 Migration

Schema/template upgrades MUST support migration preview and rollback strategy.

---

# 28. Functional Requirements — Reporting and Analytics

## FR-REP-001 Metric Integrity

Reports MUST distinguish:

- Scan Attempts
- Access Decisions
- confirmed Movements
- Occupancy
- corrections
- unresolved reconciliation

## FR-REP-002 Operational Dashboard

R1 Admin Web MUST show:

- Attempts today
- allowed/denied/review
- entries/exits
- active open entries
- scanner health
- unresolved incidents
- offline sync backlog
- top denial reasons

## FR-REP-003 Access Log

Authorized users MUST filter and export access history.

## FR-REP-004 Visitor Report

Report MUST include:

- Invitation status
- pass status
- visit time
- entry/exit
- host
- site/access point
- outcome/reason

## FR-REP-005 Device Report

- Device status
- assignment
- last seen
- app version
- bundle freshness
- operator shifts
- scan volume
- error rate

## FR-REP-006 Override Report

Override report MUST include actor, authority, reason, site, outcome, and rate.

## FR-REP-007 Occupancy

Occupancy MUST show:

- Current count
- capacity
- confidence
- open discrepancies
- last update

## FR-REP-008 Executive Dashboard

R2 SHOULD show:

- trusted movement volume
- manual process reduction
- site performance
- incident trend
- adoption
- SLA
- module usage

## FR-REP-009 Audit Report

Authorized auditor MUST access append-oriented sensitive action records.

## FR-REP-010 Commercial Usage

Customer and Platform Console MUST show package usage and limit status.

## FR-REP-011 Export

Exports MUST be:

- authorized
- tenant scoped
- timestamped
- filter-documented
- encrypted for sensitive data where required
- audited

## FR-REP-012 Scheduled Reports

R2 SHOULD support scheduled reports.

---

# 29. Functional Requirements — Subscription, Entitlement, Usage, and Billing

## FR-COM-001 Package Entitlement

Every module and controlled capability MUST check Entitlement server-side.

## FR-COM-002 Entitlement Scope

Entitlement MUST support tenant, organization, site, module, quantity, usage, time, and support scope.

## FR-COM-003 Quotas

System MUST support:

- soft warning
- hard limit
- overage
- grace
- upgrade request

## FR-COM-004 Usage Events

Usage MUST be generated from validated source events.

## FR-COM-005 Usage Correction

Corrections MUST preserve original usage event.

## FR-COM-006 Subscription States

System MUST support Draft, Quoted, Pending Signature, Pending Activation, Active, Grace, Limited, Suspended, Non-Renewing, Terminated, and Expired.

## FR-COM-007 Safe Limitation

Subscription limitation MUST follow configured safe operational sequence.

## FR-COM-008 Billing Visibility

Billing Admin MUST view:

- package
- term
- limits
- usage
- invoice
- payment status
- renewal date

without automatic identity/movement access.

## FR-COM-009 Payment Condition

Payment provider result MAY satisfy a request/pass activation condition but MUST not directly create Access Decision.

## FR-COM-010 Invoice Integrity

Issued invoice MUST be corrected through adjustment, not silent edit.

---

# 30. Functional Requirements — Audit, Privacy, and Retention

## FR-APR-001 Sensitive Audit

Sensitive actions MUST create Audit Events.

## FR-APR-002 Audit Data

Audit MUST include:

- actor
- effective authority
- action
- target
- time
- source application
- reason
- before/after reference
- correlation
- tenant scope

## FR-APR-003 Support Session

Cross-tenant support MUST use explicit support session with:

- purpose
- tenant
- duration
- operator
- approval
- visible customer indicator
- audit

## FR-APR-004 Privacy Notice

Accountless and authenticated workflows MUST display applicable notice version.

## FR-APR-005 Consent/Lawful Basis

Where required, system MUST record processing evidence.

## FR-APR-006 Retention

Data categories MUST map to versioned retention policy.

## FR-APR-007 Legal Hold

Legal hold MUST prevent automated deletion.

## FR-APR-008 Data-Subject Request

System MUST support request intake, verification, processing, deadline, outcome, and audit.

## FR-APR-009 Export

Sensitive export MUST require appropriate authority and step-up.

## FR-APR-010 Anonymization

Anonymization MUST preserve historical referential interpretation without exposing identity.

## FR-APR-011 National ID

National ID fields MUST be optional, purpose-justified, access-restricted, and retention-controlled.

## FR-APR-012 Movement Privacy

Movement-history access MUST be restricted and reportable.

---

# 31. Functional Requirements — Imports, APIs, and Integrations

## FR-INT-001 Import

Admin Web MUST support controlled import for:

- identities
- units/households
- relationships
- users/memberships
- sites/access points
- devices where appropriate
- restrictions under stricter control

## FR-INT-002 Import Validation

Import MUST:

- validate schema
- detect duplicates
- preview changes
- show row errors
- require approval where configured
- preserve source
- audit result

## FR-INT-003 API Client

Tenant APIs MUST use scoped credentials and permissions.

## FR-INT-004 Webhooks

Outbound webhooks MUST support:

- signing
- timestamp
- idempotency
- retry
- failure history
- secret rotation
- event version

## FR-INT-005 Messaging

Messaging provider adapter MUST separate Notification Intent from provider delivery.

## FR-INT-006 Payment

Payment adapter MUST support signed callbacks, idempotency, reconciliation, refund, and failure states.

## FR-INT-007 Identity Provider

Enterprise SSO MUST support OIDC/SAML when entitled.

## FR-INT-008 Property/HR/Ticketing

External source MUST map into canonical Identity, Relationship, Request, Pass, or Membership models.

## FR-INT-009 Hardware Controller

Later integration MUST separate:

- Access Decision
- actuation command
- hardware acknowledgment
- physical confirmation

## FR-INT-010 Failure Isolation

External provider failure MUST NOT silently convert to Allow.

---

# 32. API Requirements

Detailed endpoint specifications belong to Phase 13. This PRD establishes capability requirements.

## API-001 Authentication

- Token-based authenticated access
- tenant context
- scoped API clients
- session revocation
- MFA/step-up for interactive flows

## API-002 Idempotency

Required for:

- Scan
- decision
- movement confirmation
- pass issuance
- payment callback
- webhook
- import
- usage event

## API-003 Error Contract

Errors MUST include:

- stable code
- user-safe message
- correlation ID
- retryability
- field details where appropriate

## API-004 Pagination and Filtering

List APIs MUST support stable pagination, filtering, sorting, and authorization.

## API-005 Versioning

Public APIs MUST be versioned.

## API-006 Rate Limits

Rate limits MUST be tenant/client scoped and visible through errors/headers as appropriate.

## API-007 Webhook Versioning

Webhook event schemas MUST be versioned.

## API-008 Audit Correlation

Sensitive API actions MUST provide audit correlation.

## API-009 Bulk Operations

Bulk import/export MUST be asynchronous when appropriate.

## API-010 Decision Performance

Access-decision API MUST be optimized separately from administrative APIs.

---

# 33. Non-Functional Requirements

# 33.1 Security

## NFR-SEC-001 Tenant Isolation

Zero accepted cross-tenant data access.

## NFR-SEC-002 Encryption

- TLS in transit
- encryption at rest
- secure key management
- secret rotation

## NFR-SEC-003 Least Privilege

All accounts, services, APIs, devices, and partners use minimum scope.

## NFR-SEC-004 Secure Defaults

New tenants MUST start with safe defaults.

## NFR-SEC-005 No Sensitive Token Logging

Credential token values MUST NOT appear in ordinary logs.

## NFR-SEC-006 Dependency Security

Automated dependency and vulnerability scanning is required.

## NFR-SEC-007 Security Testing

Threat model, SAST, DAST, mobile review, penetration testing, and tenant-isolation tests required before high-risk GA.

# 33.2 Performance

## NFR-PERF-001 Decision Latency

**Proposal**

- P50 ≤ 500 ms server decision on stable internal test network
- P95 ≤ 2 seconds end-to-end after successful decode
- P99 ≤ 5 seconds

Final target requires benchmark.

## NFR-PERF-002 Offline Decision

P95 local decision SHOULD be ≤ 1 second after decode.

## NFR-PERF-003 Admin Lists

Standard filtered lists SHOULD load within 3 seconds at expected dataset size.

## NFR-PERF-004 Concurrent Scans

System MUST maintain decision consistency under concurrent scanners.

# 33.3 Availability and Resilience

## NFR-AVL-001 Availability

Target production availability is proposed at 99.9% for standard SaaS, excluding agreed maintenance. Final SLA belongs to contract and architecture.

## NFR-AVL-002 Graceful Degradation

Failure of notification, analytics, or billing provider MUST NOT corrupt access decisions.

## NFR-AVL-003 Retry

External and asynchronous workflows MUST use safe retries.

## NFR-AVL-004 Recovery

Backups and restoration MUST be tested.

## NFR-AVL-005 Offline

Offline mode MUST be scoped and not assumed as universal failover.

# 33.4 Scalability

## NFR-SCL-001 Horizontal Growth

Decisioning, notifications, reporting, and imports SHOULD scale independently.

## NFR-SCL-002 Tenant Growth

Platform MUST support multiple customers, tenants, organizations, sites, and access points without schema forks.

## NFR-SCL-003 Event Volume

Audit, scan, decision, movement, notification, and usage streams MUST support retention and partitioning strategies.

# 33.5 Accessibility

## NFR-ACC-001 Standard

Target WCAG 2.2 AA for web applications.

## NFR-ACC-002 Scanner

Scanner MUST not rely on color alone.

## NFR-ACC-003 Text

Text scaling, contrast, focus order, and screen-reader labels required where applicable.

## NFR-ACC-004 Alternatives

Printable pass and assisted lookup SHOULD support users unable to present mobile QR.

# 33.6 Internationalization

## NFR-I18N-001 Languages

Arabic and English required.

## NFR-I18N-002 Direction

RTL and LTR supported.

## NFR-I18N-003 Time

Timezone identifiers, locale date/time, and Arabic/Latin numerals handled.

## NFR-I18N-004 Terminology

Customer terminology is configurable without changing canonical identifiers.

# 33.7 Maintainability

## NFR-MNT-001 Modular Boundaries

Code MUST reflect bounded contexts.

## NFR-MNT-002 Versioned Contracts

Policies, schemas, events, APIs, templates, and reasons MUST be versioned.

## NFR-MNT-003 Automated Tests

Critical domain rules require automated coverage.

## NFR-MNT-004 Migration

Every production data/schema change requires forward and rollback/mitigation plan.

# 33.8 Observability

## NFR-OBS-001 Telemetry

Metrics, logs, traces, and audit are separate but correlated.

## NFR-OBS-002 Decision Trace

Authorized support/security users MUST trace a decision by correlation ID.

## NFR-OBS-003 Alerts

Alerts required for:

- decision error rate
- latency
- sync backlog
- device failures
- notification failure
- tenant isolation anomaly
- audit failure
- payment/webhook failure
- capacity conflict

# 33.9 Data Integrity

## NFR-DATA-001 Referential Integrity

Canonical relationships MUST be enforced.

## NFR-DATA-002 Immutability

Published versions and material historical events are immutable.

## NFR-DATA-003 Corrections

Corrections are append-oriented.

## NFR-DATA-004 Time

UTC storage plus business timezone.

# 33.10 Compatibility

## NFR-COMP-001 Scanner OS

Supported Android versions MUST be declared and tested.

## NFR-COMP-002 Browsers

Admin/User Web MUST support defined current browser versions.

## NFR-COMP-003 Camera

Approved scanner-device list SHOULD be maintained after benchmark.

---

# 34. Business Rule Catalog

## BR-001

A Pass does not guarantee access.

## BR-002

A QR credential cannot grant more than its Pass.

## BR-003

An Account is optional for an Identity.

## BR-004

A Role is not sufficient without Authority scope.

## BR-005

A purchased Entitlement is not a user permission.

## BR-006

A scan does not create a movement.

## BR-007

A movement requires confirmation.

## BR-008

Occupancy is derived from movements.

## BR-009

Every denial, review, warning, error, and override has a reason code.

## BR-010

Evaluation error does not default to Allow.

## BR-011

A scanner device and operator are independently authorized.

## BR-012

Single-use/count-limited use is atomic.

## BR-013

Pass revocation preserves history.

## BR-014

Credential compromise requires replacement, not reactivation.

## BR-015

Relationship expiry removes current eligibility.

## BR-016

National ID is not mandatory by platform default.

## BR-017

Restrictions require owner, reason, scope, period, and review.

## BR-018

Override creates a new outcome.

## BR-019

Corrections preserve original evidence.

## BR-020

Commercial limitation cannot silently create unsafe physical lockout.

## BR-021

Payment and access decision are separate.

## BR-022

Published policy and configuration versions are immutable.

## BR-023

Industry templates do not redefine core entities.

## BR-024

White label does not alter platform security or semantics.

## BR-025

Cross-tenant support requires controlled session.

## BR-026

Partner access is scoped and audited.

## BR-027

Demo credentials do not work in production.

## BR-028

Offline access requires explicit approval and expiry.

## BR-029

Customer owns access policy and physical procedure.

## BR-030

PassOS may block unsafe configuration.

## BR-031

Sensitive exports require authority and audit.

## BR-032

Issued invoices are corrected through adjustment.

## BR-033

Usage billing is traceable to validated events.

## BR-034

Subscription expiry does not delete data.

## BR-035

Every state transition identifies actor/system and time.

## BR-036

Every external integration preserves source attribution.

## BR-037

Notifications contain minimum necessary data.

## BR-038

Entry and Exit are separate directions.

## BR-039

Emergency access is not ordinary override.

## BR-040

No customer-specific production fork is allowed.

---

# 35. Reason Code Requirements

## Categories

- Credential
- Pass
- Identity
- Relationship
- Authority
- Entitlement
- Policy
- Location
- Direction
- Time
- Use
- Capacity
- Payment
- Document
- Restriction
- Device
- Operator
- Offline
- System
- Override
- Reconciliation

## Required Reason Attributes

- Code
- category
- severity
- default outcome
- operator message
- user message
- admin explanation
- recovery action
- escalation
- reporting group
- translation
- status/version

---

# 36. Data Model Requirements

Detailed tables belong to Phase 12.

The database MUST represent:

- CustomerAccount
- TenantAccount
- Organization
- Portfolio
- Site
- Zone
- AccessPoint
- UserAccount
- Session
- OrganizationMembership
- Identity
- IdentityLink
- IdentityRelationship
- PermissionDefinition
- RoleDefinition
- RoleAssignment
- AuthorityGrant
- AccessPolicy
- ScannerDevice
- DeviceAssignment
- OperatorShiftSession
- AccessRequest
- VisitorInvitation
- Booking
- ApprovalCase
- PassTemplate
- Pass
- Credential
- CredentialPresentation
- ScanAttempt
- AccessEvaluation
- AccessDecision
- UseReservation
- CapacityReservation
- MovementConfirmation
- Movement
- OccupancyLedger
- ReconciliationCase
- AccessRestriction
- Incident
- DecisionOverride
- Correction
- ConfigurationSchema
- ConfigurationSet
- IndustryTemplate
- TerminologyProfile
- NotificationIntent
- DeliveryAttempt
- ProductDefinition
- ModuleDefinition
- PackageDefinition
- PriceBook
- Subscription
- SubscriptionLine
- EntitlementGrant
- Quota
- UsageEvent
- UsageAggregate
- BillingAccount
- Invoice
- PaymentRecord
- CreditAdjustment
- AuditEvent
- PrivacyNoticeVersion
- Consent/LawfulBasisEvidence
- DataSubjectRequest
- RetentionPolicy
- LegalHold
- IntegrationConnection
- WebhookDelivery
- ImportJob

---

# 37. User Stories

## US-HOST-001

As an authorized host, I want to invite a visitor so the visitor can enter without calling security.

## US-HOST-002

As a host, I want to revoke or reschedule an invitation so gate data remains current.

## US-VIS-001

As a visitor, I want to open my pass without installing an app.

## US-VIS-002

As a visitor, I want clear instructions when my pass is invalid.

## US-GRD-001

As a guard, I want a clear decision and next action so I do not interpret policy manually.

## US-GRD-002

As a guard, I want to know whether I am offline and whether the data is still valid.

## US-SUP-001

As a supervisor, I want to review exceptional cases and overrides.

## US-SUP-002

As a supervisor, I want to reconcile missing exits.

## US-ADM-001

As an organization admin, I want to define sites, access points, passes, and policies.

## US-ADM-002

As an admin, I want to import residents and relationships safely.

## US-SEC-001

As a security admin, I want to revoke a device or pass immediately.

## US-SEC-002

As a security admin, I want governed restrictions with expiry and review.

## US-AUD-001

As an auditor, I want to see who changed what and why.

## US-BIL-001

As a billing admin, I want to see package usage without seeing unnecessary visitor data.

## US-PLT-001

As a platform operator, I want to provision tenants and manage entitlements.

## US-SUPP-001

As support staff, I want a time-limited support session rather than customer passwords.

## US-PRV-001

As a privacy admin, I want to execute retention and data requests.

## US-IMP-001

As an implementation admin, I want validation before importing data.

---

# 38. Acceptance Criteria by Release

# 38.1 R0 Internal Foundation

R0 is accepted when:

- Tenant isolation tests pass.
- Organization/site/access-point setup works.
- Account and Identity are separate.
- Relationship and authority evaluation works.
- Pass and Credential are separate.
- Opaque QR credential validates.
- Device enrollment works.
- Operator shift works.
- Scan, evaluation, decision, confirmation, and movement are separate.
- Sensitive actions create audit.
- Configuration is versioned.
- Demo and production are isolated.
- Automated core domain tests pass.

# 38.2 R1 Paid Design-Partner Pilot

R1 is accepted when:

- Host invitation end-to-end works.
- Accountless visitor pass works in Arabic and English.
- Pass delivery status is visible.
- Scan outcomes include reason and action.
- Entry and exit are confirmed.
- Pass revoke/reschedule works.
- Duplicate single-use acceptance is prevented.
- Device and operator revocation work.
- Controlled offline workflow is demonstrated if pilot requires it.
- Reconciliation handles missing exit and offline conflicts.
- Operational dashboard works.
- Audit export works.
- Pilot import and training process works.
- No critical unresolved security defect exists.
- Customer UAT is signed.

# 38.3 R2 Community Production

R2 is accepted when:

- Multi-gate operation works.
- recurring users and relationships are stable.
- User Mobile and Admin Mobile planned scope is delivered.
- production monitoring and alerts are live.
- subscription and entitlements are enforced.
- privacy operations are functional.
- support and incident playbooks are active.
- backup restoration is tested.
- release rollback is tested.
- performance targets are measured.
- penetration test findings are resolved or formally accepted.
- customer offboarding/export is tested.

# 38.4 R3 Facility and Beach

R3 is accepted when:

- Facility schedules and capacity work.
- booking and attendance are separate.
- group/family allowance works.
- payment status conditions work.
- seasonal entitlements work.
- site/zone occupancy works.
- expansion reuses shared core.

---

# 39. Release Plan

## R0 — Foundation

### Product

- Core domain
- Platform Console foundation
- Admin Web foundation
- Scanner alpha
- User Web pass
- audit
- configuration
- online QR decision

### Exit

Internal controlled demonstration.

## R1 — Paid Pilot

### Product

- Community Visitor Module
- imports
- approvals
- pass delivery
- entry/exit
- device/operator
- restrictions
- incidents
- basic offline where approved
- reports
- UAT and support

### Exit

Measured paid pilot outcome.

## R2 — Community Production

### Product

- Scale and reliability
- User Mobile recurring credential
- Admin Mobile supervision
- recurring visitor
- family/delegate
- advanced offline
- privacy workflows
- subscription/billing operations
- customer success
- production SLA options

## R3 — Facilities and Seasonal Access

- Facility
- booking
- capacity
- payment condition
- beach/resort template
- seasonal packages
- family/group rules

## R4 — Workforce and Enterprise

- Employee
- vendor
- contractor
- sponsor
- documents
- recurring schedules
- SSO
- APIs
- enterprise hierarchy
- advanced authority
- BI exports

## R5 — Vehicle, Hardware, and Regional

- Vehicle
- parking
- hardware adapters
- barrier/turnstile
- country packs
- partner platform
- advanced white label
- multi-region

---

# 40. Product Roadmap

## Horizon 1 — Access Truth

- Tenant
- identity
- relationship
- authority
- pass
- credential
- scanner
- decision
- movement
- audit

## Horizon 2 — Community Operations

- Visitor
- resident
- host
- gate
- incidents
- offline
- reports
- support

## Horizon 3 — Recurring User Platform

- User Mobile
- rotating credentials
- family/delegation
- notification center
- recurring access

## Horizon 4 — Facilities and Commerce

- booking
- capacity
- payment
- seasonal packages
- facility attendance

## Horizon 5 — Workforce and Enterprise

- contractors
- documents
- SSO
- APIs
- multi-organization
- enterprise reports

## Horizon 6 — Physical Integration and Regional Scale

- hardware
- vehicle
- regional compliance
- partner ecosystem
- advanced analytics

---

# 41. Detailed Acceptance Scenarios

## AC-001 Valid Visitor Entry

Given:

- Active tenant and organization
- active host relationship
- approved invitation
- active pass
- valid credential
- authorized device/operator
- correct gate/time

When QR is scanned and operator confirms,

Then:

- Decision = Allow
- reason = valid
- one use reserved/consumed
- one Entry Movement created
- host notification sent if enabled
- audit and usage events created
- duplicate retry returns same outcome without duplicate movement

## AC-002 Revoked Pass

When a revoked credential is scanned online:

- Decision = Deny
- reason = PASS_REVOKED
- no Movement
- no use consumed
- event logged
- operator receives recovery/escalation guidance

## AC-003 Wrong Gate

- Decision = Deny or Review according to policy
- reason = WRONG_ACCESS_POINT
- no Movement without override
- correct gate guidance shown where safe

## AC-004 Concurrent Single Use

Two authorized scanners submit the same single-use credential concurrently.

Expected:

- At most one decision can reserve and consume the use.
- Other request receives already used/conflict outcome.
- No duplicate Movement.

## AC-005 Offline Revoked Conflict

A pass is accepted offline and was revoked on server before the offline decision.

Expected after sync:

- Original offline decision preserved
- conflict identified
- reconciliation/incident created according to risk
- occupancy confidence updated
- no silent rewriting

## AC-006 Unauthorized Operator

Authorized device, unauthorized operator.

Expected:

- scanning operational capability blocked
- reason = OPERATOR_NOT_AUTHORIZED
- security event
- no Decision for subject access

## AC-007 Subscription Grace

Subscription enters Grace.

Expected:

- customer notified
- permitted operational functions continue according to safe policy
- new high-cost actions may be limited
- no silent unrestricted access
- no silent total lockout

## AC-008 Sensitive Export

User requests movement-history export.

Expected:

- permission and authority checked
- step-up if required
- purpose captured
- export encrypted if configured
- audit event created
- tenant scope enforced

## AC-009 Configuration Rollback

A new access policy causes unexpected denials.

Expected:

- authorized admin selects prior version
- rollback is validated and approved
- prior version republished
- historical decision references remain unchanged
- change is audited

## AC-010 Missing Exit

Visitor has entry and no exit beyond threshold.

Expected:

- open-entry report
- reconciliation case
- authorized correction
- appended exit/correction movement
- occupancy recalculated
- original entry preserved

---

# 42. UX Requirements

## UX-001

Common path must minimize steps.

## UX-002

Every exceptional state must define:

- explanation
- action
- recovery
- escalation
- ownership

## UX-003

Scanner outcome hierarchy:

1. Decision
2. Required action
3. identity minimum
4. reason
5. confirmation/escalation
6. technical health if relevant

## UX-004

Visitor pass hierarchy:

1. Status
2. QR
3. date/time
4. location/gate
5. instructions
6. host/support
7. privacy/legal

## UX-005

Admin interfaces must distinguish:

- Role
- Permission
- Authority
- Entitlement
- Policy
- Configuration

## UX-006

Dangerous actions require confirmation and clear impact.

## UX-007

Bulk changes require preview.

## UX-008

Offline and stale data are visible.

## UX-009

Sensitive data is masked.

## UX-010

Arabic and English are designed as first-class experiences.

---

# 43. Security Requirements

## SEC-001

Threat model required for QR sharing, replay, credential theft, device theft, insider override, tenant breakout, offline conflict, and integration compromise.

## SEC-002

Opaque tokens require sufficient entropy and revocation.

## SEC-003

Signed tokens require strict approved algorithm and key profile.

## SEC-004

Device trust uses independent keys.

## SEC-005

Privileged users use MFA.

## SEC-006

High-risk actions use step-up.

## SEC-007

Secrets use managed secret storage.

## SEC-008

Logs redact credentials and sensitive data.

## SEC-009

API authorization is enforced on every request.

## SEC-010

Tenant isolation is tested automatically.

## SEC-011

Offline bundles expire and are device scoped.

## SEC-012

Support sessions are controlled.

## SEC-013

Imports are validated and scanned.

## SEC-014

Critical security updates may enforce minimum app version.

## SEC-015

Incident response supports containment and revocation.

---

# 44. Testing Requirements

## 44.1 Functional

- Every requirement has positive and negative tests.
- Every state transition has valid/invalid tests.
- Every role has permission/authority tests.
- Every reason code has outcome and recovery tests.

## 44.2 Security

- Tenant isolation
- authorization bypass
- token replay
- token enumeration
- device cloning/loss
- offline stale bundle
- session takeover
- support abuse
- export abuse
- webhook replay
- import injection
- secrets exposure

## 44.3 Performance

- Peak concurrent scans
- large imports
- report filters
- notification bursts
- offline sync backlog
- multi-tenant load
- decision latency
- occupancy update

## 44.4 Field

- Bright sunlight
- low light
- screen glare
- cracked screen
- printed QR
- weak network
- no network
- low battery
- shift handoff
- noisy environment
- Arabic operator
- moving vehicle
- multiple passengers
- wrong gate

## 44.5 Accessibility

- keyboard
- screen reader
- contrast
- text scaling
- non-color scanner states
- RTL
- focus order
- error announcements

## 44.6 Recovery

- Provider outage
- database failover
- app crash
- device restart
- sync retry
- duplicate callback
- rollback
- backup restore
- lost device
- password/MFA recovery

---

# 45. Operational Requirements

## OPS-001

Every production customer has named:

- Executive sponsor
- operational owner
- security owner
- data owner
- support liaison

## OPS-002

Every Site has:

- emergency contacts
- fallback procedure
- device inventory
- shift plan
- escalation matrix

## OPS-003

Every pilot has:

- scope
- success metrics
- support hours
- incident procedure
- conversion date
- data responsibility

## OPS-004

Every release has:

- release notes
- migration notes
- rollback
- monitoring
- support guide
- training impact
- known limitations

## OPS-005

Every incident has:

- severity
- owner
- communication
- containment
- resolution
- RCA where required
- follow-up action

---

# 46. Documentation Requirements

The product MUST maintain:

- User guides
- Admin guide
- Scanner guide
- Supervisor guide
- Platform Console guide
- API documentation
- Integration guides
- Security overview
- Privacy and retention guide
- Implementation workbook
- Import templates
- UAT scripts
- Support runbooks
- Incident playbooks
- Release notes
- Data dictionary
- Metric definitions
- Configuration reference
- Reason-code reference
- AI handoff state

---

# 47. Requirements Traceability Matrix

| Requirement Group | Source | Downstream |
|---|---|---|
| Tenant hierarchy | Phase 3 | IA, DB, API, Security |
| Account/Identity separation | Phase 4 | UX, DB, API |
| Authority model | Phase 4 | Permissions Matrix, Security |
| Pass/Credential separation | Phase 4 | QR, DB, API |
| Decision/Movement separation | Phase 4 | Scanner UX, Reporting |
| Community beachhead | Phase 2 | R1 Scope |
| Accountless visitor | Phase 2 | User Web |
| Android-first scanner | Phase 2 | Mobile Architecture |
| Opaque online credential | Phase 2 | Security/API |
| Offline risk tiers | Phase 1/2 | Scanner/Security |
| Privacy P0 | Phase 1/2 | Admin, Audit, Retention |
| Package and entitlements | Phase 3 | Platform Console/API |
| Safe commercial suspension | Phase 3 | Subscription/Operations |
| Movement north star | Phase 2 | Analytics |
| Configuration-first | Phase 0/4 | Config Engine |
| White-label one core | Phase 0/3 | Design/Deployment |

---

# 48. Open Questions

| ID | Open Question | Working Position | Closure |
|---|---|---|---|
| PRD-OQ-001 | Final R1 mobile framework | Evaluate against scanner performance and team | Phase 11 |
| PRD-OQ-002 | Final auth provider | Architecture/security decision | Phase 11/14 |
| PRD-OQ-003 | Final QR token profile | Opaque online default | Phase 14 |
| PRD-OQ-004 | Exact offline data subset | Minimum scoped bundle | Phase 14 |
| PRD-OQ-005 | Final pilot performance SLO | Measure prototype | Phase 11/16 |
| PRD-OQ-006 | Unit as Identity/resource/aggregate | Specialized resource | Phase 12 |
| PRD-OQ-007 | Exact relationship types | Template-driven catalog | Phase 5/10 |
| PRD-OQ-008 | Final messaging providers | Provider comparison | Phase 11/13 |
| PRD-OQ-009 | Final payment provider | Provider comparison | Phase 13 |
| PRD-OQ-010 | Exact privacy periods | Counsel/customer policy | Phase 14/19 |
| PRD-OQ-011 | Admin Mobile R1 subset | Only if pilot requires | Phase 6/7 |
| PRD-OQ-012 | Native User Mobile timing | R2 default | Phase 6/roadmap |
| PRD-OQ-013 | Dedicated scanner hardware | Benchmark phone devices first | Phase 16 |
| PRD-OQ-014 | Hardware integration in first customer | Not R1 dependency | Customer discovery |
| PRD-OQ-015 | Final price/package limits | Commercial validation | Finance/GTM |
| PRD-OQ-016 | Availability SLA | 99.9% proposed | Phase 11/17 |
| PRD-OQ-017 | Cross-tenant portfolio | No cross-tenant operational data by default | Future |
| PRD-OQ-018 | Emergency mode governance | Incident-linked policy | Phase 14/18 |

---

# 49. Risks

| Risk | PRD Control |
|---|---|
| Overbuilding universal scope | Release boundaries |
| Customer-specific fork | Configuration and extension rules |
| QR sharing | Credential profiles and replay controls |
| Weak network | Controlled offline |
| Guard confusion | Scanner-specific UX |
| Stale identity data | relationship validity and data ownership |
| Unsafe override | authority, step-up, audit |
| False occupancy | movement confirmation and reconciliation |
| Billing outage affects access | commercial/access separation |
| Privacy overcollection | minimum-data requirements |
| Device theft | enrollment and revocation |
| Multi-tenant leakage | tenant scope and tests |
| White-label fragmentation | one core and levels |
| Integration failure | failure isolation |
| Pilot scope creep | exclusions and acceptance |
| Unmeasured claims | KPI and evidence rules |

---

# 50. Future Considerations

**Future Enhancement**

- Native wallet passes
- NFC/BLE/UWB
- biometrics
- verifiable credentials
- decentralized identity
- privacy-preserving proofs
- advanced vehicle automation
- ANPR
- turnstile/barrier control
- AI policy assistance
- anomaly detection
- predictive occupancy
- template marketplace
- regional data residency
- government identity integration
- cross-organization federation
- managed security operations
- dedicated hardware
- on-premise deployment
- advanced event ticketing
- advanced payments and refunds
- customer self-service marketplace

---

# 51. Phase 5 Exit Criteria

Phase 5 is complete because:

- Product objectives and release scope are defined.
- Application surfaces are specified.
- Personas and actors are defined.
- Roles, permissions, and authority requirements are defined.
- Modules are defined.
- End-to-end journeys are defined.
- Functional requirements are defined with IDs.
- Rule engine and QR engine requirements are defined.
- Scanner and offline requirements are defined.
- Reporting and notification requirements are defined.
- Subscription, entitlement, billing, privacy, and audit requirements are defined.
- API and integration capability requirements are defined.
- Non-functional requirements are defined.
- Business rules are cataloged.
- Acceptance scenarios are defined.
- Release plan and roadmap are defined.
- Testing, security, operational, and documentation requirements are defined.
- Open questions and risks are preserved.
- Requirements are traceable to prior phases.

---

# 52. Phase 6 Input Contract

Phase 6 Information Architecture MUST translate this PRD into:

- Navigation model
- Sitemap
- Application map
- module hierarchy
- role-based entry points
- tenant/organization/site context switching
- feature matrix
- permissions map
- global search model
- settings architecture
- cross-application relationships
- mobile/web responsibility boundaries
- platform-console information structure

Phase 6 MUST preserve:

- Admin Web as primary configuration workspace
- Scanner App as dedicated field interface
- User Web as accountless pass and host surface
- User Mobile for recurring users
- Admin Mobile for supervision and urgent action
- Platform Console as operator control plane
- strict visibility by entitlement, permission, authority, and scope

---

# 53. Change Log

| Version | Date | Change | Author |
|---|---|---|---|
| 1.0 | 2026-07-13 | Created the complete production-grade PassOS PRD with application scope, users, permissions, workflows, functional requirements, NFRs, business rules, acceptance criteria, releases, and roadmap | PassOS Product Brain |

---

# 54. Version History

| Version | Status | Phase | Notes |
|---|---|---|---|
| 1.0 | Active Product Requirements Baseline | Phase 5 | Governs IA, UX, UI, configuration, architecture, database, API, security, analytics, QA, deployment, and operations |

---

# 55. Final PRD Baseline

**Locked Decision**

PassOS Release 1 must prove a complete, safe, and auditable community visitor-access outcome.

An authorized host creates an invitation. PassOS validates the host’s relationship, authority, limits, and organization state. A visitor Identity may be created without an Account. An approved request produces a Pass. A secure QR Credential presents that Pass without exposing unnecessary personal information.

At the gate, an approved Scanner Device and authenticated Operator capture the credential. PassOS records the Scan Attempt, evaluates the current Policy, produces an explainable Access Decision, and requires Confirmation before creating a Movement. Entry and Exit remain distinct. Occupancy derives from confirmed Movements and controlled corrections.

Admin Web governs identities, relationships, roles, authority, policies, passes, devices, restrictions, incidents, reports, configuration, imports, audit, and commercial visibility. User Web enables accountless visitors and host workflows. User Mobile supports recurring credentials and self-service. Admin Mobile supports urgent supervision. The Platform Console operates customers, tenants, packages, entitlements, support, release, billing, and platform security.

The product must remain multi-tenant, configurable, Arabic/English, RTL/LTR, white-label-ready, secure, private, accessible, auditable, maintainable, and extensible.

No implementation may collapse the distinctions that define access truth:

```text
Account ≠ Identity
Role ≠ Authority
Entitlement ≠ Permission
Pass ≠ Credential
Scan ≠ Decision
Decision ≠ Movement
Movement ≠ Occupancy
Payment ≠ Access
```

The PRD is now sufficiently defined for Phase 6 — Information Architecture.
