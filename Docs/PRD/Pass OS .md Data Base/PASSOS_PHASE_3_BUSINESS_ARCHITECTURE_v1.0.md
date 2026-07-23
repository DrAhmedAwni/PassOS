# PassOS Project Brain — Phase 3 Business Architecture

**Document ID:** PASSOS-PB-03  
**Document Type:** Business Architecture, Commercial Model, Tenant Model, Subscription, Billing, White-Label, Partner, and Customer Lifecycle  
**Version:** 1.0  
**Status:** Active Business Architecture Baseline  
**Owner:** Ahmed / PassOS Product Brain  
**Created:** 2026-07-13  
**Last Updated Phase:** Phase 3 — Business Architecture  
**Depends On:** PASSOS-PB-00 Phase 0 Project Audit; PASSOS-PB-01 Phase 1 Research and Evidence Pack; PASSOS-PB-02 Product Strategy  
**Market Context:** Egypt-first, MENA-ready, globally configurable  
**Confidentiality:** Internal Product and Implementation Source of Truth  

---

# 0. Classification Rules

| Classification | Meaning |
|---|---|
| **Locked Decision** | Governing business architecture decision for downstream work |
| **Research-Based** | Supported by prior evidence |
| **Assumption** | Working belief requiring validation |
| **Proposal** | Recommended design awaiting operational or commercial validation |
| **Future Enhancement** | Deliberately deferred capability |
| **Superseded** | Historical direction replaced by a newer decision |

A material business-architecture change requires:

1. Change request
2. Commercial impact assessment
3. Product and technical dependency review
4. Security and privacy review where relevant
5. Approval by the accountable owner
6. Decision Register and Change Log update

---

# 1. Purpose

This document defines how PassOS operates as a business platform.

It converts Product Strategy into a complete business architecture covering:

- Platform and customer actors
- Commercial and operational boundaries
- Tenant and organization structure
- Customer lifecycle
- Organization lifecycle
- Product catalog
- Packages and add-ons
- Subscription and contract model
- Entitlements and limits
- Usage metering
- Billing and revenue events
- Implementation and onboarding
- Support and customer success
- White-label operating model
- Partner and reseller models
- Data and configuration ownership
- Commercial suspension and offboarding
- Business events and responsibilities
- Governance across Platform Operator, customer organizations, partners, and end users

This document establishes what the business must support before the domain model and PRD are finalized.

---

# 2. Scope

Phase 3 includes:

- Business capability map
- Business domains
- Platform actor model
- Commercial customer model
- Tenant model
- Organization hierarchy
- Multi-tenancy rules
- Product catalog
- Packages
- Modules
- Add-ons
- Entitlements
- Capacity and usage limits
- Contract model
- Subscription states
- Billing model
- Revenue streams
- White-label model
- Partner model
- Implementation model
- Customer onboarding
- Customer success
- Support
- Renewal and expansion
- Suspension
- Termination
- Data export and offboarding
- Commercial and business events
- Ownership and accountability
- Business rules
- Traceability to later phases

Phase 3 does not finalize:

- Detailed entity attributes
- Database schema
- Final invoice and tax-engine implementation
- Final payment-provider choice
- Final Egyptian price points
- Final accounting treatment
- Final legal contracts
- Final service-level commitments
- Final partner commission rates
- Final product taxonomy
- Final technical architecture

---

# 3. Status

**Locked Decision**

PassOS is a multi-tenant B2B and B2B2C SaaS platform with configurable organization structures, reusable modules, subscription entitlements, metered usage, implementation services, optional white label, and enterprise deployment options.

The platform serves:

- PassOS as platform owner and operator
- Customer legal entities
- Customer tenant accounts
- Customer organizations
- Sites and access operations
- Partners and integrators
- Organization administrators
- Guards and operators
- Residents, hosts, visitors, staff, members, vendors, and contractors
- Payment, messaging, identity, hardware, and support providers

PassOS does not create a separate platform deployment or code branch for every customer by default.

---

# 4. Strategic Dependencies

The business architecture inherits these locked decisions:

1. Universal platform, focused market entry
2. Compound/community visitor access as commercial beachhead
3. Accountless visitor access
4. Android-first Scanner App direction
5. Online opaque QR as default credential approach
6. Risk-tier offline support
7. Paid pilot and implementation
8. Setup + recurring subscription + capacity + modules + usage + integration + support
9. Server-side entitlement enforcement
10. One codebase with controlled configuration and white label
11. Customer implementation and support as product capabilities
12. Valid confirmed movements as strategic outcome
13. National ID not required by default
14. Hardware integration through controlled adapters
15. Privacy, audit, authority, and tenant isolation as P0 capabilities

---

# 5. Business Architecture Principles

## BAP-001 — Commercial Boundary Is Not the Same as Physical Site

**Locked Decision**

A customer contract may cover one or many organizations, sites, access points, and modules.

## BAP-002 — Tenant Is the Security and Commercial Boundary

**Locked Decision**

The Tenant Account is the primary isolation, subscription, billing, support, and data-governance boundary.

## BAP-003 — Organization Is the Operational Boundary

**Locked Decision**

An Organization is a governed operating entity inside a Tenant Account.

Examples:

- A residential compound
- A resort company
- A club
- A corporate entity
- An event organizer
- A property-management company
- A government agency
- A school or university

## BAP-004 — Site Is the Physical Operating Boundary

**Locked Decision**

A Site represents a physical place or venue where access is controlled.

Examples:

- Compound
- Building
- beach
- office
- factory
- event venue
- club branch
- school campus

## BAP-005 — Entitlement Is Not Permission

**Locked Decision**

- Entitlement determines whether a customer subscription includes a product capability or capacity.
- Permission determines whether a user may perform an action.
- Authority determines where and under what conditions that permission applies.

All three must be satisfied.

## BAP-006 — Contract Is Not Configuration

A customer may purchase a module but not activate it immediately. Activation requires valid configuration and readiness.

## BAP-007 — One Product Core

White label, industry templates, and package variation must not create independent product forks.

## BAP-008 — Commercial Enforcement Must Be Operationally Safe

Billing or package enforcement must not create sudden unsafe gate behavior.

## BAP-009 — The Customer Owns Its Access Policy

PassOS provides configuration, execution, safeguards, and evidence. The customer remains accountable for lawful and operational access policy unless the contract explicitly assigns a managed service.

## BAP-010 — Service Work Is Measured

Discovery, data preparation, integration, training, on-site support, and customization are visible commercial work.

## BAP-011 — Data Is Portable

Customers must have a controlled export path at renewal, migration, and termination.

## BAP-012 — Expansion Reuses the Same Customer Foundation

New sites and modules extend the existing tenant, organization, identity, authority, and audit structures.

---

# 6. Canonical Business Hierarchy

## 6.1 Hierarchy

**Locked Decision**

```text
PassOS Platform
└── Customer Account
    └── Tenant Account
        ├── Organization Group / Portfolio [optional]
        │   └── Organization
        │       ├── Business Unit [optional]
        │       ├── Site / Location
        │       │   ├── Zone
        │       │   └── Access Point
        │       └── Enabled Modules
        ├── Subscription and Entitlements
        ├── Branding and Localization
        ├── Data Governance
        ├── Support Relationship
        └── Partner Relationship [optional]
```

## 6.2 Canonical Definitions

| Term | Definition |
|---|---|
| PassOS Platform | The complete SaaS platform operated by PassOS |
| Customer Account | The commercial relationship with the purchasing legal entity or group |
| Tenant Account | The primary technical, security, data, subscription, and isolation boundary |
| Organization Group / Portfolio | Optional grouping for a developer, holding company, operator, or management portfolio |
| Organization | A governed operating entity using PassOS |
| Business Unit | Optional organizational subdivision used for administration or reporting |
| Site / Location | A physical operating place |
| Zone | A defined area within a site |
| Access Point | A gate, door, checkpoint, entrance, exit, or scanner station |
| Module | A reusable product capability |
| Package | A commercial bundle of modules, limits, and services |
| Entitlement | A machine-enforced right to use a capability or capacity |
| Subscription | Time-bound commercial access to product entitlements |
| Contract | Legal and commercial agreement governing subscriptions and services |
| Price Book | Versioned list of prices, currencies, taxes, discounts, and commercial rules |
| Partner | External party involved in referral, resale, implementation, support, or integration |

## 6.3 Customer Account Versus Tenant Account

**Locked Decision**

A Customer Account may contain one or more Tenant Accounts.

Examples:

- One property developer purchases PassOS for three independent compounds.
- A holding company purchases PassOS for several subsidiaries.
- A security company operates separate tenants for each client.
- A reseller administers customer tenants without owning their data.

The default for small and mid-sized customers is:

```text
One Customer Account = One Tenant Account
```

Multiple tenants under one customer require a justified governance or isolation need.

---

# 7. Tenant Model

## 7.1 Tenant Types

| Tenant Type | Purpose | Status |
|---|---|---|
| Standard Customer Tenant | Normal SaaS customer | Locked |
| Portfolio Tenant | Multiple organizations/sites under one operator | Locked |
| Partner-Managed Tenant | Customer tenant administered partially by approved partner | Locked |
| White-Label Tenant | Customer-facing branded tenant using PassOS core | Locked |
| Sandbox Tenant | Non-production configuration and testing | Locked |
| Demo Tenant | Sales demonstration with synthetic data | Locked |
| Internal Tenant | PassOS internal operations and testing | Locked |
| Dedicated Tenant | Customer with logically or physically dedicated environment | Proposal |
| On-Premise Tenant | Customer-hosted deployment | Future Enhancement |

## 7.2 Tenant Isolation Rules

**Locked Decision**

Each tenant has independent:

- Data scope
- configuration
- identities and relationships
- roles and authority
- pass templates
- access policies
- branding
- notification settings
- devices
- audit records
- reports
- retention policies
- subscription entitlements
- usage meters
- API credentials
- integration endpoints
- support permissions

No tenant administrator may access another tenant.

## 7.3 Cross-Tenant Operations

Cross-tenant operations are allowed only for controlled platform functions:

- Platform support
- billing
- entitlement management
- security response
- compliance administration
- platform analytics
- partner portfolio administration where contractually allowed

Required controls:

- explicit platform role
- purpose
- reason
- tenant scope
- step-up authentication
- time-bound access
- visible session banner
- audit event
- customer notification where required
- no bulk data access by default

## 7.4 Tenant Regions

**Proposal**

Each tenant has:

- home region
- data-residency profile
- default timezone
- default locale
- currency
- legal jurisdiction
- data-processing model

Multi-region operation is deferred until required.

## 7.5 Tenant Identifiers

**Locked Decision**

Internal tenant IDs are immutable and not based on customer name.

Customer-facing tenant slug/domain may change without changing the internal tenant identity.

---

# 8. Organization Model

## 8.1 Organization Types

| Organization Type | Examples |
|---|---|
| Community | Compound, residential community |
| Property Operator | Property-management company |
| Resort | Resort or beach operation |
| Club | Sports, social, membership club |
| Enterprise | Company, factory, campus |
| Education | School, university, academy |
| Healthcare | Hospital, clinic group |
| Hospitality | Hotel, serviced residence |
| Event Operator | Organizer or venue operator |
| Government | Agency or public body |
| Security Operator | Security company |
| Mixed Use | Development with residential, retail, leisure, and office components |

The type selects default templates; it does not create a separate platform engine.

## 8.2 Organization Relationships

**Proposal**

An Organization may:

- Own a Site
- Operate a Site
- Manage a Site on behalf of another entity
- Provide security services
- Host an event at another organization’s site
- Share a facility under agreement
- Sponsor contractors
- Be part of a portfolio
- Have a parent or subsidiary relationship
- Participate in federated access later

## 8.3 Organization Roles

Business roles include:

- Customer Owner
- Tenant Owner
- Organization Owner
- Organization Administrator
- Security Administrator
- Operations Administrator
- Billing Administrator
- Privacy/Data Administrator
- Support Liaison
- Site Manager
- Access Supervisor
- Scanner Operator
- Auditor
- Viewer

These business roles become configurable role templates in later phases.

## 8.4 Organization Lifecycle

**Locked Decision**

```text
Prospect
→ Contracted
→ Provisioning
→ Configuring
→ Sandbox
→ UAT Ready
→ Production Ready
→ Live
→ Limited
→ Suspended
→ Terminating
→ Archived
```

### Prospect

Commercial record only. No production tenant.

### Contracted

Agreement signed and initial commercial conditions satisfied.

### Provisioning

Tenant, organization, environment, owners, and baseline entitlements are created.

### Configuring

Sites, users, policies, branding, integrations, and data are prepared.

### Sandbox

Non-production testing is active.

### UAT Ready

Customer can conduct formal acceptance testing.

### Production Ready

Technical, legal, operational, security, training, and support gates have passed.

### Live

Production use is active.

### Limited

Some functionality is restricted due to commercial, operational, legal, security, or support condition.

### Suspended

New operations are restricted according to a controlled suspension plan.

### Terminating

Contract is ending; export, retention, migration, and closure procedures are active.

### Archived

Operational access is closed; retained data follows legal and contractual policy.

## 8.5 State Transition Rules

- No organization moves to Live without acceptance criteria.
- Suspended does not mean uncontrolled immediate gate failure.
- Terminating requires data export and credential revocation plan.
- Archived organizations cannot issue new passes.
- Re-activation requires commercial, security, and configuration review.
- State changes are audited.

---

# 9. Multi-Organization and Portfolio Model

## 9.1 Portfolio Use Case

**Locked Decision**

A property developer, management company, group, or enterprise may manage multiple organizations and sites.

Portfolio capabilities:

- Group-level dashboard
- shared templates
- central branding
- group price plan
- delegated administration
- organization-specific configuration
- group audit
- consolidated billing
- cross-site user relationships where allowed
- group reporting with explicit scope

## 9.2 Inheritance

**Proposal**

Configuration may inherit:

```text
Platform Default
→ Tenant Default
→ Organization Default
→ Site Override
→ Access-Point Override
```

Rules:

- Every inherited value shows its source.
- Overrides are versioned.
- Security minimums cannot be weakened.
- A child can be more restrictive than its parent.
- Configuration conflicts are validated before publishing.

## 9.3 Shared Identities

**Proposal**

A real person may participate in more than one organization in the same tenant.

Examples:

- Resident in one community and member of a club
- Employee with access to multiple offices
- Contractor assigned to several sites

Each participation requires independent relationship and authority scope.

---

# 10. Business Capability Map

## 10.1 Platform Governance

- Tenant creation
- Platform operator management
- Product catalog
- package management
- entitlement control
- release management
- feature flags
- platform security
- platform audit
- global reason codes
- region and locale management

## 10.2 Customer and Organization Management

- Customer account
- organizations
- portfolios
- sites
- administrators
- lifecycle
- ownership
- contacts
- legal profile
- tax profile
- billing profile

## 10.3 Commercial Management

- Leads
- opportunities
- proposals
- contracts
- price books
- subscriptions
- add-ons
- discounts
- renewals
- expansions
- suspensions
- termination

## 10.4 Entitlement and Usage Management

- Module entitlements
- feature entitlements
- capacity limits
- usage meters
- quotas
- overage
- throttling
- alerts
- grace
- usage export

## 10.5 Billing and Revenue

- Invoice schedule
- setup fees
- recurring fees
- usage charges
- taxes
- payment
- credit note
- refund
- collection
- reconciliation
- revenue reporting

## 10.6 Implementation and Onboarding

- Discovery
- workflow audit
- authority mapping
- data audit
- migration
- configuration
- sandbox
- training
- UAT
- go-live
- hypercare
- acceptance

## 10.7 Customer Success

- Health
- adoption
- outcome review
- expansion
- renewal
- risk
- executive review
- case study
- advocacy

## 10.8 Support and Incident Management

- Support entitlement
- ticket
- severity
- response
- escalation
- incident
- service communication
- RCA
- knowledge base
- status page

## 10.9 Partner and Channel

- Partner onboarding
- certification
- referral
- reseller
- implementation
- commission
- portfolio permissions
- quality monitoring
- contract
- offboarding

## 10.10 White Label

- Brand profile
- domain
- communication templates
- terminology
- app identity
- legal notices
- support identity
- release eligibility
- variant governance

---

# 11. Business Domain Map

## Domain 1 — Platform Governance

Owns:

- Platform
- regions
- product catalog
- platform operators
- release controls
- global policies
- security baselines
- compliance baselines

## Domain 2 — Customer and Tenant Management

Owns:

- Customer Account
- Tenant Account
- organization hierarchy
- lifecycle
- ownership
- legal and billing profile

## Domain 3 — Product Catalog and Packaging

Owns:

- Product
- module
- feature
- package
- add-on
- price book
- commercial availability

## Domain 4 — Subscription and Entitlement

Owns:

- Contracted product
- subscription
- subscription line
- entitlement
- quota
- grace
- suspension
- renewal

## Domain 5 — Usage and Metering

Owns:

- Meter definitions
- usage events
- aggregation
- quota consumption
- overage
- corrections

## Domain 6 — Billing and Collection

Owns:

- Billing account
- invoice
- invoice line
- payment
- refund
- credit
- tax reference
- settlement status

## Domain 7 — Implementation and Onboarding

Owns:

- Project
- milestone
- deliverable
- data readiness
- training
- UAT
- acceptance
- go-live

## Domain 8 — Customer Success and Support

Owns:

- Health score
- support plan
- ticket
- incident
- review
- risk
- renewal readiness
- success plan

## Domain 9 — Partner Management

Owns:

- Partner
- certification
- contract
- referral
- commission
- delegated access
- quality score

## Domain 10 — White Label and Brand Operations

Owns:

- Brand profile
- domain
- communication identity
- theme
- legal text set
- product naming rules
- variant release eligibility

These business domains interact with, but remain distinct from, the operational access domains defined in Phase 4.

---

# 12. Product Catalog Model

## 12.1 Catalog Hierarchy

**Locked Decision**

```text
Product Family: PassOS
├── Platform Core
├── User Applications
├── Admin Applications
├── Scanner Operations
├── Modules
├── Add-ons
├── Integration Packs
├── Support Plans
├── Implementation Services
└── White-Label / Enterprise Options
```

## 12.2 Catalog Object Types

| Object | Meaning |
|---|---|
| Product | High-level sellable platform |
| Module | Reusable capability area |
| Feature | Specific function within a module |
| Package | Bundle of products/modules/features/limits |
| Add-on | Optional purchased capability |
| Service | Implementation, integration, training, or support work |
| Usage Unit | Metered activity |
| Capacity Unit | Purchased maximum |
| Price | Currency and period-specific amount |
| Price Book | Versioned commercial price set |
| Discount Rule | Controlled price adjustment |
| Tax Rule Reference | External or configured tax classification |
| Availability Rule | Market, partner, tenant, or release eligibility |

## 12.3 Initial Module Catalog

### Platform Core

- Tenant and organization
- authentication
- identity
- relationships
- roles, permissions, authority
- locations, zones, access points
- pass and QR credential
- scanner device and operator
- access rule engine
- scan, decision, movement
- audit
- notifications
- configuration
- basic reporting

### Community Visitor Module

- Host invitation
- visitor details
- approval
- validity
- visitor pass
- entry/exit
- restrictions
- guest history
- host notifications

### Facilities and Booking Module

- Facility
- availability
- schedule
- capacity
- booking
- attendance
- payment status
- family/group allowance

### Beach/Resort Access Module

- Seasonal eligibility
- household/family access
- day pass
- capacity
- zones
- guest allowance
- payment state

### Workforce Access Module

- Employee
- shift/schedule
- workplace
- recurring pass
- zones
- manager approval

### Vendor and Contractor Module

- Sponsor
- employer/company
- documents
- expiry
- work order reference
- site/time scope
- approval
- compliance status

### Vehicle and Parking Module

- Vehicle
- driver/owner relationship
- permit
- parking zone
- capacity
- direction
- barrier integration

### Event Module

- Event
- ticket/pass import
- sessions
- check-in
- group/batch
- attendance
- organizer permissions

### Membership Module

- Membership type
- status
- expiry
- benefits
- member pass
- renewal
- facility entitlement

### Enterprise Module

- SSO
- advanced organization hierarchy
- advanced authority
- advanced reporting
- API
- private integration
- dedicated support

## 12.4 Feature Availability States

- Planned
- Experimental
- Design Partner
- General Availability
- Enterprise Controlled
- Deprecated
- Retired

Commercial packaging may not sell a feature before it reaches the required availability state.

---

# 13. Package Model

## 13.1 PassOS Pilot

**Locked Decision**

Purpose:

- Validate one controlled use case
- Measure implementation and field performance
- Produce commercial conversion evidence

Includes:

- One Tenant Account
- One Organization
- One Site
- Limited access points
- Limited scanner devices
- Community Visitor Module
- Responsive accountless visitor pass
- Core Admin Web
- Scanner App
- Basic reporting
- Audit
- Configuration workshop
- Import template
- Training
- Pilot support
- Outcome review

Restrictions:

- Fixed term
- fixed scope
- fixed success metrics
- no unlimited custom work
- no unrestricted production SLA
- no hidden hardware responsibility

## 13.2 PassOS Community Core

Includes:

- Platform Core
- Community Visitor Module
- Multiple gates according to plan
- residents/hosts
- invitations
- approval
- accountless visitor pass
- scanner device management
- restrictions
- entry/exit
- audit
- standard reports
- standard support

## 13.3 PassOS Community Plus

Adds selected:

- Facilities and Booking
- Beach/Resort Access
- family/group allowances
- payment status
- advanced notifications
- advanced reports
- additional sites
- API/webhooks

## 13.4 PassOS Enterprise

Adds:

- Advanced hierarchy
- SSO
- API and integrations
- advanced authority
- dedicated environment option
- advanced retention
- BI export
- higher support tier
- security review
- white label
- enterprise implementation

## 13.5 Add-Ons

- Additional site
- additional access point
- additional device pack
- additional active identity band
- additional decision/scan volume
- messaging pack
- payment integration
- OCR/ID service integration
- hardware adapter
- advanced offline
- advanced analytics
- white label
- custom domain
- dedicated environment
- premium support
- on-site support
- migration service
- training pack

---

# 14. Entitlement Model

## 14.1 Entitlement Types

| Type | Example |
|---|---|
| Boolean | Module enabled |
| Quantity | 10 scanner devices |
| Usage | 100,000 decisions/month |
| Capacity | 5 active sites |
| Tier | Standard / Advanced / Enterprise |
| Scope | Enabled for specific organization or site |
| Time | Seasonal module active June–September |
| Conditional | Offline mode only for approved sites |
| Support | 24×7 critical support |
| Integration | 3 API clients |
| Data | 12-month standard retention |

## 14.2 Entitlement Evaluation

**Locked Decision**

Every protected capability evaluates:

```text
Tenant Active
AND Organization Operational
AND Contract Valid
AND Subscription Active or Grace
AND Module Entitled
AND Feature Entitled
AND Capacity Available
AND User Permission
AND Authority Scope
AND Policy Conditions
```

## 14.3 Entitlement Sources

- Package
- Add-on
- contract exception
- pilot entitlement
- trial
- promotional entitlement
- platform grant
- partner grant
- emergency extension

Every source has:

- owner
- start
- end
- reason
- contract reference
- audit

## 14.4 Limit Behaviors

**Locked Decision**

A limit may:

- Warn
- Prevent new creation
- Queue for upgrade
- Charge overage
- Require approval
- Restrict noncritical features
- Enter grace
- Trigger support contact

A limit must not silently corrupt or delete data.

## 14.5 Safety-Critical Entitlement Rule

**Locked Decision**

Commercial expiry must not cause an uncontrolled access emergency.

When a subscription enters nonpayment or expiry:

1. Notify customer in advance.
2. Prevent new high-cost or new-configuration actions first.
3. Preserve audit, export, and administrative access.
4. Maintain a contractually defined operational grace period where safe.
5. Provide a controlled transition or shutdown plan.
6. Revoke credentials only according to agreed operational policy.
7. Never silently switch to unrestricted access.
8. Never silently deny all active users without customer awareness and an emergency procedure.

---

# 15. Usage Metering Model

## 15.1 Meterable Events

- Active organization
- active site
- active access point
- active scanner device
- active identity
- active household
- active pass
- issued pass
- QR credential generated
- scan attempt
- access decision
- confirmed movement
- notification
- SMS
- WhatsApp template message
- email
- API request
- webhook
- file storage
- OCR transaction
- payment transaction
- report export
- offline bundle
- support hour
- training session

## 15.2 Billable Usage Versus Operational Analytics

**Locked Decision**

Not every operational event is billable.

Example:

- Scan attempts are operational.
- Confirmed decisions may be the commercial usage unit.
- Failed retries caused by PassOS must not create unfair charges.
- Test and demo traffic is excluded.
- Duplicates may be excluded or billed according to contract.
- Corrections require auditable metering adjustment.

## 15.3 Meter Rules

Every meter has:

- meter code
- definition
- source event
- aggregation period
- tenant scope
- exclusions
- correction rules
- price mapping
- version
- activation date
- retirement date

## 15.4 Usage Aggregation

**Proposal**

```text
Raw Usage Event
→ Validated Usage Event
→ Deduplication
→ Tenant Attribution
→ Meter Classification
→ Period Aggregation
→ Limit Evaluation
→ Billing Export
→ Reconciliation
```

## 15.5 Meter Integrity

Required controls:

- idempotency
- immutable raw event reference
- correction event
- no silent deletion
- timezone normalization
- contract-period alignment
- tenant isolation
- invoice traceability

---

# 16. Subscription Model

## 16.1 Subscription Structure

**Locked Decision**

```text
Customer Contract
└── Subscription
    ├── Package Line
    ├── Module/Add-On Lines
    ├── Capacity Lines
    ├── Usage Lines
    ├── Support Line
    └── Service Commitments
```

## 16.2 Subscription Scope

A subscription may apply to:

- Entire Tenant
- specific Organization
- specific Site
- specific Module
- seasonal period
- dedicated environment
- support tier

## 16.3 Subscription States

```text
Draft
→ Quoted
→ Pending Signature
→ Pending Activation
→ Active
→ Grace
→ Limited
→ Suspended
→ Non-Renewing
→ Terminated
→ Expired
```

## 16.4 State Definitions

### Draft

Internal commercial preparation.

### Quoted

Proposal issued.

### Pending Signature

Commercial terms accepted in principle; legal signature incomplete.

### Pending Activation

Contract valid but commercial or implementation prerequisite remains.

### Active

Normal entitlement.

### Grace

Temporary access continues while renewal, payment, or administrative issue is resolved.

### Limited

Some capabilities are restricted.

### Suspended

Commercial access is materially restricted under controlled plan.

### Non-Renewing

Subscription remains active until term end but will not renew.

### Terminated

Ended before normal expiry.

### Expired

Term ended without renewal.

## 16.5 Subscription Change Types

- Upgrade
- downgrade
- add module
- remove module
- increase capacity
- reduce capacity
- extend term
- shorten term
- move billing cycle
- change support tier
- transfer organization
- consolidate tenant
- split tenant
- change currency
- change price book
- promotional extension

## 16.6 Change Effective Dates

Changes may be:

- Immediate
- next billing period
- contract anniversary
- scheduled date
- seasonal activation date
- after implementation acceptance

Every change has:

- commercial impact
- entitlement impact
- operational impact
- proration rule
- customer approval
- audit

---

# 17. Contract Model

## 17.1 Contract Types

- Pilot Agreement
- SaaS Subscription Agreement
- Master Services Agreement
- Statement of Work
- Data Processing Agreement
- Support/SLA Schedule
- Integration Agreement
- White-Label Agreement
- Partner Agreement
- Reseller Agreement
- Hardware/Device Agreement
- Dedicated Environment Agreement
- On-Premise Agreement
- Professional Services Agreement

## 17.2 Required Contract Metadata

- Customer legal entity
- PassOS legal entity
- tenant(s)
- organizations
- term
- renewal
- currencies
- taxes
- price book
- package
- modules
- usage rules
- support
- implementation
- data roles
- hosting
- privacy
- security
- export
- termination
- liability allocation
- physical security responsibility
- customer policy ownership
- partner role
- reference rights

## 17.3 Contract Authority

Only authorized commercial actors may:

- approve discount
- grant free period
- extend grace
- modify liability
- approve data residency
- approve dedicated environment
- approve white label
- approve custom integration
- approve exceptional support
- accept unsafe or high-risk requirement

High-risk exceptions require legal, security, product, and executive review.

---

# 18. Billing Model

## 18.1 Billing Components

- One-time setup
- recurring base subscription
- recurring module fee
- recurring site/access capacity
- device capacity
- usage charge
- messaging pass-through
- payment-provider fee
- integration maintenance
- white-label fee
- support fee
- implementation milestone
- hardware/device charge
- on-site support
- professional services
- credit
- discount
- tax

## 18.2 Billing Cycles

**Proposal**

Supported:

- Monthly
- quarterly
- annual
- seasonal
- event-based
- milestone-based
- prepaid usage
- postpaid usage

Preferred:

- Annual subscription billed in advance
- Setup and implementation billed by milestone
- Variable usage billed monthly
- Event packages prepaid
- Seasonal packages partly prepaid

## 18.3 Billing Account

A Customer Account has one or more Billing Accounts.

Billing Account contains:

- Legal name
- tax details
- billing address
- currency
- payment terms
- payment method
- invoice contacts
- PO requirements
- collection owner
- credit status

## 18.4 Invoice States

```text
Draft
→ Approved
→ Issued
→ Partially Paid
→ Paid
→ Overdue
→ Disputed
→ Written Off
→ Cancelled
→ Credited
```

## 18.5 Payment States

```text
Initiated
→ Pending
→ Authorized
→ Settled
→ Failed
→ Reversed
→ Refunded
→ Disputed
```

Payment status must not directly alter access policy without entitlement/business logic.

## 18.6 Billing Corrections

Use:

- Credit note
- debit adjustment
- usage correction
- proration
- refund
- service credit
- write-off

Never silently rewrite an issued invoice.

---

# 19. Revenue Streams

## 19.1 One-Time Revenue

- Access Workflow Audit
- setup
- configuration
- migration
- integration
- training
- go-live
- on-site support
- hardware procurement
- custom reports
- professional services

## 19.2 Recurring Revenue

- Platform subscription
- site/access capacity
- active identity bands
- decision volume
- module subscriptions
- messaging packs
- API
- advanced analytics
- white label
- integration maintenance
- support/SLA
- dedicated environment

## 19.3 Usage Revenue

- Additional decisions
- SMS/WhatsApp
- OCR
- payment transactions
- file storage
- API overage
- report/export volume
- seasonal capacity

## 19.4 Partner Revenue

- Referral revenue
- reseller margin
- implementation revenue share
- hardware bundle
- support subcontracting
- white-label channel fee

## 19.5 Future Revenue

**Future Enhancement**

- Template marketplace
- certification
- data-connectivity products
- advanced risk analytics
- identity verification services
- enterprise federation
- managed access operations
- device-as-a-service

---

# 20. Customer Lifecycle

## 20.1 Lifecycle

**Locked Decision**

```text
Target
→ Qualified
→ Discovery
→ Solution Blueprint
→ Proposal
→ Contract
→ Onboarding
→ Sandbox
→ UAT
→ Go-Live
→ Hypercare
→ Adopt
→ Optimize
→ Expand
→ Renew
→ Suspend or Offboard
```

## 20.2 Target

Potential account matching ICP.

Required:

- market segment
- account owner
- reason for fit
- known trigger
- source

## 20.3 Qualified

Meets minimum pain, buyer, budget, timing, ownership, and pilotability.

## 20.4 Discovery

Current workflow, risk, data, authority, technology, and desired outcome are documented.

## 20.5 Solution Blueprint

PassOS creates:

- target flow
- package
- implementation scope
- assumptions
- exclusions
- success metrics
- commercial estimate

## 20.6 Proposal

Includes:

- package
- services
- timeline
- responsibilities
- support
- pricing
- terms
- pilot conversion

## 20.7 Contract

Legal and commercial approval.

## 20.8 Onboarding

Organization, data, configuration, users, devices, and training prepared.

## 20.9 Sandbox

Customer tests isolated configuration and data.

## 20.10 UAT

Formal acceptance scenarios.

## 20.11 Go-Live

Production activation under approved launch plan.

## 20.12 Hypercare

Elevated monitoring and support for initial period.

## 20.13 Adopt

Routine operational use.

## 20.14 Optimize

Configuration, workflow, and reporting improvements.

## 20.15 Expand

Additional site, access point, module, volume, or organization.

## 20.16 Renew

Commercial and operational review.

## 20.17 Suspend or Offboard

Controlled commercial and operational closure.

---

# 21. Pilot Business Architecture

## 21.1 Pilot Objectives

- Validate buyer value
- Validate operator adoption
- Validate technical performance
- Measure implementation effort
- Measure support cost
- prove decision and movement integrity
- determine production price and scope

## 21.2 Pilot Commercial Model

**Locked Decision**

A pilot is:

- Paid
- time-bound
- scope-bound
- site-bound
- user/volume-bound
- supported under defined hours
- measured through agreed KPIs
- convertible to production

## 21.3 Pilot Milestones

1. Contract and responsibility confirmation
2. Discovery complete
3. Data accepted
4. Configuration approved
5. Devices enrolled
6. Training complete
7. Sandbox passed
8. UAT accepted
9. Production launch
10. Mid-pilot review
11. Outcome review
12. Conversion decision

## 21.4 Pilot Exit Outcomes

- Convert to production
- extend with explicit reason and fee
- pause for customer dependency
- terminate with findings
- pivot scope
- reject unsafe rollout

No indefinite pilot.

---

# 22. Implementation Business Model

## 22.1 Implementation Types

| Type | Use |
|---|---|
| Standard Remote | Qualified small/medium implementation |
| Standard On-Site | Gate and operator deployment |
| Enterprise Program | Multi-site, integrations, SSO, migration |
| Partner-Led | Certified implementation partner |
| White-Label Launch | Branding, domain, customer communication |
| Dedicated Environment | Infrastructure and security project |

## 22.2 Implementation Workstreams

- Commercial
- Governance
- Legal/privacy
- Data
- Organization setup
- Roles and authority
- access policy
- locations and access points
- identity relationships
- pass templates
- scanner devices
- integrations
- notifications
- reports
- training
- testing
- launch
- support

## 22.3 Implementation Readiness Score

**Proposal**

Each customer receives a score across:

- Executive sponsorship
- Operational ownership
- Policy clarity
- Data quality
- Device readiness
- Network readiness
- Guard readiness
- Integration readiness
- Privacy readiness
- Support readiness

A low score blocks go-live.

## 22.4 Standard Implementation Deliverables

- Project charter
- stakeholder map
- current workflow
- target workflow
- role/authority matrix
- site map
- access-point inventory
- data import
- configuration workbook
- privacy matrix
- test plan
- training records
- UAT evidence
- go-live checklist
- rollback
- support contacts
- acceptance report

---

# 23. Support Model

## 23.1 Support Tiers

### Standard

- Business-hours support
- standard response targets
- knowledge base
- remote troubleshooting
- standard release channel

### Priority

- Extended hours
- faster response
- named success contact
- proactive health review
- priority incident communication

### Enterprise

- Contracted critical support
- named technical and success owners
- escalation path
- security and architecture review
- scheduled service reviews
- dedicated environment support where purchased

## 23.2 Severity Model

| Severity | Definition |
|---|---|
| SEV-1 | Broad production access failure, critical security issue, or major tenant isolation risk |
| SEV-2 | Significant site/module degradation with limited workaround |
| SEV-3 | Partial function failure with reasonable workaround |
| SEV-4 | Question, request, cosmetic issue, or minor defect |

## 23.3 Support Ownership

PassOS supports:

- Platform
- application
- configured product behavior
- standard integration
- audit evidence
- defect investigation

Customer supports:

- Physical gate procedure
- resident/visitor communication
- local devices unless managed service
- network unless contracted
- customer policy
- customer source data
- guard staffing

Partner supports according to contract.

## 23.4 Support Access

Support access to customer tenant requires:

- Customer approval or pre-authorized support policy
- limited role
- purpose
- time limit
- audit
- no unrestricted export
- visible support session

---

# 24. Customer Success Model

## 24.1 Success Plan

Each production customer has:

- Business outcome
- operational metric
- adoption target
- risk register
- expansion hypothesis
- review cadence
- executive sponsor
- operational champion
- PassOS owner

## 24.2 Customer Health Score

**Proposal**

Components:

- Platform usage
- scanner reliability
- movement integrity
- host adoption
- support volume
- unresolved incidents
- data freshness
- admin engagement
- payment status
- renewal engagement
- expansion potential

## 24.3 Health States

- Healthy
- Watch
- At Risk
- Critical
- Expanding
- Offboarding

## 24.4 Review Cadence

- Hypercare daily/weekly
- Pilot weekly
- Production monthly operational review
- Quarterly business review
- Renewal review 120–180 days before term end

## 24.5 Expansion Triggers

- Additional gates
- additional site
- facility use
- beach season
- staff/vendor need
- vehicle access
- reporting demand
- integration demand
- white label
- enterprise security
- partner rollout

---

# 25. Renewal Model

## 25.1 Renewal Process

```text
Usage and Outcome Review
→ Support and Risk Review
→ Package Fit
→ Capacity Forecast
→ Expansion Proposal
→ Commercial Negotiation
→ Renewal Approval
→ Entitlement Schedule
```

## 25.2 Renewal Inputs

- Usage
- valid movement growth
- incidents
- support
- implementation cost
- customer outcomes
- package utilization
- overage
- planned sites
- planned modules
- price changes
- payment history
- legal and security changes

## 25.3 Renewal Rules

- Auto-renewal only where contractually explicit.
- Price change follows notice requirements.
- Unused capacity does not silently carry forward unless agreed.
- Data export rights remain available.
- Non-renewal triggers controlled offboarding.
- Expansion and renewal are separately visible.

---

# 26. Commercial Suspension Model

## 26.1 Reasons

- Nonpayment
- contract expiry
- material breach
- legal order
- security risk
- unsafe use
- sanctions/compliance issue
- customer request
- platform misuse
- unresolved critical vulnerability

## 26.2 Suspension Levels

### Level 1 — Warning

No functional restriction.

### Level 2 — Administrative Limitation

- No new modules
- no new sites
- limited configuration changes
- billing/admin notice

### Level 3 — Creation Limitation

- Existing valid passes may continue according to policy
- new pass issuance may be restricted
- no new devices
- support escalation

### Level 4 — Operational Limitation

- Controlled restriction of access workflows
- customer-approved transition mode
- emergency procedures active

### Level 5 — Full Suspension

- Production access functions disabled under explicit plan
- export and legal retention remain
- emergency and physical-security ownership transferred to customer

## 26.3 Suspension Rules

**Locked Decision**

- Suspension is never silent.
- Security suspension may be immediate where necessary.
- Commercial suspension follows notice and grace rules.
- Physical safety is considered.
- Customer receives actionable status and contacts.
- Audit and export remain unless legally prohibited.
- Reactivation requires verification.

---

# 27. Offboarding and Termination

## 27.1 Offboarding Stages

1. Notice
2. scope freeze
3. final invoice and usage
4. data export
5. credential and device plan
6. integration shutdown
7. admin deactivation
8. retention state
9. deletion/anonymization schedule
10. completion certificate

## 27.2 Customer Export

**Locked Decision**

Export includes, subject to contract and law:

- Organization configuration
- identities and relationships
- pass history
- access decisions
- movement history
- audit
- device records
- incidents
- reports
- usage
- billing records
- data dictionary

Sensitive exports require authorization and encryption.

## 27.3 Retention After Termination

Retention depends on:

- law
- contract
- disputes
- audit
- security
- billing
- customer request

Data states:

- Active
- restricted
- archived
- legal hold
- anonymized
- deleted

## 27.4 Credential Closure

- Revoke active credentials
- expire offline bundles
- revoke device trust
- disable API credentials
- disable webhooks
- close custom domains
- preserve evidence

---

# 28. White-Label Model

## 28.1 White-Label Principle

**Locked Decision**

White label changes presentation and customer identity, not the canonical platform engine.

## 28.2 White-Label Levels

### Level 0 — PassOS Standard

- PassOS brand
- standard domain
- standard applications
- standard emails

### Level 1 — Co-Branded

- Customer logo
- selected colors
- organization name
- co-branded communication

### Level 2 — Branded Tenant

- Customer brand
- custom terminology
- custom email identity
- custom subdomain
- legal notice variants
- PassOS attribution according to contract

### Level 3 — Advanced White Label

- Custom domain
- branded web experience
- branded communications
- branded support entry
- optional app listing strategy
- advanced theme
- partner administration

### Level 4 — Dedicated Brand/Environment

- Dedicated environment
- customer release governance
- dedicated security and support terms
- potentially dedicated mobile binaries
- enterprise pricing

## 28.3 White-Label Controls

- One design-token system
- approved contrast
- approved typography
- localization validation
- legal notice approval
- domain verification
- email authentication
- no security-message alteration
- no hidden platform-status changes
- version compatibility
- release eligibility
- support responsibility

## 28.4 Dedicated Mobile Binaries

**Future Enhancement / Controlled Enterprise**

Separate app-store binaries create:

- release complexity
- review delays
- certificate management
- analytics fragmentation
- support burden

They are not standard white label and require dedicated pricing.

---

# 29. Partner Model

## 29.1 Partner Types

| Type | Function |
|---|---|
| Referral Partner | Introduces qualified opportunity |
| Reseller | Sells PassOS commercially |
| Implementation Partner | Configures and deploys |
| Support Partner | Provides agreed first-line support |
| Technology Partner | Provides integrated software/service |
| Hardware Partner | Provides readers, scanners, gates, barriers |
| Security Partner | Provides security operations or consulting |
| White-Label Partner | Markets branded PassOS offering |
| Strategic Design Partner | Co-validates a product module |

## 29.2 Partner Lifecycle

```text
Prospect
→ Due Diligence
→ Contract
→ Training
→ Certification
→ Active
→ Review
→ Suspended
→ Terminated
```

## 29.3 Partner Access

Partners may receive:

- Partner portal
- assigned customer visibility
- implementation role
- support role
- sandbox
- training
- certification records
- referral and commission status

Partners may not receive:

- unrestricted tenant data
- platform operator access
- unapproved pricing authority
- customer export rights
- security override authority
- direct production database access

## 29.4 Certification

Certification may include:

- Product
- implementation
- security
- scanner operations
- hardware integration
- support
- privacy awareness

## 29.5 Partner Quality Metrics

- Qualified opportunity rate
- implementation success
- time to go-live
- customer satisfaction
- support escalation
- configuration defects
- security incidents
- renewal
- expansion
- certification status

---

# 30. White-Label Partner Model

## 30.1 Commercial Boundary

The partner may own:

- Market relationship
- first-line sales
- first-line support
- local implementation

PassOS owns:

- Platform core
- release
- security minimums
- product roadmap
- platform operations
- entitlement system
- audit foundation

Customer ownership and data-controller roles must be explicit.

## 30.2 Revenue Model

Possible:

- Wholesale subscription
- revenue share
- per-tenant platform fee
- implementation share
- support share
- white-label setup
- minimum commitment

No model is locked until partner economics are validated.

---

# 31. Data Ownership and Responsibility

## 31.1 Business Ownership Matrix

| Data Category | Primary Business Owner | PassOS Role |
|---|---|---|
| Customer legal and billing data | Customer Account / PassOS Finance | Platform processor/controller role per purpose |
| Organization configuration | Customer organization | Hosting, controls, audit |
| Identity and relationship data | Customer organization | Processor/service provider in typical SaaS model, subject to legal review |
| Access policy | Customer organization | Configuration and enforcement platform |
| Pass and credential data | Joint operational responsibility | Secure issuance and lifecycle |
| Scan/decision/movement | Customer operational record | Processing, integrity, storage |
| Platform security logs | PassOS | Security controller/processor role subject to legal review |
| Usage and billing meters | PassOS | Commercial record |
| Support ticket | Shared | Support processing |
| Partner records | PassOS/Partner | Contract-specific |
| Product analytics | PassOS under lawful and contractual model | Aggregated/minimized use |

## 31.2 Source-of-Truth Ownership

- Customer owns truth of who should have authority.
- PassOS owns truth of what the platform evaluated and recorded.
- Physical staff own confirmation of real movement where human confirmation is required.
- Payment provider owns settlement result.
- Hardware controller owns physical actuation telemetry.
- Integrations must preserve source attribution.

---

# 32. Legal and Commercial Actor Model

## 32.1 Actors

- PassOS Legal Entity
- Customer Legal Entity
- Billing Entity
- Tenant Owner
- Organization Owner
- Data Controller
- Data Processor
- Subprocessor
- Partner
- Reseller
- Implementation Provider
- Support Provider
- Payment Provider
- Messaging Provider
- Identity/OCR Provider
- Hardware Provider
- End User
- Access Subject

One entity may perform several roles, but roles remain explicit.

## 32.2 Responsibility Allocation

The contract and configuration must state:

- Who defines access policy
- who approves identities
- who maintains authority
- who operates scanners
- who owns devices
- who handles visitors
- who handles incidents
- who manages privacy requests
- who pays providers
- who supports users
- who controls physical barriers
- who authorizes emergency access

---

# 33. Business Event Model

## 33.1 Customer and Tenant Events

- CustomerQualified
- ProposalIssued
- ContractSigned
- TenantProvisioned
- OrganizationCreated
- OrganizationActivated
- OrganizationLimited
- OrganizationSuspended
- OrganizationTerminated
- TenantArchived

## 33.2 Catalog and Subscription Events

- PackagePublished
- PriceBookActivated
- SubscriptionActivated
- SubscriptionUpgraded
- SubscriptionDowngraded
- EntitlementGranted
- EntitlementRevoked
- CapacityExceeded
- GraceStarted
- SubscriptionSuspended
- SubscriptionRenewed
- SubscriptionExpired

## 33.3 Usage and Billing Events

- UsageRecorded
- UsageCorrected
- OverageDetected
- InvoiceIssued
- PaymentRecorded
- PaymentFailed
- CreditIssued
- InvoiceOverdue
- CollectionEscalated

## 33.4 Implementation Events

- DiscoveryCompleted
- DataAccepted
- ConfigurationApproved
- TrainingCompleted
- UATPassed
- GoLiveApproved
- GoLiveCompleted
- HypercareCompleted
- CustomerAccepted

## 33.5 Support and Success Events

- SupportCaseOpened
- CriticalIncidentDeclared
- IncidentResolved
- RootCausePublished
- HealthRiskDetected
- ExpansionQualified
- RenewalStarted
- NonRenewalReceived

## 33.6 Partner Events

- PartnerApproved
- PartnerCertified
- ReferralAccepted
- ImplementationAssigned
- PartnerSuspended
- CommissionApproved

All business events require owner, timestamp, tenant/customer scope, source, and audit correlation.

---

# 34. Business Process Architecture

## 34.1 Lead-to-Contract

```text
Target Account
→ Qualification
→ Discovery
→ Solution Blueprint
→ Package and Price
→ Security/Legal Review
→ Proposal
→ Negotiation
→ Approval
→ Signature
```

## 34.2 Contract-to-Live

```text
Contract
→ Tenant Provisioning
→ Organization Setup
→ Data Preparation
→ Configuration
→ Device/Integration Setup
→ Training
→ UAT
→ Go-Live Approval
→ Production Activation
```

## 34.3 Usage-to-Invoice

```text
Operational Event
→ Meter Validation
→ Aggregation
→ Entitlement Evaluation
→ Overage
→ Billing Line
→ Invoice
→ Payment
→ Reconciliation
```

## 34.4 Incident-to-Resolution

```text
Incident
→ Severity
→ Ownership
→ Containment
→ Customer Communication
→ Resolution
→ Reconciliation
→ Root Cause
→ Preventive Action
```

## 34.5 Renewal-to-Expansion

```text
Outcome Review
→ Health
→ Capacity Forecast
→ Module Opportunity
→ Renewal Proposal
→ Contract Change
→ Entitlement Update
→ Implementation
```

## 34.6 Termination-to-Archive

```text
Notice
→ Operational Transition
→ Export
→ Credential Closure
→ Final Billing
→ Retention
→ Archive/Delete
→ Completion
```

---

# 35. Commercial Approval Matrix

| Action | Minimum Approval |
|---|---|
| Standard quote | Sales owner |
| Standard pilot discount | Sales manager within policy |
| Nonstandard discount | Executive/finance |
| Free pilot | Executive exception |
| Custom integration | Product + architecture + commercial |
| Dedicated environment | Architecture + security + finance + executive |
| White label | Product + brand + operations + commercial |
| On-premise | Executive + architecture + security + legal |
| Extended grace | Finance + customer success |
| Commercial suspension | Finance + customer success + operations |
| Security suspension | Security authority |
| Contract liability change | Legal + executive |
| Data residency exception | Legal + security + architecture |
| Unsafe configuration exception | Not permitted without formal product/security decision |

---

# 36. Customer Configuration Governance

## 36.1 Configuration Classes

- Standard safe configuration
- advanced configuration
- security-sensitive configuration
- legal/privacy-sensitive configuration
- enterprise-controlled configuration
- platform-only configuration

## 36.2 Approval Levels

| Class | Approver |
|---|---|
| Standard | Organization admin |
| Advanced | Tenant owner or designated admin |
| Security-sensitive | Security admin + second approval |
| Privacy-sensitive | Privacy/data admin |
| Enterprise-controlled | PassOS + customer |
| Platform-only | PassOS platform operator |

## 36.3 Configuration Change Process

```text
Draft
→ Validate
→ Simulate
→ Review
→ Approve
→ Schedule
→ Publish
→ Monitor
→ Roll Back if Needed
```

## 36.4 Commercial Connection

A configuration may require:

- Package entitlement
- capacity
- integration add-on
- professional service
- legal approval
- training

---

# 37. Business Continuity and Commercial Responsibility

## 37.1 Continuity Principles

- Customer retains physical-security responsibility.
- PassOS provides technology continuity according to contracted level.
- Offline mode is not a substitute for business continuity planning.
- Customer requires emergency manual procedure.
- PassOS provides status and incident communication.
- Dedicated support and redundancy are priced capabilities.

## 37.2 Customer Continuity Inputs

- Emergency contacts
- fallback method
- paper/manual policy
- supervisor authority
- local device inventory
- network alternatives
- evacuation procedure
- physical lock/barrier procedure

## 37.3 PassOS Continuity Inputs

- Backup
- failover
- monitoring
- incident response
- restoration
- release rollback
- credential validation continuity
- support escalation

---

# 38. Financial and Unit Economics Architecture

## 38.1 Customer-Level Economic Record

For each Customer Account track:

- Contracted revenue
- recurring revenue
- setup revenue
- usage revenue
- partner share
- payment cost
- messaging cost
- cloud allocation
- implementation hours
- support hours
- hardware cost
- sales cost
- gross margin
- contribution margin

## 38.2 Implementation Cost Categories

- Discovery
- data cleaning
- configuration
- integration
- training
- travel
- go-live support
- hypercare
- custom requests
- support debt

## 38.3 Commercial Health

```text
Customer Contribution =
Recognized Revenue
− Direct Variable Cost
− Direct Support Cost
− Implementation Amortization
− Partner Share
```

## 38.4 Economic Guardrails

**Proposal**

- No contract with unbounded implementation scope.
- No unlimited messaging.
- No unlimited custom reports.
- No permanent discount without approval.
- No white-label release without maintenance fee.
- No dedicated environment below minimum contract value.
- No hardware warranty assumed without explicit agreement.
- No support SLA beyond purchased tier.

Exact thresholds belong to finance planning.

---

# 39. Business Architecture Risks

| ID | Risk | Response |
|---|---|---|
| BA-RSK-001 | Tenant and organization concepts are confused | Canonical hierarchy and training |
| BA-RSK-002 | Customer creates multiple tenants unnecessarily | Default one-tenant policy |
| BA-RSK-003 | Entitlement and permission are conflated | Separate evaluation model |
| BA-RSK-004 | Nonpayment creates unsafe access interruption | Layered suspension model |
| BA-RSK-005 | Usage billing is disputed | Traceable meters and corrections |
| BA-RSK-006 | White label fragments product | Tiered white-label model |
| BA-RSK-007 | Partner gains excessive access | Delegated scoped partner roles |
| BA-RSK-008 | Pilot becomes custom project | Fixed milestones and conversion |
| BA-RSK-009 | Data export is incomplete | Export contract and acceptance |
| BA-RSK-010 | Customer policy ownership is unclear | Contract responsibility matrix |
| BA-RSK-011 | Subscription changes break operations | Scheduled entitlement changes |
| BA-RSK-012 | Package model becomes too complex | Simple packages with add-ons |
| BA-RSK-013 | Overages feel unfair | Clear meter definitions |
| BA-RSK-014 | Support cost destroys margin | Tiered support and measured effort |
| BA-RSK-015 | Dedicated deployments slow releases | Enterprise gating and premium pricing |
| BA-RSK-016 | Multi-organization reporting leaks data | Explicit reporting scope |
| BA-RSK-017 | Customer source data is stale | Data owner and attestation |
| BA-RSK-018 | Billing provider outage affects access | Separate billing and access state |
| BA-RSK-019 | Partner misrepresents PassOS | Certification and approved claims |
| BA-RSK-020 | Offboarding leaves active credentials | Formal closure checklist |

---

# 40. Business Architecture Decisions

| ID | Decision | Classification | Status |
|---|---|---|---|
| BA-DEC-001 | Tenant Account is the primary security, data, subscription, and commercial boundary | Locked | Active |
| BA-DEC-002 | Organization is an operating entity inside a tenant | Locked | Active |
| BA-DEC-003 | Site is the physical operating boundary | Locked | Active |
| BA-DEC-004 | Customer Account may contain one or more tenants | Locked | Active |
| BA-DEC-005 | Default SMB/mid-market structure is one customer, one tenant | Locked | Active |
| BA-DEC-006 | Entitlement, permission, and authority remain separate | Locked | Active |
| BA-DEC-007 | Product catalog uses product, module, feature, package, add-on, service, usage, and capacity objects | Locked | Active |
| BA-DEC-008 | Subscription is line-based under a contract | Locked | Active |
| BA-DEC-009 | Packages are server-enforced through entitlements | Locked | Active |
| BA-DEC-010 | Usage events are traceable and correctable, not silently rewritten | Locked | Active |
| BA-DEC-011 | Billing and access policy remain separate | Locked | Active |
| BA-DEC-012 | Commercial suspension uses staged operationally safe states | Locked | Active |
| BA-DEC-013 | White label uses one codebase and tiered branding depth | Locked | Active |
| BA-DEC-014 | Dedicated binaries/environments are enterprise-controlled | Locked | Active |
| BA-DEC-015 | Paid implementation is a first-class product/service domain | Locked | Active |
| BA-DEC-016 | Pilot is fixed-term, paid, measurable, and convertible | Locked | Active |
| BA-DEC-017 | Customer lifecycle includes discovery through offboarding | Locked | Active |
| BA-DEC-018 | Customer export and credential closure are mandatory offboarding capabilities | Locked | Active |
| BA-DEC-019 | Partners use scoped delegated access | Locked | Active |
| BA-DEC-020 | Customer retains ownership of access policy and physical-security procedure | Locked | Active |
| BA-DEC-021 | Subscription may be scoped by tenant, organization, site, module, and season | Locked | Active |
| BA-DEC-022 | Usage billing excludes invalid duplicate and platform-caused retry events according to meter policy | Proposal | Validate |
| BA-DEC-023 | Annual-in-advance subscription is preferred | Proposal | Validate |
| BA-DEC-024 | Monthly usage billing is preferred | Proposal | Validate |
| BA-DEC-025 | Multi-region and on-premise are deferred | Locked roadmap | Active |

---

# 41. Terminology Updates

## 41.1 Refined Terminology

The Phase 0 term “Organization” previously allowed tenant or governed client entity.

**Superseded / Refined**

Phase 3 locks:

- **Customer Account:** Commercial purchasing relationship
- **Tenant Account:** Primary technical, security, data, and subscription boundary
- **Organization:** Operating entity inside a tenant
- **Site:** Physical place
- **Access Point:** Controlled checkpoint

This refinement does not change the platform’s multi-tenant principle. It clarifies implementation and commercial boundaries.

## 41.2 Disallowed Ambiguities

Do not use:

- “Client” when Customer Account, Tenant, or Organization is meant
- “Plan” when Package or Subscription is meant
- “User limit” when active identity, account, operator, or visitor volume is meant
- “Access” when entitlement, permission, authority, decision, or movement is meant
- “White label” without a defined level
- “Suspended” without stating subscription, organization, account, pass, or device

---

# 42. Requirements Traceability

| Business Architecture Decision | Downstream Requirement |
|---|---|
| BA-DEC-001 | All tenant-owned data requires tenant scope |
| BA-DEC-002 | Domain model must support multiple organizations per tenant |
| BA-DEC-003 | Site and access point are independent entities |
| BA-DEC-006 | Authorization engine evaluates entitlement, permission, and authority |
| BA-DEC-007 | Catalog schema must support packages and add-ons |
| BA-DEC-008 | Subscription data model requires line items |
| BA-DEC-009 | API must enforce package entitlements |
| BA-DEC-010 | Usage ledger must be append-oriented |
| BA-DEC-011 | Payment failure cannot directly deny access |
| BA-DEC-012 | Subscription and organization states require staged limitation |
| BA-DEC-013 | UI theme system must support controlled white label |
| BA-DEC-015 | PRD must include onboarding and implementation surfaces |
| BA-DEC-016 | Pilot reporting and conversion workflow required |
| BA-DEC-018 | Data export and tenant offboarding required |
| BA-DEC-019 | Partner role and delegated scope required |
| BA-DEC-020 | Policy ownership and acknowledgment required |
| BA-DEC-021 | Entitlements require scoped applicability |
| BA-DEC-025 | Technical architecture should not require on-premise for MVP |

---

# 43. Business Rules

1. Every production organization belongs to one Tenant Account.
2. Every Tenant Account belongs to one Customer Account.
3. A Customer Account may own several Tenant Accounts only when justified.
4. Every subscription belongs to a contract and billing account.
5. Every sellable capability exists in the Product Catalog.
6. Every package resolves into machine-enforceable entitlements.
7. Entitlement does not grant user permission.
8. Permission does not create authority outside scope.
9. Every usage charge traces to validated usage events.
10. Every commercial exception has owner, reason, start, end, and approval.
11. Nonpayment cannot silently disable safety-critical access.
12. Payment state cannot bypass access policy.
13. Every pilot is time-bound and measurable.
14. Every production launch requires readiness approval.
15. Every customer has a named executive sponsor and operational owner.
16. Every organization has an explicit data owner and access-policy owner.
17. Every support session is scoped and audited.
18. Every partner receives only delegated customer access.
19. White label never creates a private core codebase.
20. Offboarding includes export, credential closure, retention, and completion evidence.
21. No organization may remain permanently in grace or limited state.
22. Subscription changes are scheduled and auditable.
23. Meter definitions are versioned.
24. An issued invoice is corrected through adjustment, not silent rewriting.
25. Active data is not deleted solely because a subscription ends.
26. Legal retention and deletion rules survive commercial termination.
27. A dedicated environment is a priced enterprise capability.
28. A custom integration includes implementation and maintenance responsibility.
29. Customer-configured unsafe access policy may be blocked by PassOS minimum controls.
30. Physical gate and emergency procedure ownership remains explicit.

---

# 44. Technical Notes

- Tenant IDs must be immutable.
- Entitlement checks require low-latency caching with authoritative server state.
- Subscription state changes should emit domain events.
- Usage metering must be idempotent.
- Billing integration must tolerate retries.
- Catalog and price books require versioning.
- Package changes must not mutate historical invoices.
- White-label settings require versioning and preview.
- Cross-tenant platform support requires privileged session controls.
- Multi-organization reporting requires scoped query enforcement.
- Tenant archival must preserve referential integrity.
- Commercial data and operational access data may use separate bounded contexts.
- Payment provider integration should not make payment provider the source of access truth.
- Dedicated environment configuration must remain compatible with the shared product release model.

---

# 45. UX Considerations

Business architecture creates user experiences for:

- Customer onboarding
- tenant provisioning
- organization creation
- package comparison
- subscription and usage
- billing
- capacity warning
- upgrade
- support
- implementation progress
- partner administration
- white-label preview
- suspension warning
- offboarding export

Required UX principles:

- Clearly distinguish subscription restriction from access-policy denial.
- Show which limit has been reached.
- Show inherited versus overridden configuration.
- Prevent surprise overage.
- Show implementation blockers.
- Make support access visible.
- Make white-label limitations explicit.
- Explain grace and suspension dates.
- Do not expose commercial information to guards or visitors.
- Billing administrators should not automatically receive identity or movement access.

---

# 46. Security Considerations

- Tenant and customer hierarchy must not weaken isolation.
- Billing admins require separate permissions.
- Price and discount changes are privileged.
- Partner access is time-bound and scoped.
- White-label domains require verification.
- Email domains require authentication.
- Support impersonation must be controlled.
- Export requires step-up authentication.
- Dedicated environment access requires separate operational policy.
- Entitlement cache failure must fail safely.
- Commercial administrators cannot alter access audit.
- Subscription suspension cannot become an unauthorized bypass.
- Catalog and price-book changes require audit.
- Usage corrections require reason and approval.
- API keys belong to tenant and organization scope.
- Termination must revoke credentials and integration secrets.

---

# 47. Testing Notes

Required business-architecture tests:

- One customer with one tenant
- One customer with multiple tenants
- One tenant with multiple organizations
- Portfolio inheritance
- Organization override
- Entitlement on/off
- Capacity warning
- capacity blocking
- overage
- grace
- staged suspension
- subscription renewal
- downgrade
- module removal
- seasonal entitlement
- partner-managed tenant
- white-label theme
- custom domain
- support access
- cross-tenant isolation
- usage deduplication
- usage correction
- invoice traceability
- payment failure without unsafe access shutdown
- pilot conversion
- organization termination
- data export
- credential closure
- reactivation
- dedicated-environment entitlement

---

# 48. Future Considerations

**Future Enhancement**

- Self-service tenant purchasing
- Automated tax engine
- marketplace billing
- usage-based real-time pricing
- partner commission automation
- multi-currency consolidated billing
- country-specific price books
- reseller hierarchy
- customer credits wallet
- device rental subscription
- managed security operations
- on-premise licensing
- federated cross-tenant access
- franchise model
- template marketplace
- product-led trial
- embedded insurance or guarantee services
- advanced revenue recognition automation

---

# 49. Phase 3 Exit Criteria

Phase 3 is complete because:

- Tenant and organization boundaries are defined.
- Customer and tenant hierarchy is locked.
- Organization lifecycle is defined.
- Product catalog structure is established.
- Initial module catalog is defined.
- Package structure is established.
- Entitlement model is defined.
- Usage metering is defined.
- Subscription model and states are defined.
- Contract architecture is defined.
- Billing components and states are defined.
- Revenue streams are mapped.
- Customer lifecycle is complete.
- Pilot business architecture is complete.
- Implementation and support models are complete.
- Customer success and renewal models are complete.
- Commercial suspension and offboarding are defined.
- White-label levels are defined.
- Partner model is defined.
- Data and responsibility boundaries are defined.
- Business events are defined.
- Approval matrix and governance are defined.
- Downstream traceability is established.

---

# 50. Phase 4 Input Contract

Phase 4 Domain Model must convert the business architecture into:

- Core entities
- entity definitions
- identities
- relationships
- aggregates
- ownership
- tenant scope
- organization scope
- lifecycle state machines
- invariants
- domain events
- value objects
- entity identifiers
- temporal validity
- pass and credential model
- access-policy model
- scan, decision, movement, and occupancy model
- subscription and entitlement entities
- configuration ownership
- audit ownership
- customer, tenant, organization, site, and access-point relationships
- payment and billing separation
- partner and support access model

Phase 4 must preserve:

- Customer Account ≠ Tenant Account
- Tenant Account ≠ Organization
- Organization ≠ Site
- Entitlement ≠ Permission
- Permission ≠ Authority
- Pass ≠ QR Credential
- Scan ≠ Decision
- Decision ≠ Movement
- Payment ≠ Access Decision
- Commercial Suspension ≠ Uncontrolled Physical Lockout

---

# 51. Change Log

| Version | Date | Change | Author |
|---|---|---|---|
| 1.0 | 2026-07-13 | Created PassOS Business Architecture and refined customer, tenant, organization, package, entitlement, billing, implementation, white-label, partner, and lifecycle models | PassOS Product Brain |

---

# 52. Version History

| Version | Status | Phase | Notes |
|---|---|---|---|
| 1.0 | Active Business Architecture Baseline | Phase 3 | Governs Domain Model, PRD, configuration, technical architecture, billing, operations, and commercial implementation |

---

# 53. Final Business Architecture Baseline

**Locked Decision**

PassOS operates as one multi-tenant access platform.

A purchasing legal entity is represented by a Customer Account. The technical, security, subscription, and data-isolation boundary is the Tenant Account. Each tenant contains one or more operational Organizations. Organizations operate Sites, Zones, and Access Points.

Customers purchase Packages, Modules, Add-Ons, Capacity, Usage, Implementation, Support, Integrations, and optional White-Label or Dedicated capabilities. These purchases become server-enforced Entitlements. Entitlements never replace user permission or scoped authority.

PassOS uses a paid, fixed, measurable pilot model. Production customers move through structured discovery, onboarding, configuration, UAT, go-live, hypercare, adoption, expansion, renewal, and controlled offboarding.

Billing state and access policy remain separate. Commercial suspension follows a staged, visible, and operationally safe process. No payment failure may silently cause an unsafe physical-access outcome.

White label changes presentation, terminology, domains, and approved communication identity while preserving one codebase, one product core, and one security baseline.

Partners operate only through delegated, scoped, audited access.

Every customer retains responsibility for its access policy, source data, physical-security procedures, and authorized operators. PassOS provides the secure platform, decision engine, configuration, evidence, and implementation system.

The business architecture is now sufficiently defined for Phase 4 — Domain Model.
