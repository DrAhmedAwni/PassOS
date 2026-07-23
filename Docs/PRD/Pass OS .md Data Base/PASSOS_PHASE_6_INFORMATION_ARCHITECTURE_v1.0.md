# PassOS Project Brain — Phase 6 Information Architecture

**Document ID:** PASSOS-PB-06  
**Document Type:** Information Architecture, Navigation, Sitemap, Application Map, Module Hierarchy, Context Model, Feature Matrix, and Permissions Visibility  
**Version:** 1.0  
**Status:** Active Information Architecture Baseline  
**Owner:** Ahmed / PassOS Product Brain  
**Created:** 2026-07-13  
**Last Updated Phase:** Phase 6 — Information Architecture  
**Depends On:** PASSOS-PB-00 through PASSOS-PB-05  
**Market Context:** Egypt-first, MENA-ready, globally configurable  
**Primary Release Focus:** PassOS Community Access  
**Confidentiality:** Internal Product, Design, Engineering, QA, Operations, Commercial, and AI Source of Truth  

---

# 0. Classification and IA Rules

## 0.1 Classification

| Classification | Meaning |
|---|---|
| **Locked Decision** | Binding information-architecture rule |
| **Research-Based** | IA direction supported by product evidence or established practice |
| **Assumption** | Working IA decision requiring usability validation |
| **Proposal** | Recommended structure pending UX testing |
| **Future Enhancement** | Deferred IA capability |
| **Superseded** | Historical structure replaced by this document |

## 0.2 IA Governance Rule

A navigation or information-architecture change requires review of:

- Product scope
- Role and authority
- Entitlement
- Canonical entity meaning
- Application responsibility
- Mobile/web consistency
- Accessibility
- Localization
- Analytics
- Support documentation
- Backward-compatible deep links

---

# 1. Purpose

This document defines how PassOS information, modules, applications, navigation, and contexts are organized.

It translates the complete PRD into:

- Application map
- Global navigation model
- Sitemap
- Role-based entry points
- Module hierarchy
- Tenant, organization, site, and access-point context switching
- Search architecture
- Object-detail architecture
- Action placement rules
- Cross-application handoffs
- Settings hierarchy
- Permissions and entitlement visibility
- Responsive behavior
- Deep-link architecture
- Notification destinations
- Information density rules
- Empty, loading, error, and restricted states
- Release-based feature availability

This document is the structural foundation for Phase 7 UX, Phase 8 Design System, and Phase 9 Screen Inventory.

---

# 2. Scope

Phase 6 defines IA for:

- User Web
- User Mobile
- Admin Web
- Admin Mobile
- Scanner / Guard App
- PassOS Platform Console
- Cross-application navigation
- Global search
- Object pages
- Settings
- Notifications
- Context selection
- Help and support
- Feature and permission visibility
- Responsive and mobile hierarchy
- Release-based module exposure

Phase 6 does not finalize:

- Visual design
- component styling
- screen-level interaction detail
- content copy
- animation
- final route naming
- API endpoints
- database schema
- final mobile framework
- complete micro-interaction behavior

---

# 3. Status

**Locked Decision**

PassOS uses six coordinated information environments:

1. User Web
2. User Mobile
3. Admin Web
4. Admin Mobile
5. Scanner / Guard App
6. Platform Console

Each environment has a distinct job.

No application should become a compressed copy of another.

---

# 4. Assumptions

| ID | Assumption | Validation |
|---|---|---|
| IA-ASM-001 | Admin Web is the main configuration workspace | Admin usability testing |
| IA-ASM-002 | Scanner operators need a task-first interface with almost no hierarchical browsing | Field testing |
| IA-ASM-003 | User Web is primarily link-driven and contextual | Visitor testing |
| IA-ASM-004 | User Mobile is used by recurring identities | Resident/member testing |
| IA-ASM-005 | Admin Mobile is used for alerts, approvals, incidents, and urgent supervision | Supervisor testing |
| IA-ASM-006 | Platform Console users are expert operators and can manage denser information | Internal operator testing |
| IA-ASM-007 | Organizations may have several Sites and Access Points | Customer onboarding |
| IA-ASM-008 | Users may have access to multiple Organizations | Multi-organization pilot |
| IA-ASM-009 | Arabic and English navigation labels may differ in length | Localization testing |
| IA-ASM-010 | Deep links are required for notifications and support | Architecture validation |

---

# 5. Dependencies

- Phase 5 PRD
- Canonical Domain Model
- Permissions and authority model
- Entitlement model
- Configuration engine
- Design system
- Authentication architecture
- Mobile deep-link implementation
- Reporting and search architecture
- Notification routing
- Support and incident model

---

# 6. Related Documents

| Document | Relationship |
|---|---|
| PASSOS-PB-02 | Product strategy and application sequencing |
| PASSOS-PB-03 | Customer, tenant, organization, package, and lifecycle model |
| PASSOS-PB-04 | Canonical entities and bounded contexts |
| PASSOS-PB-05 | Product requirements |
| PASSOS-PB-07 | UX flows and state behavior |
| PASSOS-PB-08 | Visual and component system |
| PASSOS-PB-09 | Complete screen inventory |
| PASSOS-PB-10 | Configuration hierarchy |
| PASSOS-PB-13 | Deep links and API resources |
| PASSOS-PB-15 | Reporting architecture |

---

# 7. IA Principles

## IA-P-001 — Context Before Action

**Locked Decision**

Every administrative action occurs within a visible context:

```text
Tenant
→ Organization
→ Site
→ Zone
→ Access Point
```

The UI must always show the active context when it affects data or authority.

## IA-P-002 — Role-Based Simplicity

Users see the minimum relevant modules and actions for their role, authority, and entitlement.

## IA-P-003 — Hide and Enforce

Hidden navigation is not security. Server-side permission, authority, and entitlement checks remain mandatory.

## IA-P-004 — One Canonical Object, Many Views

Pass, Identity, Decision, Movement, Incident, and other canonical objects may appear in several application views, but they reference the same object.

## IA-P-005 — Task-Oriented Entry

Common tasks appear before the full module hierarchy.

## IA-P-006 — Progressive Disclosure

Advanced details appear only when needed.

## IA-P-007 — Stable Navigation

Core navigation positions should remain stable across tenants even when modules are disabled.

## IA-P-008 — No Empty Dead Ends

Unavailable features explain:

- Why unavailable
- whether it is due to permission, entitlement, configuration, lifecycle, or release
- what action is possible

## IA-P-009 — Mobile Is Not Mini-Web

Mobile applications prioritize frequent and urgent workflows.

## IA-P-010 — Object History Is Persistent

Material objects have activity/history views.

## IA-P-011 — Search Respects Scope

Search never leaks cross-tenant or unauthorized data.

## IA-P-012 — Status Is Visible

Lifecycle and operational status must be visible on list and detail views.

## IA-P-013 — Arabic Is Structural

RTL affects layout, navigation order, breadcrumbs, icons, tables, and forms.

## IA-P-014 — Deep Links Are Durable

Notification and support links use stable canonical object routes.

## IA-P-015 — Cross-App Handoffs Are Explicit

When a task requires another application, PassOS explains the handoff.

---

# 8. Global Application Map

```mermaid
flowchart TD
    UWEB[User Web]
    UMOB[User Mobile]
    AWEB[Admin Web]
    AMOB[Admin Mobile]
    SCAN[Scanner / Guard App]
    PCON[Platform Console]

    CORE[Shared Platform Services]
    DATA[Canonical Data and Domain Model]

    UWEB --> CORE
    UMOB --> CORE
    AWEB --> CORE
    AMOB --> CORE
    SCAN --> CORE
    PCON --> CORE
    CORE --> DATA

    UWEB -. Pass and Host Handoff .-> UMOB
    AWEB -. Approval and Incident Handoff .-> AMOB
    AWEB -. Device Setup .-> SCAN
    SCAN -. Escalation .-> AMOB
    PCON -. Tenant Support .-> AWEB
```

---

# 9. Application Responsibility Matrix

| Capability | User Web | User Mobile | Admin Web | Admin Mobile | Scanner App | Platform Console |
|---|---:|---:|---:|---:|---:|---:|
| Accountless pass | Primary | Optional open | View/support | View | Scan | Support |
| Host invitation | Primary R1 | Primary recurring | Admin create | Limited | No | Support |
| Pass wallet | Limited | Primary | Admin view | Limited | Scan | Support |
| Tenant configuration | No | No | Primary | No | No | Platform controls |
| Organization setup | No | No | Primary | Limited view | No | Provision/support |
| Identity management | Own only | Own only | Primary | Limited | Minimum view | Support |
| Roles/authority | No | No | Primary | Approvals only | No | Platform roles |
| Policy configuration | No | No | Primary | Emergency review | Execute only | Baseline |
| Scan and decision | Present credential | Present credential | Review | Monitor | Primary | Support |
| Movement confirmation | No | No | Correction/review | Review | Primary | Support |
| Incident | Report/support | Report/support | Full management | Urgent management | Capture | Platform incident |
| Reports | Personal | Personal | Primary | Snapshot | Shift summary | Platform/commercial |
| Subscription | No | No | View | View limited | No | Primary |
| Billing | User payment only | User payment only | Customer view | No | No | Primary |
| White label | Experience | Experience | Tenant config | Experience | Experience | Eligibility/control |
| Support session | No | No | Visible | Visible | Visible where relevant | Primary |

---

# 10. Shared Context Model

## 10.1 Context Stack

**Locked Decision**

Administrative context is represented as:

```text
Customer Account [Platform Console]
→ Tenant Account
→ Organization
→ Site
→ Zone
→ Access Point
```

Not every page uses every level.

## 10.2 Context Bar

Admin Web and Platform Console MUST display a persistent context bar containing applicable:

- Environment
- Tenant
- Organization
- Site
- Access Point
- Timezone
- Support-session indicator
- Sandbox/demo indicator

## 10.3 Context Switching Rules

1. User sees only authorized contexts.
2. Switching context clears incompatible filters.
3. Unsaved work blocks or warns before switching.
4. Context persists across compatible pages.
5. Deep links specify context.
6. Search results indicate context.
7. Cross-context actions require explicit confirmation.
8. Platform support sessions never silently change tenant.
9. Environment switching is visually prominent.
10. Scanner access-point context is locked by assignment or supervisor authority.

## 10.4 Context Defaults

- User Web: Pass/invitation context
- User Mobile: Current organization or selected pass
- Admin Web: Last valid organization/site
- Admin Mobile: Alert or selected organization
- Scanner: Assigned access point and direction
- Platform Console: Customer/Tenant context

---

# 11. Global Object Architecture

## 11.1 Object Page Pattern

Administrative canonical objects use:

```text
Header
├── Name / Reference
├── Status
├── Context
├── Key Actions
└── Risk / Warning

Tabs
├── Overview
├── Related Objects
├── Activity / Timeline
├── Audit
└── Settings / Advanced [when authorized]
```

## 11.2 Object Header Requirements

Must display applicable:

- Display name
- object type
- human reference
- lifecycle status
- tenant/organization/site
- effective dates
- risk or restriction
- source
- last updated
- primary actions

## 11.3 Canonical Object Families

### Governance

- Customer Account
- Tenant Account
- Organization
- Portfolio
- Subscription
- Entitlement

### People and Subjects

- Account
- Identity
- Household/Unit
- Company
- Relationship
- Membership

### Access Configuration

- Site
- Zone
- Access Point
- Role
- Authority
- Policy
- Pass Template
- Device

### Operational

- Invitation/Request
- Pass
- Credential
- Scan Attempt
- Decision
- Movement
- Restriction
- Incident
- Reconciliation Case
- Operator Shift

### Platform

- Package
- Feature
- Integration
- Usage Meter
- Invoice
- Support Session
- Release Capability

---

# 12. Admin Web — Global Navigation

## 12.1 Primary Navigation

**Locked Decision**

Admin Web primary navigation:

1. Home
2. Access Operations
3. People & Relationships
4. Passes & Requests
5. Sites & Devices
6. Security & Governance
7. Reports
8. Configuration
9. Organization
10. Help & Support

Navigation may collapse based on role and package.

## 12.2 R1 Navigation

R1 Admin Web:

1. Home
2. Visitors
3. Access Operations
4. People & Units
5. Sites & Gates
6. Security
7. Reports
8. Configuration
9. Organization
10. Help

## 12.3 Navigation Behavior

- Desktop: persistent side navigation
- Tablet: collapsible side navigation
- Mobile browser: drawer, but full Admin Web is not optimized as Admin Mobile replacement
- Active module highlighted
- Context bar above content
- Search and notifications global
- Help available globally
- Unsaved state warning supported

---

# 13. Admin Web Sitemap

# 13.1 Home

```text
Home
├── Operational Overview
├── Today
├── Alerts
├── Approval Queue
├── Open Incidents
├── Device Health
├── Open Entries
├── Offline Sync
├── Subscription / Capacity Notices
└── Quick Actions
```

Quick Actions by authority:

- Invite visitor
- Add identity
- Import residents
- Create restriction
- Add device
- Review incident
- View access log
- Create pass
- Open support

# 13.2 Access Operations

```text
Access Operations
├── Live Activity
├── Scan Attempts
├── Decisions
├── Movements
├── Open Entries
├── Occupancy
├── Reconciliation
├── Operator Shifts
├── Overrides
└── Operational Alerts
```

## Live Activity

- Streaming recent decisions
- Site/access-point filter
- Outcome filter
- offline indicator
- device status
- open review queue

## Scan Attempts

- Decode status
- device
- operator
- access point
- correlated decision

## Decisions

- Outcome
- reason
- subject
- pass
- policy version
- confirmation status

## Movements

- Entry/exit
- subject
- gate
- effective/recorded time
- correction status

## Open Entries

- Identity/visitor
- host
- entry time
- site
- overdue state
- reconciliation action

## Reconciliation

- Open cases
- conflict type
- proposed correction
- owner
- approval

# 13.3 Visitors / Requests / Passes

```text
Visitors
├── Invitations
├── Visitors
├── Approval Queue
├── Passes
├── Recurring Visitors [R2]
├── Groups
├── Import
└── Visitor Settings
```

```text
Passes & Requests
├── All Requests
├── Visitor Invitations
├── Bookings [R3]
├── Assignments [R4]
├── Passes
├── Credentials
├── Pass Templates
└── Approval Policies
```

R1 may expose “Visitors” as the top-level business label while canonical routes remain under Requests and Passes.

# 13.4 People & Relationships

```text
People & Relationships
├── Identities
│   ├── People
│   ├── Households / Units
│   ├── Companies
│   ├── Vehicles [R5]
│   └── Groups
├── Relationships
├── Accounts
├── Organization Memberships
├── Verification
├── Duplicate Review
├── Imports
└── Data Quality
```

# 13.5 Sites & Devices

```text
Sites & Devices
├── Sites
├── Zones
├── Access Points
├── Scanner Devices
├── Device Assignments
├── Operator Shifts
├── Offline Bundles
├── Device Health
├── Hardware Integrations [R5]
└── Emergency Profiles
```

# 13.6 Security & Governance

```text
Security & Governance
├── Roles
├── Permissions
├── Authority Grants
├── Access Policies
├── Restrictions
├── Incidents
├── Overrides
├── Audit
├── Privacy
│   ├── Notices
│   ├── Processing Purposes
│   ├── Data Requests
│   ├── Retention
│   └── Legal Holds
├── Security Alerts
└── Access Reviews
```

# 13.7 Reports

```text
Reports
├── Executive Overview
├── Operational
├── Visitors
├── Movements
├── Occupancy
├── Denials and Reasons
├── Overrides
├── Devices and Shifts
├── Incidents
├── Audit
├── Adoption
├── Usage and Capacity
├── Scheduled Reports
└── Exports
```

# 13.8 Configuration

```text
Configuration
├── Overview
├── Modules
├── Industry Template
├── Terminology
├── Branding
├── Languages and Locale
├── Access Rules
├── Pass Templates
├── Notification Templates
├── Approval Workflows
├── Offline Policies
├── Reason Codes
├── Feature Flags
├── Integrations
├── Configuration Versions
├── Simulation
└── Publish / Rollback
```

# 13.9 Organization

```text
Organization
├── Organization Profile
├── Portfolio
├── Sites
├── Owners and Contacts
├── Administrators
├── Subscription
├── Entitlements
├── Usage and Limits
├── Billing
├── Support Plan
├── Implementation
├── Environments
├── API Credentials
└── Offboarding / Export
```

# 13.10 Help & Support

```text
Help & Support
├── Help Center
├── Guided Setup
├── Training
├── Contact Support
├── Support Cases
├── System Status
├── Release Notes
├── Keyboard Shortcuts
├── Security Contact
└── Privacy Contact
```

---

# 14. Admin Web Home Architecture

## 14.1 Home Variants

Home content is role-specific.

### Organization Owner

- Outcomes
- risks
- adoption
- incidents
- subscription
- expansion

### Security Admin

- Live gates
- denials
- restrictions
- incidents
- overrides
- device health

### Site Manager

- Today
- operator shifts
- open entries
- gate status
- queue
- incidents

### Privacy Admin

- Data requests
- retention jobs
- sensitive exports
- notices
- legal holds

### Billing Admin

- Subscription
- usage
- invoices
- payment
- renewal
- capacity

### Implementation Admin

- Setup checklist
- import quality
- configuration readiness
- training
- UAT
- blockers

## 14.2 Home Card Rules

Cards must:

- Show current context
- state time range
- link to source records
- identify stale/degraded data
- avoid raw scan counts as entry success
- respect permission
- indicate actionable status

---

# 15. User Web Information Architecture

## 15.1 Entry Modes

1. Secure pass link
2. Invitation completion link
3. Host authenticated portal
4. Account login
5. Payment/booking link
6. Support/recovery link

## 15.2 Accountless Pass Sitemap

```text
Pass
├── Status
├── QR Credential
├── Visitor / Subject Summary
├── Date and Time
├── Site and Gate
├── Directions / Instructions
├── Host
├── Group / Vehicle
├── Required Documents or Payment
├── Privacy Notice
├── Support / Recovery
├── Print / Save
└── Language
```

## 15.3 Accountless Invitation Completion

```text
Invitation
├── Welcome
├── Required Information
├── Optional Information
├── Notice / Acknowledgment
├── Review
├── Confirmation
└── Pass
```

## 15.4 Host Portal Sitemap

```text
Host Portal
├── Home
│   ├── Upcoming Visitors
│   ├── Today
│   └── Quick Invite
├── New Invitation
├── Invitations
│   ├── Upcoming
│   ├── Pending
│   ├── Completed
│   ├── Cancelled
│   └── Expired
├── Visitors
├── Passes
├── Family / Delegates [R2]
├── Facilities / Bookings [R3]
├── Notifications
├── Profile
├── Privacy
└── Help
```

## 15.5 User Web Rules

- Pass page opens without full navigation distractions.
- Critical status and QR remain above secondary details.
- Expired/revoked pass replaces QR with status and recovery.
- Host portal uses responsive top or bottom navigation.
- Organization branding is visible but security messages are standardized.
- User cannot switch into unauthorized organization contexts.

---

# 16. User Mobile Information Architecture

## 16.1 Primary Navigation

**Proposal**

Bottom navigation:

1. Home
2. Passes
3. Invite
4. Activity
5. Profile

Module-specific tabs may replace Invite for non-host users.

## 16.2 Home

```text
Home
├── Current Pass / Quick QR
├── Organization Switcher
├── Upcoming Access
├── Active Invitations
├── Notifications
├── Quick Actions
├── Facility Booking [R3]
└── Alerts
```

## 16.3 Passes

```text
Passes
├── Active
├── Upcoming
├── Used
├── Expired
├── Revoked
├── Shared / Visitor
└── Pass Detail
```

## 16.4 Invite

```text
Invite
├── New Visitor
├── Recent Visitors
├── Invitation Templates
├── Groups
├── Vehicle
├── Pending Approvals
└── Invitation History
```

## 16.5 Activity

```text
Activity
├── My Entries and Exits
├── Visitor Status
├── Bookings
├── Payments
├── Incidents / Support
└── Audit of My Actions
```

## 16.6 Profile

```text
Profile
├── Personal Information
├── Linked Identities
├── Relationships
├── Organizations
├── Devices and Sessions
├── Notification Preferences
├── Privacy
├── Security
├── Language
├── Help
└── Sign Out
```

## 16.7 Mobile Pass Presentation

The quick credential screen must prioritize:

- QR
- rotation countdown where applicable
- validity
- organization/site
- offline status
- brightness control
- accessibility
- recovery

---

# 17. Admin Mobile Information Architecture

## 17.1 Primary Navigation

**Proposal**

Bottom navigation:

1. Overview
2. Approvals
3. Operations
4. Incidents
5. More

## 17.2 Overview

- Critical alerts
- Gate health
- open reviews
- open entries
- device problems
- occupancy snapshot
- subscription/operational warning where relevant

## 17.3 Approvals

- Access requests
- authority grants
- restrictions
- overrides
- configuration approvals
- sensitive exports

## 17.4 Operations

- Live decisions
- sites/access points
- scanner status
- operator shifts
- open entries
- reconciliation summary

## 17.5 Incidents

- New
- critical
- assigned
- contained
- resolved
- emergency actions

## 17.6 More

- Organization switch
- reports snapshot
- notifications
- support
- profile/security
- app status

## 17.7 Admin Mobile Boundaries

Admin Mobile MUST NOT be the primary interface for:

- Complex role design
- full policy authoring
- large data imports
- full report building
- price-book management
- bulk configuration
- tenant provisioning

Deep links may open Admin Web for unsupported tasks.

---

# 18. Scanner / Guard App Information Architecture

## 18.1 Scanner App Principle

**Locked Decision**

Scanner is a state machine, not a general navigation application.

## 18.2 Primary Flow

```text
App Start
→ Device Status
→ Operator Login
→ Shift Start
→ Access Point / Direction
→ Ready to Scan
→ Capture
→ Evaluating
→ Decision
→ Confirmation
→ Movement Recorded
→ Ready to Scan
```

## 18.3 Scanner Main States

1. Device Not Enrolled
2. Device Pending Approval
3. Login
4. Shift Setup
5. Ready
6. Camera Scanning
7. Code Detected
8. Evaluating
9. Allow
10. Deny
11. Review
12. Warning
13. Error
14. Confirmation Pending
15. Movement Recorded
16. Duplicate
17. Offline
18. Syncing
19. Incident
20. Shift Handoff
21. Shift End
22. Device Revoked
23. Critical Update Required

## 18.4 Scanner Navigation

Persistent top status:

- Access Point
- Direction
- Network
- Offline bundle
- battery
- operator
- time

Primary controls:

- Scan
- Manual Entry [if allowed]
- Lookup [if allowed]
- Incident
- Supervisor
- More

More:

- Shift summary
- device status
- sync queue
- change direction [authorized]
- handoff
- help
- logout/end shift

## 18.5 Decision Screen Architecture

```text
Outcome Banner
├── ALLOW / DENY / REVIEW / WARNING / ERROR
├── Icon / Shape / Audio / Haptic
└── Reason Summary

Subject Block
├── Minimum Name / Photo if policy requires
├── Pass Type
├── Host / Unit if operationally required
└── Group / Vehicle

Action Block
├── Confirm Entry / Exit
├── Escalate
├── Request Override
├── Retry
└── Cancel / Back

System Block
├── Online / Offline
├── Decision Time
└── Reference
```

## 18.6 Scanner Privacy

- No full identity document data
- No full contact details by default
- Sensitive restriction details hidden
- Screen auto-clears
- Screenshot prevention where supported
- Incident evidence access restricted

---

# 19. Platform Console Information Architecture

## 19.1 Primary Navigation

1. Platform Home
2. Customers
3. Tenants
4. Product & Packages
5. Subscriptions & Billing
6. Usage
7. Support
8. Security
9. Releases
10. Partners
11. White Label
12. Platform Configuration
13. Audit & Compliance

## 19.2 Platform Home

- Platform health
- active tenants
- live organizations
- critical incidents
- usage
- billing alerts
- release status
- support load
- security alerts
- degraded integrations

## 19.3 Customers

```text
Customers
├── Accounts
├── Opportunities / Commercial References
├── Contracts
├── Billing Accounts
├── Contacts
├── Health
├── Renewals
└── Offboarding
```

## 19.4 Tenants

```text
Tenants
├── All Tenants
├── Provisioning
├── Sandbox
├── Production
├── Limited
├── Suspended
├── Archived
├── Entitlements
├── Environments
├── Support Sessions
└── Data Export
```

## 19.5 Product & Packages

```text
Product & Packages
├── Products
├── Modules
├── Features
├── Packages
├── Add-Ons
├── Price Books
├── Availability
├── Dependencies
└── Deprecations
```

## 19.6 Subscriptions & Billing

```text
Subscriptions & Billing
├── Subscriptions
├── Subscription Lines
├── Entitlements
├── Quotas
├── Invoices
├── Payments
├── Credits
├── Overdue
├── Renewals
└── Commercial Suspension
```

## 19.7 Usage

- Usage events
- aggregates
- meter definitions
- exclusions
- corrections
- overage
- billing export

## 19.8 Support

- Support cases
- tenant sessions
- incidents
- escalations
- knowledge base
- SLA
- customer communications

## 19.9 Security

- Platform operators
- privileged sessions
- tenant isolation alerts
- revoked devices
- credential incidents
- suspicious overrides
- security incidents
- secrets/key status
- vulnerability status

## 19.10 Releases

- Release capabilities
- feature flags
- rollout groups
- app minimum versions
- migrations
- release notes
- rollback
- environment status

## 19.11 Partners

- Partner accounts
- agreements
- certifications
- assigned tenants
- referrals
- commissions
- quality
- suspension

## 19.12 White Label

- Eligibility
- brand profiles
- domains
- email identity
- app variants
- release status
- accessibility review
- support branding

## 19.13 Platform Configuration

- Regions
- locales
- currencies
- global reason codes
- configuration schemas
- security baselines
- notification providers
- payment providers
- integration catalog

## 19.14 Audit & Compliance

- Platform audit
- data requests
- retention jobs
- legal holds
- subprocessors
- regulatory evidence
- compliance tasks

---

# 20. Role-Based Navigation Matrix

Legend:

- **P** Primary
- **V** View
- **A** Action
- **—** Hidden

| Module | Tenant Owner | Org Admin | Security Admin | Site Manager | Supervisor | Guard | Privacy Admin | Billing Admin | Auditor |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Home | P | P | P | P | P | — | P | P | P |
| Visitors | A | A | V/A | A | V | — | V limited | — | V |
| Access Operations | V | V | P | P | P | App only | V limited | — | V |
| People | A | P | V | V | V limited | — | V sensitive | — | V |
| Roles/Authority | A | A | A | — | — | — | V | — | V |
| Sites/Gates | A | A | A | P | V | — | — | — | V |
| Devices | A | A | P | A | V | Own | — | — | V |
| Restrictions | A | A | P | V | A | — | V | — | V |
| Incidents | V | A | P | P | P | Create | V | — | V |
| Reports | P | P | P | P | P | Shift | P privacy | P commercial | P |
| Configuration | A | P | A | V | — | — | A privacy | V plan | V |
| Subscription | P | V | V | — | — | — | V | P | V |
| Billing | V | — | — | — | — | — | — | P | V |
| Audit | V | V | P | V | V | Own limited | P | V commercial | P |
| Privacy | V | V | V | — | — | — | P | — | V |
| Support | A | A | A | A | A | Help | A | A | V |

Actual visibility also requires entitlement and authority.

---

# 21. Feature Visibility Logic

## 21.1 Navigation Visibility Formula

```text
Visible Navigation Item =
Application Supports Feature
AND Feature Released
AND Tenant Entitled
AND Module Enabled
AND User Has Read or Action Permission
AND Authority Scope Includes Context
AND Lifecycle State Allows View
```

## 21.2 Hidden Versus Disabled

### Hide

Use when:

- User has no knowledge permission
- Feature is sensitive
- Cross-tenant information
- Platform-only capability

### Show Disabled

Use when:

- User may understand feature but cannot act
- Entitlement upgrade is relevant
- Lifecycle state blocks action
- Configuration prerequisite missing
- Approval required
- Data readiness incomplete

Disabled state must explain reason.

## 21.3 Upgrade Prompts

Upgrade prompts may appear only to:

- Tenant Owner
- Billing Admin
- authorized Organization Owner

Never to:

- Guard
- Visitor
- ordinary resident
- restricted auditor

---

# 22. Module Hierarchy

```text
PassOS
├── Platform Core
│   ├── Tenancy
│   ├── Accounts
│   ├── Identity
│   ├── Relationships
│   ├── Authorization
│   ├── Configuration
│   ├── Audit
│   └── Notifications
├── Access Core
│   ├── Locations
│   ├── Access Points
│   ├── Passes
│   ├── Credentials
│   ├── Devices
│   ├── Decisioning
│   ├── Movements
│   ├── Occupancy
│   ├── Restrictions
│   └── Incidents
├── Commercial Core
│   ├── Product Catalog
│   ├── Packages
│   ├── Subscriptions
│   ├── Entitlements
│   ├── Usage
│   └── Billing
├── Vertical Modules
│   ├── Community Visitors
│   ├── Facilities and Booking
│   ├── Beach and Resort
│   ├── Workforce
│   ├── Vendor and Contractor
│   ├── Vehicle and Parking
│   ├── Events
│   └── Membership
└── Enterprise Extensions
    ├── SSO
    ├── APIs
    ├── Advanced Reporting
    ├── Dedicated Environment
    ├── White Label
    └── Hardware Integration
```

---

# 23. Global Search Architecture

## 23.1 Search Availability

- Admin Web: global search
- Admin Mobile: scoped search
- Platform Console: global platform search
- Scanner: restricted operational lookup
- User Web/Mobile: own passes, invitations, and activity

## 23.2 Searchable Objects

Admin Web:

- Identity
- account
- unit/household
- relationship
- invitation
- pass
- credential reference
- decision reference
- movement
- incident
- restriction
- device
- operator
- site
- access point
- report
- configuration version

Platform Console:

- Customer
- tenant
- organization
- subscription
- invoice
- partner
- support case
- platform incident
- release

## 23.3 Search Result Structure

Each result shows:

- Object type
- primary label
- status
- context
- key secondary attribute
- last activity
- permitted quick action

## 23.4 Search Privacy Rules

- Exact sensitive identifiers may require elevated permission.
- Partial matching may be restricted.
- Movement search is audited where configured.
- Cross-tenant search is Platform Console only.
- Search suggestions do not expose unauthorized existence.
- Scanner lookup is limited to current access context and permitted fields.

## 23.5 Search Modes

- Global keyword
- object-specific
- advanced filter
- saved view
- recent
- barcode/QR lookup
- human reference lookup

---

# 24. List and Table Architecture

## 24.1 Standard List Controls

- Context
- Search
- Filter
- Sort
- Date range
- Saved view
- Column selection
- Export
- Bulk action
- Create action
- Status count
- Refresh/live mode

## 24.2 Bulk Action Rules

Bulk actions require:

- Preview
- affected count
- permission
- authority
- validation
- partial-failure handling
- confirmation
- audit
- downloadable result

## 24.3 Table Density

- Comfortable default
- Compact optional for expert admins
- Mobile converts to cards or prioritized columns
- Critical status remains visible
- Frozen identifier/status columns for large tables

## 24.4 Saved Views

Saved views may be:

- Personal
- role-shared
- organization-shared
- platform-defined

Saved views never expand permission.

---

# 25. Filter Architecture

## 25.1 Common Filters

- Status
- Organization
- Site
- Access Point
- Date/time
- Source
- Owner
- Identity type
- Pass type
- Decision outcome
- Reason
- Device
- Operator
- Offline/online
- Reconciliation
- Risk
- Module

## 25.2 Filter Persistence

- Persist within session
- optional saved view
- context-aware
- reset on incompatible context change
- shareable through safe URL where allowed

## 25.3 Time Filters

Must state:

- Business timezone
- relative/absolute
- occurred versus recorded time
- offline delayed events
- inclusive/exclusive boundaries

---

# 26. Notification Center Architecture

## 26.1 Notification Categories

- Action Required
- Security
- Operational
- Access
- Approval
- Incident
- Device
- Subscription
- Billing
- System
- Product Update

## 26.2 Notification States

- Unread
- read
- acknowledged
- resolved
- expired
- dismissed

## 26.3 Notification Destination

Every actionable notification deep-links to:

- Correct application
- correct tenant/organization context
- correct object
- correct action or review state

## 26.4 Critical Notifications

Critical notifications cannot be silently dismissed without acknowledgment where policy requires.

---

# 27. Settings Architecture

## 27.1 Personal Settings

- Profile
- language
- timezone display
- accessibility
- notifications
- security
- sessions
- linked identities
- privacy

## 27.2 Organization Settings

- Profile
- branding
- terminology
- locale
- sites
- admins
- modules
- notifications
- privacy
- integrations
- subscription

## 27.3 Site Settings

- Operating hours
- zones
- access points
- policies
- devices
- offline
- emergency
- occupancy

## 27.4 Platform Settings

- Global security
- regions
- schemas
- reason codes
- providers
- releases
- packages
- support
- compliance

## 27.5 Settings Rules

- Personal settings never change organization policy.
- Organization settings require organization authority.
- Sensitive settings use review/publish.
- Settings show inheritance.
- Settings show effective version and date.

---

# 28. Deep-Link Architecture

## 28.1 Canonical Link Pattern

Conceptual:

```text
/app/{application}/{tenant}/{organization}/{object-type}/{object-id}/{subview}
```

Actual technical route may differ.

## 28.2 Required Deep-Link Objects

- Pass
- Invitation
- Approval Case
- Incident
- Restriction
- Decision
- Movement
- Device
- Support Case
- Subscription
- Invoice
- Configuration Version

## 28.3 Link Rules

- Stable object ID
- context validation
- authentication or accountless token
- expiry where sensitive
- fallback when app unavailable
- language support
- app-to-web fallback
- no PII in URL
- tenant isolation
- audit for sensitive links

---

# 29. Cross-Application Handoffs

## 29.1 User Web to User Mobile

When recurring user opens a pass:

- Offer app only when useful
- preserve current task
- use verified deep link
- do not block web pass

## 29.2 Admin Web to Admin Mobile

- Push approval or incident
- mobile action
- return to Admin Web for advanced configuration

## 29.3 Admin Web to Scanner

- Device enrollment code
- assigned access point
- setup checklist
- device approval

## 29.4 Scanner to Admin Mobile

- Review request
- override approval
- incident escalation
- device issue

## 29.5 Platform Console to Admin Web

- Support session
- open tenant context
- visible support banner
- restricted scope

## 29.6 App-to-Web Fallback

If target app unavailable:

- Open secure web equivalent
- explain unavailable native capability
- preserve context
- avoid exposing secrets

---

# 30. Breadcrumb Architecture

## 30.1 Admin Breadcrumb

Example:

```text
Organization
> Sites
> North Gate
> Access Decisions
> Decision #AD-10424
```

## 30.2 Rules

- Breadcrumbs reflect information hierarchy, not browser history.
- Context switcher is separate.
- Mobile may collapse middle levels.
- Canonical object names are localized.
- Breadcrumb links respect authority.

---

# 31. Empty-State Architecture

## 31.1 Empty-State Categories

- First use
- no results
- permission restricted
- module disabled
- not entitled
- lifecycle blocked
- configuration incomplete
- provider unavailable
- data delayed
- archived

## 31.2 Empty-State Content

Must include:

- What this area is
- why it is empty
- action available
- required permission/owner
- help link
- status if temporary

## 31.3 Scanner Empty States

Scanner never uses generic empty state.

Examples:

- No assigned access point
- No active shift
- No offline bundle
- No camera permission
- Device awaiting approval

Each provides a direct operational action.

---

# 32. Loading and Refresh Architecture

## 32.1 Loading

- Skeleton for predictable content
- progress for long jobs
- live status for imports and exports
- no false completed state
- decision screen shows “Evaluating” with timeout/fallback

## 32.2 Refresh

- Admin pages show last updated
- live views indicate streaming state
- manual refresh available
- offline data clearly marked
- stale report data indicates refresh schedule

---

# 33. Error Architecture

## 33.1 Error Types

- User input
- permission
- authority
- entitlement
- lifecycle
- validation
- provider
- network
- offline
- server
- conflict
- security
- unavailable release

## 33.2 Error Message Structure

- What happened
- whether action succeeded
- what user can do
- whether retry is safe
- reference/correlation ID
- support escalation

## 33.3 Restricted Information

Technical stack traces, token values, secrets, and sensitive restriction reasons must not be exposed.

---

# 34. Responsive Architecture

## 34.1 Admin Web

- Desktop-first
- supports tablet
- mobile browser provides urgent access but not full Admin Mobile parity
- tables adapt to cards or horizontal scroll
- side navigation collapses

## 34.2 User Web

- Mobile-first
- desktop responsive
- pass QR maintains scannable size
- brightness and full-screen option
- print layout

## 34.3 Platform Console

- Desktop-first
- tablet support
- mobile limited to alert review and emergency administration if enabled

## 34.4 Scanner

- Portrait primary
- landscape optional for fixed devices
- one-handed operation
- large touch targets
- high contrast
- outdoor mode

---

# 35. Internationalization Architecture

## 35.1 Language Placement

- Accountless pass: prominent language switch
- Authenticated apps: profile plus initial selection
- Scanner: shift-level language preference
- Admin: user preference
- Platform Console: operator preference

## 35.2 RTL Rules

- Navigation mirrors
- back/forward icons localize semantically
- breadcrumbs mirror
- tables preserve number/date readability
- QR remains direction-neutral
- status icons remain consistent
- mixed Arabic/Latin content tested

## 35.3 Terminology Profiles

Customer terms appear in:

- Navigation labels
- forms
- reports
- notifications
- pass display

Canonical terms remain available in help, API, audit, and technical references.

---

# 36. Accessibility Architecture

## 36.1 Navigation

- Keyboard access
- visible focus
- logical order
- skip links
- landmark regions
- screen-reader labels

## 36.2 Scanner

- Color-independent decisions
- sound and haptic options
- large text
- high contrast
- left/right hand usability
- reduced motion
- accessible error states

## 36.3 Pass

- Screen-reader-readable status
- QR alternative/manual code where allowed
- scalable text
- print option
- clear support path

## 36.4 Tables and Charts

- Text alternative
- keyboard navigation
- export
- non-color legends
- meaningful headings

---

# 37. IA by Release

## R0

- Platform Console foundation
- Admin Web foundation
- User Web pass
- Scanner state machine

## R1

- Visitors
- identities/units/relationships
- sites/gates/devices
- access operations
- security
- reports
- configuration
- organization
- accountless pass
- host portal
- scanner operations

## R2

- User Mobile
- Admin Mobile
- recurring visitors
- family/delegates
- privacy operations
- subscription operations
- advanced reporting
- customer success

## R3

- Facilities
- bookings
- beach/resort
- payments
- capacity
- seasonal access

## R4

- Workforce
- contractor/vendor
- documents
- SSO
- advanced authority
- enterprise API

## R5

- Vehicles
- parking
- hardware
- regional and partner scale

---

# 38. Feature Matrix

| Feature | R0 | R1 | R2 | R3 | R4 | R5 |
|---|---:|---:|---:|---:|---:|---:|
| Tenant provisioning | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Organization setup | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Accountless pass | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Host invitation | Prototype | ✓ | ✓ | ✓ | ✓ | ✓ |
| Admin Web | Foundation | ✓ | ✓ | ✓ | ✓ | ✓ |
| Scanner App | Alpha | ✓ | ✓ | ✓ | ✓ | ✓ |
| User Mobile | — | Foundation | ✓ | ✓ | ✓ | ✓ |
| Admin Mobile | — | Limited | ✓ | ✓ | ✓ | ✓ |
| Visitor module | Prototype | ✓ | ✓ | ✓ | ✓ | ✓ |
| Recurring visitor | — | Limited | ✓ | ✓ | ✓ | ✓ |
| Facilities | — | — | — | ✓ | ✓ | ✓ |
| Beach/resort | — | — | — | ✓ | ✓ | ✓ |
| Workforce | — | — | — | — | ✓ | ✓ |
| Contractor/vendor | — | — | — | — | ✓ | ✓ |
| Vehicle/parking | — | — | — | — | — | ✓ |
| Hardware integration | — | — | Limited | Limited | ✓ | ✓ |
| White label | Basic | Basic | Advanced | Advanced | Enterprise | Enterprise |
| Offline | Prototype | Controlled | Advanced | Advanced | Advanced | Advanced |
| Subscription | Foundation | View | Full | Full | Full | Full |
| Billing | Foundation | Reference | Full | Full | Full | Full |
| Privacy operations | Foundation | Limited | Full | Full | Full | Full |

---

# 39. Permissions Map Architecture

## 39.1 Permission Layers

```text
Application Access
→ Module Read
→ Object Read
→ Object Create
→ Object Update
→ Object Delete/Archive
→ Sensitive Action
→ Export
→ Approval
→ Administration
```

## 39.2 Authority Dimensions

- Tenant
- organization
- portfolio
- site
- zone
- access point
- object ownership
- time
- data sensitivity
- action
- module

## 39.3 UI Evaluation

Every navigation item and action evaluates:

- Application entitlement
- feature release
- module entitlement
- user permission
- authority scope
- lifecycle
- object state
- data sensitivity
- separation-of-duties rules

---

# 40. Quick Actions Architecture

## 40.1 Admin Web Global Quick Create

Potential actions:

- Invite visitor
- Add identity
- Add relationship
- Issue pass
- Add site
- Add device
- Create restriction
- Report incident
- Start import

Only authorized actions appear.

## 40.2 User Quick Actions

- Show my pass
- invite visitor
- resend pass
- cancel invitation
- open directions
- contact support

## 40.3 Scanner Quick Actions

- Scan
- manual code
- lookup
- incident
- supervisor
- switch direction

---

# 41. Activity and Timeline Architecture

## 41.1 Timeline Events

Object timelines may show:

- Created
- approved
- activated
- updated
- published
- pass issued
- credential generated
- scan
- decision
- movement
- notification
- incident
- correction
- archived

## 41.2 Timeline Rules

- Chronological
- localized time
- offline delayed receipt marked
- actor and source
- reason
- sensitive detail masked
- filters by event category
- link to audit where authorized

---

# 42. Data Quality Information Architecture

## 42.1 Data Quality Center

Admin Web SHOULD include:

```text
Data Quality
├── Missing Required Data
├── Expiring Relationships
├── Duplicate Identities
├── Unverified Records
├── Orphaned Accounts
├── Invalid Contacts
├── Failed Imports
├── Stale Authority
├── Expiring Documents
└── Suggested Actions
```

## 42.2 Quality Status

- Good
- Attention
- At Risk
- Blocking
- Unknown

Data quality does not automatically determine moral or access trust.

---

# 43. Setup and Onboarding Information Architecture

## 43.1 Guided Setup

```text
Setup
├── Organization Profile
├── Owners and Administrators
├── Site
├── Access Points
├── Resident/Identity Data
├── Relationships
├── Roles and Authority
├── Visitor Policy
├── Pass Template
├── Scanner Devices
├── Notifications
├── Privacy and Retention
├── Testing
├── Training
├── UAT
└── Go-Live
```

## 43.2 Setup Status

- Not started
- in progress
- blocked
- ready for review
- complete

## 43.3 Blocking Conditions

Go-Live blocked by:

- No owner
- no access point
- no active policy
- no approved device
- no operator
- unresolved critical security issue
- missing privacy notice
- failed UAT
- unsupported app version
- subscription inactive
- no emergency procedure

---

# 44. Help Architecture

## 44.1 Contextual Help

Every complex module should provide:

- Definition
- why it matters
- required permission
- related settings
- examples
- common errors
- link to guide

## 44.2 Scanner Help

Offline-accessible:

- How to scan
- decision meanings
- what to do when offline
- supervisor contact
- emergency procedure
- device issue

## 44.3 User Help

- Pass not received
- QR not working
- wrong date
- wrong gate
- contact host
- privacy
- accessibility
- print

---

# 45. Security Considerations

- Navigation state must not reveal unauthorized object existence.
- Deep links validate tenant and authority.
- Search suggestions are scoped.
- Browser history and page titles minimize sensitive data.
- Scanner auto-clears sensitive outcomes.
- Support-session banner cannot be hidden.
- Environment indicator prevents demo/production confusion.
- Export actions are separated from ordinary views.
- Platform Console uses stronger session controls.
- Context switching cannot bypass authorization.
- Disabled controls do not replace server checks.
- Sensitive object URLs avoid human-readable PII.
- Cached pages must respect logout and session revocation.

---

# 46. UX Considerations

- IA must be validated with representative users.
- Guards should not browse the admin hierarchy.
- Hosts should not see administrative terminology.
- Platform operators may handle denser tables.
- Context switching must be tested for confusion.
- User Web must complete the pass task in one page where possible.
- Breadcrumbs and tabs require Arabic validation.
- Search must support Arabic names and transliteration where feasible.
- Long tenant terminology must not break navigation.
- Mobile app organization switching must be explicit.
- Empty states must distinguish no data from no permission.
- Deep-link failures require recovery.

---

# 47. Technical Notes

- IA routes should map to canonical resource IDs.
- Route guards require entitlement, permission, authority, and state checks.
- Navigation configuration may be generated from feature metadata but must remain product-governed.
- Menu labels use localization and terminology profiles.
- Search may require dedicated indexing with tenant filters.
- Live activity should use event streaming or polling with clear state.
- Admin Web saved views need stable filter schemas.
- Deep links require universal/app links and web fallback.
- Scanner state restoration must not bypass login or device validation.
- Notification destinations must survive object version changes.
- Platform support sessions need separate route/session context.
- Application analytics should record navigation drop-offs without sensitive payloads.

---

# 48. Testing Notes

## 48.1 Navigation

- Role-based visibility
- entitlement disabled
- authority outside site
- tenant switch
- organization switch
- deep link
- browser back
- unsaved changes
- RTL
- mobile responsive

## 48.2 Search

- Cross-tenant isolation
- sensitive object masking
- Arabic search
- partial match
- no results
- archived objects
- scanner restricted lookup

## 48.3 Scanner

- Every state transition
- offline status
- revoked device
- expired shift
- confirmation
- auto-clear
- supervisor handoff

## 48.4 Deep Links

- Expired accountless link
- unauthorized authenticated link
- wrong tenant
- app installed/not installed
- language
- revoked object
- archived object

## 48.5 Accessibility

- Keyboard navigation
- focus order
- screen reader
- drawer
- tabs
- tables
- breadcrumbs
- scanner non-color state

---

# 49. Business Rules

1. Application responsibility remains distinct.
2. Admin Web is the primary configuration environment.
3. Scanner App is task-first and does not expose broad administration.
4. User Web supports accountless pass completion and presentation.
5. User Mobile prioritizes recurring users.
6. Admin Mobile prioritizes urgent action and supervision.
7. Platform Console governs SaaS operations.
8. Every administrative page shows relevant context.
9. Context switching never expands authority.
10. Navigation visibility requires entitlement, permission, authority, and release state.
11. Hidden navigation is not authorization.
12. Cross-tenant search is Platform Console only.
13. Guards never receive commercial upgrade prompts.
14. Visitors never receive administrative errors.
15. Deep links contain no unnecessary PII.
16. Object history is retained and accessible according to authority.
17. Empty states explain permission, entitlement, lifecycle, or configuration blockers.
18. Configuration inheritance is visible.
19. Environment identity is visible.
20. Support sessions are visible.
21. Scanner decisions prioritize action.
22. QR pass prioritizes status and scannability.
23. Search results state context.
24. Bulk actions require preview and audit.
25. Mobile applications do not mirror every web function.
26. White-label terms do not alter canonical routes or semantics.
27. Arabic and RTL are supported across all navigation structures.
28. Every actionable notification links to the correct context and object.
29. Restricted objects do not appear in suggestions.
30. App-to-web handoff preserves the current task.

---

# 50. Future Considerations

**Future Enhancement**

- Voice-assisted scanner mode
- AI navigation assistant
- natural-language global search
- customizable admin workspaces
- role-specific dashboard builder
- template marketplace navigation
- cross-tenant federation console
- multi-region platform console
- kiosk application
- vehicle-operator application
- public event attendee portal
- partner mobile application
- embedded help copilot
- command palette
- advanced map-based access-point view
- wearable access interface

---

# 51. Phase 6 Exit Criteria

Phase 6 is complete because:

- Six application environments are mapped.
- Application responsibilities are defined.
- Shared context hierarchy is defined.
- Admin Web sitemap is complete.
- User Web sitemap is complete.
- User Mobile sitemap is complete.
- Admin Mobile sitemap is complete.
- Scanner state architecture is complete.
- Platform Console sitemap is complete.
- Role-based visibility matrix is defined.
- Module hierarchy is defined.
- Search architecture is defined.
- Settings, filters, tables, notifications, and deep links are defined.
- Cross-app handoffs are defined.
- Responsive, localization, and accessibility structures are defined.
- Release feature matrix is defined.
- Security and test requirements are defined.
- Phase 7 has sufficient structural input.

---

# 52. Phase 7 Input Contract

Phase 7 UX MUST translate this information architecture into:

- User journeys
- task flows
- screen flows
- decision trees
- happy paths
- failure paths
- edge cases
- empty states
- loading states
- errors
- approval experiences
- recovery
- escalation
- offline scenarios
- form behavior
- bulk operations
- cross-application handoffs
- usability acceptance criteria

Phase 7 MUST preserve:

- Context hierarchy
- role-based visibility
- application responsibility boundaries
- canonical object distinctions
- scanner state machine
- accountless pass structure
- Admin Web as primary configuration
- Admin Mobile as urgent supervision
- Platform Console as SaaS operator control plane

---

# 53. Change Log

| Version | Date | Change | Author |
|---|---|---|---|
| 1.0 | 2026-07-13 | Created PassOS Information Architecture covering all application maps, navigation, sitemaps, module hierarchy, context, search, visibility, handoffs, settings, and release structure | PassOS Product Brain |

---

# 54. Version History

| Version | Status | Phase | Notes |
|---|---|---|---|
| 1.0 | Active Information Architecture Baseline | Phase 6 | Governs UX, UI system, screen inventory, navigation implementation, and documentation |

---

# 55. Final Information Architecture Baseline

**Locked Decision**

PassOS uses six coordinated information environments with distinct responsibilities.

Admin Web is the main workspace for configuration, people, relationships, authority, access policies, passes, devices, operations, reports, privacy, audit, and organization administration.

User Web enables accountless visitors and responsive host workflows. User Mobile provides recurring users with a secure pass wallet, invitations, activity, and self-service. Admin Mobile provides urgent approvals, incidents, alerts, and operational supervision.

The Scanner / Guard App is a controlled field state machine:

```text
Device
→ Operator
→ Shift
→ Access Point
→ Scan
→ Evaluation
→ Decision
→ Confirmation
→ Movement
```

The Platform Console manages customers, tenants, packages, subscriptions, entitlements, usage, billing, support, security, releases, partners, and white-label operations.

All administrative navigation is context-aware:

```text
Tenant
→ Organization
→ Site
→ Zone
→ Access Point
```

Visibility requires release availability, commercial entitlement, module enablement, permission, authority, and valid lifecycle state.

No navigation rule replaces server-side authorization. No application may collapse canonical entities or become a reduced copy of another application.

The information architecture is now sufficiently defined for Phase 7 — UX.
