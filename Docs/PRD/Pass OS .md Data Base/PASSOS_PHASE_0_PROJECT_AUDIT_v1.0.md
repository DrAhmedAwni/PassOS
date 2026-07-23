# PassOS Project Brain — Phase 0 Project Audit and Canonical Baseline

**Document ID:** PASSOS-PB-00  
**Document Type:** Project Audit, Source Consolidation, Governance Baseline  
**Version:** 1.0  
**Status:** Phase 0 Baseline Approved for Use; Research Validation Pending  
**Owner:** Ahmed / PassOS Product Brain  
**Created:** 2026-07-13  
**Last Updated Phase:** Phase 0 — Project Audit  
**Market Context:** Egypt-first, MENA-ready, globally configurable  
**Confidentiality:** Internal Product and Implementation Source of Truth  

---

## 0. Document Classification Legend

Every material statement in the PassOS Project Brain must use one of the following classifications.

| Classification | Meaning | Governance Rule |
|---|---|---|
| **Locked Decision** | Explicitly approved, repeated consistently, or required by the governing master instruction | May not be changed without a documented decision and change reason |
| **Research-Based** | Supported by documented external evidence or verified source material | Must include source, date, relevance, and confidence |
| **Assumption** | Temporarily accepted to allow progress where evidence or a decision is missing | Must be registered, assigned a validation method, and retired or converted |
| **Proposal** | Recommended direction that has not yet been approved or sufficiently validated | Must not be treated as implemented scope |
| **Future Enhancement** | Intentionally deferred beyond the current release or maturity stage | Must include dependency and revisit trigger |
| **Superseded** | Previously proposed or approved content replaced by a newer documented decision | Must remain in history with the superseding reference |

**Application rule:** Classification is applied to requirements, decisions, architecture choices, policies, metrics, and material recommendations. It is not repeated before every explanatory sentence when the surrounding section already carries one classification.

---

# 1. Purpose

This document establishes the first controlled baseline for PassOS.

It consolidates the available PassOS project material, identifies what is genuinely locked, separates prior prompts from approved requirements, resolves known contradictions, defines canonical terminology, initializes governance registers, records missing evidence, and creates the dependency structure required for all later phases.

This document is not the final PRD, final architecture, final UX specification, or final market strategy. It is the governance layer that prevents those later outputs from becoming inconsistent collections of features.

---

# 2. Scope

Phase 0 covers:

- Available project-chat decisions and directives
- Available File Library PassOS sources
- Existing product identity and positioning
- Application-surface definitions
- Core access operating chain
- Existing domain and database foundations
- Existing MVP statements
- Existing configuration, security, audit, and internationalization principles
- Existing contradictions and unresolved choices
- Source integrity and document dependency gaps
- Initial decision, risk, assumption, research-gap, change, and traceability registers

Phase 0 does not claim to complete:

- Current market sizing
- Competitor validation
- Egyptian legal interpretation
- MENA regulatory comparison
- Pricing validation
- Customer interview findings
- Technical benchmarks
- Final quality-attribute targets
- Final MVP commercial wedge
- Final deployment topology
- Final cryptographic protocol
- Final UI visual identity

Those items are assigned to later phases and registered below.

---

# 3. Source Audit

## 3.1 Source Classes

### Tier A — Current Governing Instruction

**Locked Decision**

The PassOS Project Brain master instruction supplied on 2026-07-13 is the active governing process specification. It defines:

- The permanent Product Brain role
- The product category
- Product and industry scope
- Project governance requirements
- The sequential Phase 0–20 methodology
- Output quality and continuity rules
- Classification requirements
- Production-ready objective

Where this instruction conflicts with historical prompts, the current instruction governs unless a prior approved product decision is more specific and does not conflict.

### Tier B — Current Knowledge-Base and Master Product Sources

**Locked Decision / Source Baseline**

Available sources include:

- `00_START_HERE.md`
- `PassOS_Ultimate_Master_Prompt.md`
- `PASSOS_Project_Brain_v3.0_Master_Prompt.md`
- Historical consolidated PassOS PRD and research prompts

These sources consistently establish:

- PassOS as a universal access operating system
- The five main application surfaces
- A shared platform and source of truth
- Multi-tenancy
- Configuration-first behavior
- White-label readiness
- Egypt-first and MENA-ready positioning
- Separation of account, identity, role, authority, pass, QR token, scan, decision, and movement
- Security-first and audit-first product doctrine

### Tier C — Existing Technical Foundation

**Proposal with Partially Locked Domain Rules**

Available technical sources include:

- `passos_database_master_spec_v1.md`
- `passos_schema_v1.sql`
- `README.md` for the database pack

The database pack is a serious implementation foundation, but it is not yet the final production schema. Its conceptual separations and access-decision chain are promoted to locked domain rules. Individual tables, enum values, field choices, PostgreSQL version, indexes, and implementation patterns remain proposals until the Domain Model, Technical Architecture, Database Design, Security, and API phases validate them.

### Tier D — Historical Prompt Material

**Reference / Unverified Proposal**

Multiple historical “ultimate prompt,” “final PRD prompt,” and “missing research prompt” files provide useful requirements and gap lists. They are not automatically locked because many are instructions to another model rather than approved product outputs.

A prompt that says “include X” proves that X was requested for consideration. It does not, by itself, prove that X is an approved implementation decision.

---

## 3.2 Source Integrity Finding

**Risk / Missing Dependency**

`00_START_HERE.md` defines the following priority source hierarchy:

1. `01_PRODUCT_SOURCE_OF_TRUTH.md`
2. `02_INTERFACE_SYSTEM.md`
3. `03_USERS_ROLES_AUTHORITY.md`
4. `04_MODULES_AND_WORKFLOWS.md`
5. `05_QR_SCANNER_RULE_ENGINE.md`
6. `06_DATA_AND_TECHNICAL_ARCHITECTURE.md`
7. `07_UX_UI_REQUIREMENTS.md`
8. `08_COMMERCIAL_IMPLEMENTATION.md`
9. `09_SECURITY_PRIVACY_LEGAL.md`
10. `10_MVP_ROADMAP_QA.md`
11. `11_DECISIONS_GAPS_PROMPTS.md`

These files were referenced by the index but were not individually retrieved in the available File Library search used for this audit.

Therefore:

- They are registered as **missing source dependencies**.
- Their content is not treated as reviewed.
- No decision is attributed to them unless the same decision is independently present in an available source.
- Later ingestion of those files must trigger a source reconciliation review and Phase 0 version update.

---

# 4. Canonical Project Summary

## 4.1 Product Identity

**Locked Decision**

| Field | Canonical Value |
|---|---|
| Product Name | PassOS |
| Product Category | Universal QR Access Operating System |
| Extended Category | Configurable, multi-tenant digital-pass and access-decision platform |
| Tagline | One Pass. Every Access. |
| Arabic Tagline | تصريح واحد. لكل دخول. |
| Core Promise | Create. Scan. Verify. Control. |
| Arabic Core Promise | أنشئ. امسح. تحقق. تحكم. |
| Initial Market | Egypt |
| Expansion Readiness | MENA first, globally configurable |
| Business Model Direction | Multi-tenant SaaS, implementation/setup fees, recurring subscriptions, usage, add-ons, white-label, and enterprise contracts |
| Product Objective | Production-ready enterprise-grade platform, not merely a prototype |

## 4.2 Product Definition

**Locked Decision**

PassOS is the operating system behind configurable real-world access.

It enables an organization to define identities, accounts, relationships, roles, permissions, authority scopes, locations, zones, access points, pass templates, policies, QR credentials, scanner devices, access decisions, confirmed movements, reports, audit records, and commercial entitlements through one connected platform.

PassOS is not:

- A static QR generator
- Only a ticketing system
- Only an event application
- Only a visitor form
- Only a scanner
- A collection of disconnected dashboards
- A separate custom codebase for every industry
- A system that assumes a successful scan equals a completed entry
- A system that places protected personal information directly inside QR payloads

## 4.3 Canonical Operating Chain

**Locked Decision**

```text
Client Discovery / Setup
→ Organization Configuration
→ Account
→ Identity
→ Relationship
→ Role
→ Permission
→ Authority Scope
→ Access Channel
→ Location
→ Zone
→ Access Point
→ Pass Template
→ Access Policy
→ Pass
→ QR Credential / Token
→ Scanner Device and Operator Context
→ Scan Attempt
→ Rule Evaluation
→ Access Decision
→ Human or Automated Confirmation
→ Access Movement
→ Occupancy / Attendance State
→ Notifications
→ Reporting and Analytics
→ Governance and Audit
→ Usage, Subscription, and Billing
```

This chain is canonical, but not every workflow requires every optional stage. For example, payment, booking, a linked login account, identity documents, or supervisor approval may be disabled by policy. Configuration may remove optional steps; it may not bypass mandatory security, decision, tenancy, and audit controls.

## 4.4 Application Architecture

**Locked Decision**

PassOS has five primary customer and operational application surfaces plus one platform-operator console.

| Surface | Primary Purpose |
|---|---|
| User Web | Browser-based end-user account, pass, invitation, booking, and support experience |
| User Mobile | Native or cross-platform end-user experience with secure pass wallet and device capabilities |
| Admin Web | Primary organization configuration, administration, reporting, and governance workspace |
| Admin Mobile | Mobile supervision, approvals, incidents, alerts, and urgent administration |
| Scanner / Guard App | Dedicated field application for scan, verification, decisions, movement confirmation, offline controls, and incident capture |
| PassOS Platform Console | Internal super-administration for tenants, packages, entitlements, support, release controls, billing operations, and platform security |

The Platform Console is not counted as a sixth client application. It is the operator control plane for the shared SaaS platform.

## 4.5 Shared Platform

**Locked Decision**

All surfaces use shared platform capabilities and one governed source of truth:

- Authentication and identity
- Organization and tenancy
- Role, permission, authority, and policy enforcement
- Pass and QR credential engine
- Access rule engine
- Scanner device governance
- Notifications
- Reporting and analytics
- Audit and governance
- Subscription and entitlement enforcement
- Billing and usage
- Configuration
- Branding and localization
- Integration and API layer

## 4.6 Industry Model

**Locked Decision**

PassOS supports many industries through reusable primitives, configurable templates, modules, policies, terminology, and workflow composition.

Supported domains include:

- Events and conferences
- Residential compounds and communities
- Visitors, residents, owners, tenants, and family members
- Beaches, resorts, clubs, and gyms
- Facilities and bookings
- Parking and vehicles
- Staff, employees, vendors, contractors, and service providers
- Membership organizations
- Education
- Healthcare
- Hospitality
- Enterprise
- Government
- Future industries

The platform must not create a separate core engine for each industry.

---

# 5. Canonical Product Doctrine

## 5.1 Non-Negotiable Domain Rules

**Locked Decision**

1. Every operational record belongs to a governed tenant or platform scope.
2. Account is not identity.
3. Identity may exist without a login account.
4. Role is not authority.
5. Permission is an action; authority defines where, when, and over what scope that action is exercisable.
6. Pass is not QR token.
7. QR token is a credential representation, not the entitlement itself.
8. Scan attempt is not access decision.
9. An allowed decision is not automatically a confirmed movement.
10. Movement and occupancy state must be derived from confirmed access actions, not raw scan counts.
11. QR payloads must not expose unnecessary personal data.
12. Sensitive actions must be auditable.
13. Deactivation, revocation, suspension, retention, and archival must be preferred over uncontrolled destructive deletion.
14. Every denial, warning, review state, and override must have a reason code and audit context.
15. Scanner devices and scanner operators must both be authorized.
16. Offline access is risk-based and explicitly permitted, never assumed.
17. Client-facing terminology may change; canonical internal entity meanings may not.
18. Hidden modules and paths must be enforced by entitlement and permission, not merely hidden visually.
19. Demo, test, and production data must be isolated.
20. Configuration cannot weaken minimum platform security requirements.

## 5.2 Configuration-First Rule

**Locked Decision**

The following must be configurable within safe platform boundaries:

- Industry template
- Enabled modules
- Role templates
- Permission templates
- Authority scope patterns
- Approval policies
- Pass templates
- QR policies
- Access rules
- Locations, zones, access points, and movement directions
- Identity types
- Relationship types
- Booking and payment requirements
- Notifications and communication channels
- Reports and dashboards
- Branding
- Terminology
- Language and locale
- Timezone and date/time conventions
- Package limits
- Feature flags
- White-label settings

Configuration must be schema-governed, versioned, validated, auditable, and migratable. Arbitrary unvalidated JSON must not become the permanent product architecture.

---

# 6. Contradiction and Inconsistency Resolution

## CR-001 — Five Applications versus Six Applications

**Status:** Resolved  
**Classification:** Locked Decision

Earlier sources describe five main applications, while the ultimate master prompt also defines a Super Admin web platform.

**Resolution:** PassOS has five primary client/field applications and one PassOS operator control plane. The operator control plane is mandatory but is categorized separately to preserve the five-interface product model.

---

## CR-002 — Universal Platform versus First Sellable MVP

**Status:** Resolved  
**Classification:** Locked Decision

The final product must support all five application surfaces and many industries. Earlier MVP language sometimes proposes Admin Web + Scanner App + responsive User Web or User Mobile rather than completing every native application immediately.

**Resolution:** Universal scope describes the target platform architecture, not the first production release. MVP release scope may sequence applications, but no MVP shortcut may create incompatible domain models or duplicated engines.

Final MVP application sequencing remains a Phase 2 and Phase 5 decision after research.

---

## CR-003 — Industry-Neutral Core versus Industry Features

**Status:** Resolved  
**Classification:** Locked Decision

The platform must serve industries such as compounds, events, beaches, parking, and staff access while avoiding hardcoded one-industry logic.

**Resolution:** Build:

1. Universal core primitives
2. Optional reusable domain modules
3. Configurable vertical templates
4. Explicit extension contracts

A feature may enter the shared platform when it is expressed as a reusable domain capability. Examples:

- Event session attendance is an event-domain module using universal identity, pass, policy, scan, and movement primitives.
- Visitor invitation is a visitor-domain module using host relationships, validity, approval, and pass issuance.
- Parking is a vehicle-access module using vehicle identity, zone capacity, time, payment, and movement.

---

## CR-004 — Static, Dynamic, Opaque, Signed, and Offline QR

**Status:** Resolved at Concept Level  
**Classification:** Locked Decision + Research Gap

PassOS must support multiple credential policies, but those terms describe different dimensions and must not be treated as mutually exclusive product types.

**Resolution:**

- The pass is the entitlement.
- The QR is the presentation channel.
- The token or signed claim is the credential.
- Static versus rotating describes presentation behavior.
- Opaque versus self-contained describes verification architecture.
- Single-use, multi-use, count-limited, and time-windowed describe policy.
- Online versus offline-verifiable describes validation capability.
- Device binding and anti-replay describe controls.

**Unresolved:** The exact cryptographic and token profile for each risk tier requires Phase 1 and Phase 14 validation.

---

## CR-005 — Full Offline Support versus Controlled Offline Support

**Status:** Resolved  
**Classification:** Locked Decision

**Resolution:** Online validation is the default source of truth. Offline decisions are allowed only through explicit organization, access-point, pass-policy, device, time-window, cache, key, and risk controls. High-risk flows may be online-only.

“Offline support” does not mean unrestricted local acceptance.

---

## CR-006 — Microservices Requirement versus Maintainable Initial Architecture

**Status:** Resolved for Planning  
**Classification:** Proposal / Open Architecture Decision

The governing build plan requests microservice architecture output, while an early-stage product may be safer to build as a modular monolith with clear bounded contexts.

**Resolution:** Phase 11 must define service boundaries, contracts, events, ownership, and extraction paths. Deployment as one modular application, several services, or full microservices remains an Architecture Decision Record based on scale, team, reliability, cost, and operational evidence.

No implementation may become a tightly coupled monolith without bounded contexts. No microservice split may be adopted merely to appear enterprise-grade.

---

## CR-007 — Current SQL Schema versus Final Database

**Status:** Resolved  
**Classification:** Proposal with Locked Concepts

**Resolution:** The current PostgreSQL schema is the database foundation, not the final production contract.

Promoted to locked:

- Tenant scoping
- Account/identity separation
- Role/permission/authority separation
- Pass/token separation
- Scan/decision/movement separation
- Auditability
- Reason-coded decisions
- Device governance
- Demo/live isolation

Still provisional:

- Exact tables and column names
- PostgreSQL 15+ as final version
- Enum design
- Generic UUID scope references
- JSONB configuration fields
- Soft-delete implementation
- RLS implementation details
- Index plan
- Partitioning
- reporting views
- archival strategy

---

## CR-008 — Account Before Identity versus Identity Before Account

**Status:** Resolved  
**Classification:** Locked Decision

Different diagrams show identity and account in different sequence.

**Resolution:** They are separate aggregates and neither universally precedes the other.

- Self-registration may create an account first and later bind an identity.
- Imported residents, visitors, staff, attendees, vehicles, or contractors may create identities without accounts.
- A trusted identity may receive an account invitation later.
- A login account may hold memberships in several organizations and link to tenant-specific identities where policy permits.

Documentation must show the relationship rather than enforce one creation sequence.

---

## CR-009 — “Every Statement Must Be Labeled”

**Status:** Resolved as Documentation Convention  
**Classification:** Locked Decision

**Resolution:** Every material requirement, decision, assumption, research finding, proposal, and future enhancement must be classified. Repeating a label before every descriptive sentence is not required when a table row, section, or requirement block already carries the label.

---

## CR-010 — Broad Feature Universe versus Production Focus

**Status:** Resolved at Governance Level  
**Classification:** Locked Decision

**Resolution:** The architecture must remain universal, but go-to-market and MVP must be focused. “Can support” does not mean “must sell to or fully implement every vertical in release one.”

The market wedge and MVP vertical sequence are not yet locked.

---

# 7. Initial Decision Register

| ID | Decision | Classification | Status | Rationale | Revisit Trigger |
|---|---|---|---|---|---|
| DEC-001 | Product name is PassOS | Locked Decision | Active | Repeated approved identity | Formal rebrand |
| DEC-002 | Category is Universal QR Access Operating System | Locked Decision | Active | Prevents event/scanner reduction | Positioning research may refine external wording |
| DEC-003 | Egypt-first, MENA-ready | Locked Decision | Active | Repeated market direction | Phase 1 market evidence |
| DEC-004 | Multi-tenant platform | Locked Decision | Active | Core business and architecture model | None without business-model change |
| DEC-005 | Configuration-first shared core | Locked Decision | Active | Required for multiple industries | Configuration-engine validation |
| DEC-006 | White-label readiness | Locked Decision | Active | Commercial and deployment requirement | Packaging and operational-cost review |
| DEC-007 | Five primary applications plus operator console | Locked Decision | Active | Reconciles interface sources | MVP sequencing only |
| DEC-008 | Shared source of truth across applications | Locked Decision | Active | Required for consistent access decisions | Architecture detail only |
| DEC-009 | Account and identity remain separate | Locked Decision | Active | Supports imported identities and multi-tenant memberships | None |
| DEC-010 | Role, permission, and authority remain separate | Locked Decision | Active | Prevents overbroad access | Authority-model research |
| DEC-011 | Pass and QR token remain separate | Locked Decision | Active | Supports rotation, revocation, multiple presentations | Credential-profile research |
| DEC-012 | Scan, decision, and movement remain separate | Locked Decision | Active | Reporting and occupancy truth | None |
| DEC-013 | No unnecessary personal data in QR | Locked Decision | Active | Security and privacy principle | Exact payload design |
| DEC-014 | Access decisions use reason codes | Locked Decision | Active | UX, operations, audit, analytics | Reason-code taxonomy versioning |
| DEC-015 | Sensitive actions are audited | Locked Decision | Active | Governance requirement | Audit-retention details |
| DEC-016 | Online validation is default; offline is risk-based | Locked Decision | Active | Security and operational reality | Offline prototype evidence |
| DEC-017 | Arabic/English and RTL/LTR support | Locked Decision | Active | Egypt/MENA requirement | Locale expansion |
| DEC-018 | Client terminology never changes canonical data meaning | Locked Decision | Active | Prevents model fragmentation | None |
| DEC-019 | Demo and live environments/data are isolated | Locked Decision | Active | Security, sales, and QA | Environment architecture |
| DEC-020 | Deactivation/revocation preferred to destructive deletion | Locked Decision | Active | Audit and referential integrity | Legal erasure requirements |
| DEC-021 | Full product is production-ready, not prototype-only | Locked Decision | Active | Governing objective | Release sequencing only |
| DEC-022 | Existing SQL is a foundation, not final schema | Locked Decision | Active | Prevents premature implementation lock-in | Phase 12 approval |
| DEC-023 | Service boundaries must be defined before deployment style | Proposal | Open | Avoids premature microservices | Phase 11 ADR |
| DEC-024 | Market wedge is not yet locked | Assumption | Open | Competing prior MVP verticals | Phase 1 and 2 evidence |
| DEC-025 | Native User Mobile and Admin Mobile may be sequenced after web/scanner MVP | Proposal | Open | Cost and focus consideration | Phase 2 product strategy |
| DEC-026 | Hardware gate automation is outside initial software MVP | Proposal | Open | Prior scope language and implementation risk | Customer demand and pilot |
| DEC-027 | National ID storage should be minimized or excluded from MVP unless necessary | Proposal | Open | Privacy and compliance risk | Egyptian legal review |
| DEC-028 | Architecture must support B2B, B2B2C, and enterprise deployment | Locked Decision | Active | Repeated business direction | Commercial validation |
| DEC-029 | Package entitlements must be enforced server-side | Locked Decision | Active | Security and revenue integrity | Detailed entitlement architecture |
| DEC-030 | All later deliverables must trace back to requirements and decisions | Locked Decision | Active | Project Brain governance | None |

---

# 8. Canonical Terminology Dictionary

| Term | Canonical Meaning | Not Equivalent To |
|---|---|---|
| Platform User | Global authentication principal capable of signing in | Tenant identity or membership |
| Organization | Tenant or governed client entity operating PassOS | Location |
| Organization Membership | A platform user’s relationship and account status within one organization | Real-world identity |
| Identity | A governed real-world person or access subject record | Login account |
| Identity Relationship | A typed, time-bounded relation between identities or subjects | Role |
| Role | Named bundle of permissions | Authority scope |
| Permission | Exact allowed or denied action on a resource type | Job title |
| Authority | Accountable right to exercise permissions within defined scope, time, and constraints | Role alone |
| Access Channel | Interface or protocol through which a principal may act | Physical access point |
| Location | Site, branch, venue, property, building, or physical operating place | Zone |
| Zone | Logical or physical area within a location | Access point |
| Access Point | Controlled checkpoint, gate, door, entrance, exit, or scan station | Scanner device |
| Scanner Device | Approved physical device running the Scanner / Guard App | Scanner operator |
| Scanner Operator | Authorized membership using a scanner device | Device |
| Pass Template | Reusable definition for creating passes | Issued pass |
| Access Policy | Versioned rules that determine eligibility and decision behavior | Pass template alone |
| Pass | Issued entitlement with validity, state, subject, scope, and policy bindings | QR token |
| QR Credential | Machine-readable presentation used to carry or reference a verifiable credential | Personal record |
| QR Token | Opaque or signed credential material used for validation | Pass |
| Scan Attempt | Recorded attempt to read and submit a credential | Decision |
| Access Decision | Rule-engine output: allow, deny, warning, review, or error | Movement |
| Movement | Confirmed entry, exit, check-in, check-out, or session transition | Allowed scan |
| Occupancy | Derived or reconciled count/state based on movements and corrections | Total scans |
| Approval Request | Workflow object requiring authorized decision | Access decision |
| Override | Audited authorized action changing or bypassing a prior decision outcome | Silent manual entry |
| Blacklist / Watch Restriction | Governed restriction or review condition with scope, reason, dates, and authority | Informal note |
| Module | Deployable/configurable business capability | Industry |
| Industry Template | Preconfigured composition of modules, terminology, roles, rules, and workflows | Separate product codebase |
| Entitlement | Subscription/package right to use a module, feature, capacity, or volume | User permission |
| Configuration | Versioned tenant-specific behavior within platform constraints | Custom code by default |
| Audit Event | Append-oriented record of actor, action, target, context, reason, and change | General application log |
| Incident | Operational or security case requiring ownership, status, evidence, and resolution | Access denial only |
| Platform Console | PassOS operator control plane | Client Admin Web |

---

# 9. Assumption Register

| ID | Assumption | Impact if Wrong | Validation Method | Target Phase | Status |
|---|---|---|---|---|---|
| ASM-001 | Egyptian organizations experience material pain from manual lists, screenshots, paper passes, and disconnected scanners | Weakens value proposition | Interviews and market research | Phase 1 | Open |
| ASM-002 | A software-first QR access platform can enter without proprietary gate hardware | Changes MVP and sales model | Competitor and buyer research | Phase 1 | Open |
| ASM-003 | Buyers will accept SaaS plus implementation/setup fees | Changes pricing model | Pricing interviews and competitor analysis | Phase 1–2 | Open |
| ASM-004 | One shared domain model can support launch verticals without excessive complexity | Could cause over-generalization | Domain modeling and vertical workflow comparison | Phase 4 | Open |
| ASM-005 | Arabic/English covers launch-language needs | May require French or other locales | Market interview validation | Phase 1–2 | Open |
| ASM-006 | Most launch access decisions can be online | Offline complexity may be higher | Site connectivity research and prototype | Phase 1 and 14 | Open |
| ASM-007 | Smartphone camera scanning is sufficient for initial pilots | Hardware/performance may be inadequate | Field prototype in sunlight, low light, weak networks | Phase 1 and 16 | Open |
| ASM-008 | Organizations can provide trusted source data for identities and authorities | Onboarding may fail | Customer workflow interviews | Phase 1 and 18 | Open |
| ASM-009 | White-label demand justifies architecture and operational complexity | May overbuild | Commercial discovery | Phase 1–3 | Open |
| ASM-010 | PostgreSQL is suitable as the primary transactional database | Architecture could require alternatives | Technical architecture review | Phase 11–12 | Open |
| ASM-011 | A modular monolith may be the safest initial deployment | Could conflict with scale or team needs | ADR based on load and org design | Phase 11 | Open |
| ASM-012 | The target user base has sufficient smartphone and messaging access | User web/mobile adoption risk | User research by segment | Phase 1 and 7 | Open |
| ASM-013 | Visitors can be invited without mandatory account creation in many workflows | May conflict with identity/compliance needs | Vertical workflow and legal research | Phase 1 and 5 | Open |
| ASM-014 | Payment is optional and policy-driven rather than mandatory core flow | Some verticals may require payment-first architecture | Market and workflow research | Phase 1–5 | Open |
| ASM-015 | National ID should not be a default required field | Could limit some regulated clients | Egyptian legal and buyer validation | Phase 1 and 14 | Open |

---

# 10. Initial Risk Register

Scoring uses Probability (P) and Impact (I) from 1–5. Score = P × I.

| ID | Risk | P | I | Score | Initial Mitigation | Owner Phase |
|---|---|---:|---:|---:|---|---|
| RSK-001 | Product becomes too broad to build or sell | 5 | 5 | 25 | Universal architecture, focused launch wedge, strict release gates | Phase 1–5 |
| RSK-002 | Missing canonical source files cause hidden contradictions | 4 | 4 | 16 | Register missing sources; reconcile on ingestion | Phase 0 |
| RSK-003 | Premature database coding locks weak abstractions | 4 | 5 | 20 | Treat SQL as foundation; approve domain model before migration freeze | Phase 4, 12 |
| RSK-004 | Weak QR design permits screenshot sharing, replay, or forgery | 4 | 5 | 20 | Risk-tier credentials, rotation, expiry, device context, anti-replay | Phase 1, 14 |
| RSK-005 | Offline validation creates stale or unauthorized access | 4 | 5 | 20 | Preauthorization, signed policy bundles, short TTL, revocation strategy, risk tiers | Phase 14 |
| RSK-006 | Cross-tenant data leakage | 3 | 5 | 15 | Tenant-context enforcement, RLS/authorization tests, audit and isolation | Phase 11–16 |
| RSK-007 | Role model grants excessive authority | 4 | 5 | 20 | Separate permission and scoped authority; least privilege; approval | Phase 4, 5, 14 |
| RSK-008 | Gate staff cannot use scanner reliably in field conditions | 4 | 4 | 16 | Outdoor UX, sound/haptics, low-light testing, field mode, training | Phase 1, 7, 16, 18 |
| RSK-009 | Access reports misstate actual occupancy | 4 | 4 | 16 | Separate decision and movement; reconciliation workflows | Phase 4, 15 |
| RSK-010 | Client configuration becomes unsafe or impossible to maintain | 4 | 5 | 20 | Typed schemas, versioning, validation, migrations, change preview | Phase 10 |
| RSK-011 | White-label variants create release and support fragmentation | 4 | 4 | 16 | Tokenized theme system, one codebase, controlled domains/config | Phase 8, 10, 17 |
| RSK-012 | Egyptian privacy and monitoring obligations are misunderstood | 3 | 5 | 15 | Official-source research and Egyptian counsel review | Phase 1, 14, 19 |
| RSK-013 | National ID, photo, vehicle, child, or blacklist data creates high privacy exposure | 4 | 5 | 20 | Data minimization, optional capture, purpose/retention controls, encryption | Phase 1, 14 |
| RSK-014 | Pricing fails to cover onboarding, messaging, support, and white-label costs | 4 | 4 | 16 | Unit economics and cost-to-serve model | Phase 1–3 |
| RSK-015 | Microservice complexity slows delivery and weakens reliability | 3 | 4 | 12 | Architecture ADR; modular boundaries before distributed deployment | Phase 11 |
| RSK-016 | Customer organizations provide outdated resident/staff authority data | 4 | 5 | 20 | Expiry, attestations, ownership, bulk reconciliation, governance dashboards | Phase 5, 18 |
| RSK-017 | Manual override becomes an abuse path | 4 | 5 | 20 | Step-up auth, reason codes, limits, alerts, dual approval for high risk | Phase 5, 14, 15 |
| RSK-018 | Scanner device loss or compromise enables unauthorized operation | 3 | 5 | 15 | Device approval, binding, remote revocation, session expiry, integrity checks | Phase 14 |
| RSK-019 | Integration failures block access or payment | 3 | 4 | 12 | Graceful degradation, idempotency, retries, circuit breakers, manual review | Phase 11, 13, 17 |
| RSK-020 | Government/healthcare claims expand compliance beyond product maturity | 3 | 5 | 15 | Defer regulated deployments until controls and counsel are ready | Phase 1–3 |

---

# 11. Research Gap Register

| ID | Research Gap | Required Evidence | Decision Enabled | Priority |
|---|---|---|---|---|
| RG-001 | Best Egypt launch wedge | Buyer interviews, sales cycles, willingness to pay, implementation complexity | MVP vertical and GTM | Critical |
| RG-002 | Egypt competitor landscape | Local and global feature/pricing/implementation comparison | Positioning and differentiation | Critical |
| RG-003 | Manual access-control pain by vertical | Interviews and workflow observation | Problem validation and UX | Critical |
| RG-004 | Egypt personal-data legal obligations | Official law, regulations, regulator guidance, legal review | Privacy architecture and policies | Critical |
| RG-005 | Controller/processor and white-label data roles | Legal and contractual analysis | DPA, terms, operational ownership | Critical |
| RG-006 | National ID, photo, plate, child, and blacklist controls | Legal and operational evidence | Data-minimization rules | Critical |
| RG-007 | QR credential security options | Standards, vendor guidance, threat analysis, prototypes | Token architecture | Critical |
| RG-008 | Offline validation feasibility | Network conditions, device clock behavior, revocation windows, pilot tests | Offline policy | Critical |
| RG-009 | Scanner field UX | Guard interviews, sunlight/low-light tests, gloves, noise, low literacy | Scanner specification | Critical |
| RG-010 | Authentication patterns by persona | User research and enterprise requirements | Login, OTP, MFA, SSO scope | High |
| RG-011 | Identity verification levels | Vertical needs, legal constraints, fraud risk | Verification policy engine | High |
| RG-012 | Authority-governance model | Enterprise IAM practices and customer workflows | RBAC/ABAC design | High |
| RG-013 | Pricing and cost to serve | Hosting, messaging, payment, support, onboarding, sales costs | Packages and margins | Critical |
| RG-014 | White-label willingness to pay | Buyer research and competitor practices | Product packaging | High |
| RG-015 | Hardware integration demand | Buyer interviews, access-control vendors, protocol landscape | Hardware roadmap | High |
| RG-016 | Payment providers in Egypt | Provider capabilities, pricing, settlement, refunds, APIs | Payment module | High |
| RG-017 | Messaging channel feasibility | WhatsApp/SMS/email/push provider policies and costs | Notification architecture | High |
| RG-018 | Accessibility and language needs | WCAG, Arabic UX research, field observations | Design system | High |
| RG-019 | MENA expansion compliance | Country-by-country official sources | Localization and hosting controls | Medium before Egypt MVP |
| RG-020 | Performance and availability targets | Expected scan volume, gate peaks, customer SLAs | NFRs and architecture | Critical |
| RG-021 | Data retention expectations | Legal, security, operational, customer requirements | Retention engine | High |
| RG-022 | Incident and support operating model | Customer expectations and staffing assumptions | Operations design | High |
| RG-023 | App distribution constraints | Apple/Google enterprise/public distribution and scanner device management | Mobile deployment | High |
| RG-024 | Real-time occupancy reliability | Workflow observation and reconciliation needs | Analytics and safety design | High |
| RG-025 | Procurement and implementation cycle | Buyer research and enterprise procurement | GTM and roadmap | High |

---

# 12. Open Questions Register

These questions are recorded for systematic closure. They are not requests to pause the project.

| ID | Open Question | Default Working Position | Closure Phase |
|---|---|---|---|
| OQ-001 | Which vertical is the first sellable wedge? | Compare compound visitor, event, and beach/facility access | Phase 1–2 |
| OQ-002 | Which applications must ship in Release 1? | Admin Web + Scanner App + user-facing responsive surface are minimum candidates | Phase 2 and 5 |
| OQ-003 | Is native User Mobile required for first pilot? | Not assumed until persona and adoption evidence | Phase 1–2 |
| OQ-004 | Is native Admin Mobile required for first pilot? | Treat as later unless urgent approvals require it | Phase 1–2 |
| OQ-005 | What offline risk tiers are commercially necessary? | Online-first; limited preauthorized offline | Phase 1 and 14 |
| OQ-006 | Which credential profile is used per pass risk tier? | Opaque online token as default candidate | Phase 1 and 14 |
| OQ-007 | What data is mandatory for an identity? | Minimal per workflow and jurisdiction | Phase 1, 4, 14 |
| OQ-008 | Can one platform user link to multiple organization identities? | Yes, with explicit bindings and tenant isolation | Phase 4 |
| OQ-009 | How are household/unit/employee/vendor relationships modeled? | Typed, time-bounded relationship model | Phase 4 |
| OQ-010 | What is the production deployment topology? | Modular boundaries first; topology decided by ADR | Phase 11 |
| OQ-011 | What are exact availability and latency SLOs? | Not yet set | Phase 1, 11 |
| OQ-012 | Is hardware gate control in early roadmap? | API-ready but not initial dependency | Phase 1–3 |
| OQ-013 | What payment flows are needed in MVP? | Optional payment status and external-provider integration | Phase 1–5 |
| OQ-014 | What white-label depth is commercially justified? | Branding/domain/terminology first; dedicated binaries later | Phase 1–3 |
| OQ-015 | Who is legal data controller for each deployment model? | Client likely controller and PassOS processor in many SaaS cases, subject to counsel | Phase 1 and 19 |
| OQ-016 | What is the policy for accountless visitors? | Allowed for low-risk invitations with controlled identity data | Phase 1 and 5 |
| OQ-017 | Which reports are contractual versus optional analytics? | Operational and audit truth first | Phase 2, 5, 15 |
| OQ-018 | What is the source of truth for authority changes? | Authorized tenant administrator workflows with audit and expiry | Phase 4–5 |
| OQ-019 | How are correction and reconciliation of movements handled? | Audited correction events, never silent edits | Phase 4, 5, 15 |
| OQ-020 | What is the exact release and pricing model? | Subscription + setup + usage/add-ons | Phase 1–3 |

---

# 13. Initial Requirements Traceability Matrix

| Requirement ID | Requirement | Source Status | Downstream Artifacts | Verification |
|---|---|---|---|---|
| REQ-CORE-001 | Support a multi-tenant organization model | Locked | Business Architecture, Domain Model, DB, API, Security | Tenant-isolation tests |
| REQ-CORE-002 | Use one shared source of truth across applications | Locked | Technical Architecture, API, Data | Cross-surface consistency tests |
| REQ-CORE-003 | Separate account and identity | Locked | Domain Model, PRD, DB, API, UX | Entity and workflow tests |
| REQ-CORE-004 | Separate role, permission, and authority | Locked | Permissions Model, DB, API, Security | Authorization matrix tests |
| REQ-CORE-005 | Separate pass and QR credential | Locked | QR Engine, DB, API, Security | Rotation/revocation tests |
| REQ-CORE-006 | Separate scan, decision, and movement | Locked | Rule Engine, Scanner UX, DB, Reporting | Decision/movement integrity tests |
| REQ-CORE-007 | Provide User Web and User Mobile target surfaces | Locked target | IA, UX, UI, API | End-to-end acceptance |
| REQ-CORE-008 | Provide Admin Web and Admin Mobile target surfaces | Locked target | IA, UX, UI, API | End-to-end acceptance |
| REQ-CORE-009 | Provide dedicated Scanner / Guard App | Locked | Scanner Spec, Security, Offline, QA | Field and security tests |
| REQ-CORE-010 | Provide PassOS Platform Console | Locked | Business Architecture, IA, UX, Security | Operator acceptance |
| REQ-CFG-001 | Configure modules, roles, permissions, branding, terminology, localization, and policies | Locked | Configuration Engine, DB, API, UX | Configuration schema tests |
| REQ-SEC-001 | Do not expose unnecessary PII in QR | Locked | Security, QR Spec | Payload inspection |
| REQ-SEC-002 | Enforce tenant isolation | Locked | Architecture, DB, API, QA | Penetration and automated isolation tests |
| REQ-SEC-003 | Authorize scanner operator and device | Locked | Scanner, IAM, DB, API | Enrollment/revocation tests |
| REQ-SEC-004 | Audit sensitive actions | Locked | Audit Architecture, DB, Reports | Audit completeness tests |
| REQ-SEC-005 | Use reason codes for nontrivial access outcomes | Locked | Rule Engine, UX, Analytics | Rule contract tests |
| REQ-OFF-001 | Offline validation is explicit and risk-based | Locked | Security, Scanner, Sync, QA | Offline scenario tests |
| REQ-I18N-001 | Support Arabic/English and RTL/LTR | Locked | Design System, UX, Content, QA | Localization and RTL tests |
| REQ-ACC-001 | Meet defined accessibility requirements | Locked principle | Design System, UX, QA | WCAG audit |
| REQ-COM-001 | Enforce subscription and package entitlements | Locked | Billing, Config, API, Security | Entitlement tests |
| REQ-REP-001 | Reports must distinguish scans, decisions, and movements | Locked | Reporting, Analytics, DB | Metric reconciliation |
| REQ-OPS-001 | Support onboarding, operations, incidents, and support documentation | Locked | Operations, Documentation | Runbook exercises |
| REQ-AI-001 | Preserve project context for future AI continuation | Locked | AI Handoff, Registers, Versioning | Handoff replay audit |

---

# 14. Initial Document Dependency Map

```mermaid
flowchart TD
    A[PB-00 Phase 0 Audit and Registers]
    B[Phase 1 Research Evidence Pack]
    C[Phase 2 Product Strategy]
    D[Phase 3 Business Architecture]
    E[Phase 4 Domain Model]
    F[Phase 5 Master PRD]
    G[Phase 6 Information Architecture]
    H[Phase 7 UX Specifications]
    I[Phase 8 Design System]
    J[Phase 9 Screen Inventory]
    K[Phase 10 Configuration Engine]
    L[Phase 11 Technical Architecture]
    M[Phase 12 Database Design]
    N[Phase 13 API Specification]
    O[Phase 14 Security and Threat Model]
    P[Phase 15 Reporting and Analytics]
    Q[Phase 16 QA and Testing]
    R[Phase 17 Deployment and SRE]
    S[Phase 18 Operations]
    T[Phase 19 Documentation]
    U[Phase 20 AI Handoff]

    A --> B
    A --> C
    B --> C
    C --> D
    C --> E
    D --> E
    E --> F
    F --> G
    F --> K
    F --> L
    G --> H
    H --> I
    H --> J
    I --> J
    E --> K
    E --> L
    K --> L
    L --> M
    L --> N
    L --> O
    M --> N
    N --> O
    F --> P
    M --> P
    O --> Q
    J --> Q
    N --> Q
    P --> Q
    Q --> R
    R --> S
    F --> T
    S --> T
    A --> U
    T --> U
```

---

# 15. Phase 0 Missing Information

## 15.1 Missing Project Sources

- The eleven canonical files referenced by `00_START_HERE.md`
- Any completed competitor-research report
- Any completed Egyptian legal/compliance report
- Any completed interviews, transcripts, survey data, or pilot feedback
- Any approved visual identity or brand guide
- Any approved pricing model
- Any approved architecture ADRs
- Any source repository, codebase, backlog, or deployed prototype
- Any finalized infrastructure or cloud decision
- Any hardware/device testing results
- Any formal privacy or legal review
- Any formal investment, budget, team-capacity, or delivery constraint

## 15.2 Missing Business Inputs

- Named launch customer profile
- Confirmed decision-maker and buyer persona
- Expected customer count and organization size
- Expected gates/access points
- Expected peak scans per minute
- Expected identity/pass volumes
- Support hours and SLA expectations
- Implementation staffing model
- Sales-cycle assumptions
- Contract and procurement constraints
- Target gross margin
- Initial budget and team composition

## 15.3 Missing Technical Inputs

- Repository and stack status
- Cloud/provider constraints
- Mobile framework
- Authentication provider
- Messaging providers
- Payment provider
- Device-management requirements
- Supported Android/iOS versions
- Hardware scanner or camera requirements
- Data-residency requirements
- Observability stack
- Backup and disaster-recovery targets

These gaps do not block research. They must be converted into evidence, assumptions, or decisions before implementation freeze.

---

# 16. Phase 0 Self-Audit

| Audit Area | Result | Finding |
|---|---|---|
| Product identity consistency | Pass | Name, category, tagline, and core promise are consistent |
| Platform scope consistency | Pass with clarification | Five main applications plus operator console |
| Domain separation | Pass | Strong and consistent across product and database sources |
| MVP consistency | Partial | Target scope is clear; release-one application and vertical scope are not locked |
| Security consistency | Partial | Principles are strong; credential protocol and offline model need research |
| Architecture consistency | Partial | Shared services are clear; modular-monolith vs microservices is unresolved |
| Data-model readiness | Partial | Strong foundation; several generic and JSON-heavy fields need domain validation |
| UX readiness | Incomplete | Required states are defined, but full workflows and screen inventory are not complete |
| Commercial readiness | Incomplete | Business-model direction exists; pricing and wedge require validation |
| Legal readiness | Incomplete | Risks are identified; official-source and counsel validation are absent |
| Governance readiness | Pass for Phase 0 | Core registers initialized |
| Source completeness | Fail / Risk accepted | Referenced canonical files are missing from available retrieval |

---

# 17. Phase 0 Exit Criteria

Phase 0 is considered complete at baseline level because:

- The active governing instruction is identified.
- Available project sources were consolidated.
- Source hierarchy and integrity risks were documented.
- Product identity and boundaries were normalized.
- Canonical operating chain was established.
- Application surfaces were reconciled.
- Core domain rules were locked.
- Existing database work was correctly classified as foundation rather than final contract.
- Contradictions were documented and resolved where possible.
- Terminology dictionary was initialized.
- Decision, assumption, risk, research-gap, open-question, traceability, and change registers were initialized.
- The dependency map for Phases 1–20 was established.

Phase 0 must be reopened when:

- Missing canonical source files are added
- A prior approved decision is discovered that conflicts with this baseline
- A codebase or deployed system becomes a source of operational truth
- Research disproves a locked product assumption rather than merely refining implementation

---

# 18. Phase 1 Research Execution Contract

Phase 1 must produce evidence rather than generic market commentary.

Research workstreams:

1. Egypt market and buyer workflows
2. Global and regional competitor landscape
3. Launch-wedge comparison
4. Customer and field-operator research plan
5. Technical feasibility
6. QR credential and offline validation architecture
7. Identity, permission, and authority governance
8. Egyptian privacy, monitoring, access-log, identity, plate, photo, child, and blacklist issues
9. MENA expansion constraints
10. Pricing, packaging, costs, and unit economics
11. Implementation, onboarding, support, and adoption barriers
12. Success and failure patterns from comparable systems

Every research finding must contain:

- Claim
- Classification
- Source
- Source type
- Publication or effective date
- Access date
- Evidence summary
- Relevance to PassOS
- Confidence
- Limitations
- Product implication
- Decision or requirement affected
- Further validation needed

Phase 1 may recommend changes to locked decisions only through a documented change request.

---

# 19. Change Log

| Version | Date | Change | Classification | Author |
|---|---|---|---|---|
| 1.0 | 2026-07-13 | Created Phase 0 canonical project audit and initialized governance baseline | Locked baseline | PassOS Product Brain |

---

# 20. Version History

| Version | Status | Phase | Notes |
|---|---|---|---|
| 1.0 | Active Baseline | Phase 0 | First consolidated source-of-truth audit based on available project context and File Library sources |

---

# 21. Final Phase 0 Baseline Statement

**Locked Decision**

PassOS is not a QR scanner and is not an event application.

PassOS is a configurable, multi-tenant, white-label-ready access operating system that governs the complete chain from organization setup and identity through scoped authority, pass issuance, secure credential validation, access decision, confirmed movement, reporting, audit, and commercial entitlement.

The product will be built as one coherent platform with universal core primitives, reusable modules, configurable industry templates, five primary applications, a platform operator console, shared backend capabilities, and traceable production documentation.

No future phase may silently collapse account into identity, role into authority, pass into QR token, scan into decision, or decision into movement.

No future phase may treat broad industry support as permission to build every vertical at once.

No future phase may treat a prior prompt, unverified assumption, or preliminary SQL schema as a final approved production decision.
