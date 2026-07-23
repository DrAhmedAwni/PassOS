# PassOS Project Brain — Phase 1 Research and Evidence Pack

**Document ID:** PASSOS-PB-01  
**Document Type:** Market, User, Business, Technical, Security, Regulatory, Commercial, and Implementation Research  
**Version:** 1.0  
**Status:** Desk Research Baseline Complete; Field Validation Required  
**Owner:** Ahmed / PassOS Product Brain  
**Created:** 2026-07-13  
**Last Updated Phase:** Phase 1 — Research  
**Depends On:** PASSOS-PB-00 Phase 0 Project Audit and Canonical Baseline  
**Market Context:** Egypt-first, MENA-ready, globally configurable  
**Confidentiality:** Internal Product and Implementation Source of Truth  

---

# 0. Classification and Evidence Rules

## 0.1 Decision Classification

| Classification | Meaning |
|---|---|
| **Locked Decision** | Approved or inherited from the governing PassOS baseline |
| **Research-Based** | Supported by identified evidence |
| **Assumption** | Working belief awaiting validation |
| **Proposal** | Recommended direction requiring approval |
| **Future Enhancement** | Intentionally deferred capability |
| **Superseded** | Historical direction replaced by a documented decision |

## 0.2 Evidence Grades

| Grade | Source Type | Use |
|---|---|---|
| **A** | Official law, regulator, government statistics, international standards body, formal technical standard | May support mandatory requirements and high-confidence findings |
| **B** | First-party product documentation, pricing, customer case study, or implementation documentation | May support competitor capability and commercial-pattern findings; marketing claims remain qualified |
| **C** | Reputable legal analysis, established research organization, or credible news reporting | May support interpretation, implementation timing, and failure patterns; verify material legal conclusions |
| **D** | Vendor marketing article, unverified market claim, directory, or low-transparency source | Directional only; never sufficient for a locked decision |

## 0.3 Research Limitation

No PassOS-specific customer interviews, site observations, connectivity tests, scanner benchmarks, willingness-to-pay interviews, or production pilots were available for this version.

Therefore:

- Desk research is complete enough to guide Product Strategy.
- Market demand and workflow conclusions remain provisional until field research.
- No vendor marketing claim is treated as independently verified.
- No legal interpretation replaces advice from qualified Egyptian counsel.
- No cryptographic option is approved for production until threat modeling, prototyping, and security review.

---

# 1. Purpose

This document establishes the evidence base for PassOS Product Strategy, Business Architecture, Domain Modeling, PRD development, configuration design, technical architecture, security, pricing, rollout, and implementation.

The research answers:

1. Is there a credible Egypt-first need for PassOS?
2. Which initial market wedge best proves and sells the platform?
3. What does the current competitive landscape already provide?
4. Where can PassOS be meaningfully different?
5. Which workflows must be validated with real users?
6. Which QR, offline, identity, authorization, and device approaches are technically credible?
7. Which Egyptian privacy and regulatory requirements must be designed into the product now?
8. What pricing and commercial structures are common?
9. What adoption and implementation failures must PassOS avoid?
10. Which findings can proceed into Phase 2 and which remain assumptions?

---

# 2. Research Judgment

## 2.1 Product Feasibility

**Research-Based — High Confidence**

PassOS is technically feasible as a software-first, multi-tenant access platform using ordinary smartphones for scanning and digital passes for presentation.

Existing products and deployments already demonstrate:

- QR visitor invitations in Egyptian compounds
- QR visitor access at Marassi in Egypt
- Egyptian visitor-management systems with ID recognition, cloud/on-premise options, APIs, and gate integration
- Global visitor-management SaaS priced by location
- Cloud access-control platforms issuing QR credentials without requiring a visitor account
- Event access platforms scanning unique digital tickets
- Membership and facility systems using dynamic QR credentials

The opportunity is not to prove that QR access can work. The opportunity is to build a safer, more configurable, better-governed operating system that connects identities, relationships, authority, policies, passes, credentials, decisions, movements, audit, and commercial entitlements.

## 2.2 Market Feasibility

**Research-Based + Assumption — Medium Confidence**

Egypt has strong digital-enablement signals:

- The Central Bank of Egypt reported financial inclusion of 77.6% by the end of 2025, representing 54.7 million citizens aged 15+ with active transactional accounts.
- ITU data reports that 74.6% of individuals in Egypt used the internet in 2024.
- NTRA reported 46.3 million active mobile wallets and 718 million wallet transactions in Q2 2025.
- Egyptian compounds and enterprise visitor systems already use QR invitations, digital visitor workflows, and access-control integrations.

These signals support digital delivery, payment integration, mobile communication, and accountless pass presentation. They do not prove that every guard, visitor, resident, contractor, or rural site has reliable connectivity or smartphone capability.

## 2.3 Commercial Feasibility

**Research-Based + Proposal — Medium Confidence**

Global visitor-management benchmarks range from low-cost self-service SaaS near USD 30 per location per month to enterprise location pricing above USD 300 per month, with larger deployments using custom quotes. Egyptian enterprise providers commonly combine software, ID-reading hardware, implementation, integration, and support through custom quotation.

This supports a PassOS model combining:

- One-time discovery, configuration, migration, training, and go-live fees
- Recurring platform subscription
- Site/access-point/device or capacity tiers
- Usage packs for messages, active identities, issued passes, or scans
- Paid modules
- Hardware and integration services
- White-label fees
- Enterprise support and SLA fees

Final Egyptian prices cannot be set from global list prices alone.

## 2.4 Regulatory Feasibility

**Research-Based — High Confidence on Direction; Legal Review Required**

Egypt’s Personal Data Protection Law No. 151 of 2020 applies to electronically processed personal data. Executive Regulations were issued in 2025, and legal analyses identify a transition toward full compliance by 31 October 2026.

PassOS will process data that can include names, phone numbers, photos, identity references, vehicle information, relationships, movement histories, access decisions, incidents, watch restrictions, children’s information, and device/operator records.

Privacy, licensing, controller/processor roles, DPO responsibilities, consent or other lawful grounds, data-subject rights, retention, breach management, cross-border transfer, children’s data, sensitive data, and direct marketing must be treated as product architecture—not as documents added after development.

## 2.5 Recommended Launch Direction

**Proposal — Strong**

Use a three-stage launch path:

1. **Technical proving environment:** controlled event or internal facility check-in
2. **Commercial beachhead:** residential compound/community visitor access
3. **First reusable expansion:** beach, resort, or bookable-facility day access

Then expand into:

- Resident and family credentials
- Staff/vendor/contractor access
- Vehicles and parking
- Memberships
- Events and sessions
- Enterprise visitor and contractor workflows
- Hardware-controlled gates and doors

The external market message should remain focused during launch even though the product model remains universal.

---

# 3. Egypt Market Evidence

## 3.1 Digital Readiness

### Finding MKT-001

**Research-Based — Grade A — High Confidence**

Egypt has a large digitally reachable population, but not universal connectivity.

Evidence:

- ITU reports 74.6% of individuals in Egypt used the internet in 2024.
- NTRA continues to measure meaningful differences in user satisfaction and mobile internet quality among operators.
- NTRA reported continued network expansion, including approval of 685 new coverage sites in Q1 2025.

Product implication:

- Mobile and web delivery are viable.
- SMS, WhatsApp, email, push, printable passes, and guard-assisted lookup should coexist.
- Offline and degraded-network workflows are required for operational resilience.
- “Mobile-first” must not become “mobile-only.”

### Finding MKT-002

**Research-Based — Grade A — High Confidence**

Digital payment readiness is substantial.

Evidence:

- CBE reported 77.6% financial inclusion at end-2025.
- NTRA reported 46.3 million active mobile wallets and EGP 943.4 billion in Q2 2025 transaction value.

Product implication:

- Paid passes, bookings, subscriptions, and deposits are commercially plausible.
- Payment must be implemented through regulated providers.
- Cash, bank transfer, proof-of-payment, mobile wallet, card, and provider-hosted checkout may all remain relevant.
- Payment status and access entitlement must be separate objects; a payment-provider callback must not directly bypass policy evaluation.

## 3.2 Existing Egypt Access Behavior

### Finding MKT-003

**Research-Based — Grade B — Medium/High Confidence**

QR visitor invitations are already recognizable in Egyptian gated-community workflows.

Evidence:

- GO+ describes residents sending guest invitations that produce QR codes delivered through an app or email for gate scanning.
- Mulak’s application listing describes time-bounded visitor QR invitations and self-entry QR codes.
- Nedap documents an Emaar Marassi deployment where residents share QR codes with guests and readers support QR, BLE, and NFC.

Product implication:

- PassOS cannot differentiate by “sending a QR invitation.”
- Differentiation must be in policy depth, identity and relationship governance, security tiers, offline controls, multi-site configuration, operator accountability, incident handling, audit, reporting, reusable modules, and implementation discipline.

### Finding MKT-004

**Research-Based — Grade B — Medium Confidence**

Egyptian enterprise visitor-management competitors already offer national-ID OCR, passports, watchlists, access-control integration, cloud/on-premise deployment, APIs, reports, and hardware.

Product implication:

- Enterprise visitor management is not an uncontested initial wedge.
- PassOS should not make mandatory National ID OCR its defining feature.
- PassOS can integrate OCR where justified while differentiating through universal access orchestration and data minimization.
- Enterprise sales will require security evidence, implementation capability, support, and integration maturity.

## 3.3 Observed Operational Problems

The following are **research-informed hypotheses**, not completed PassOS interviews.

| Problem Hypothesis | Likely Affected Users | PassOS Implication | Validation Priority |
|---|---|---|---|
| Paper lists and WhatsApp screenshots become outdated | Guards, residents, admins | Live pass status, revocation, lookup, audit | Critical |
| Guards cannot tell whether a screenshot is valid | Guards, visitors | Dynamic or server-validated credentials, duplicate detection | Critical |
| Gate decisions differ by guard | Security supervisors | Reason-coded policy engine and escalation | Critical |
| Resident/owner/tenant authority data is stale | Compounds | Expiry, attestation, relationship lifecycle, bulk reconciliation | Critical |
| Visitor approvals are slow or informal | Residents, hosts, guards | Self-service invitation with policy-driven approval | Critical |
| Connectivity varies at gates | Guards, operations | Risk-tier offline mode and degraded workflows | Critical |
| Exit is not recorded consistently | Operations, emergency teams | Movement confirmation and occupancy reconciliation | High |
| Multiple vendors create disconnected systems | IT, admins | APIs, import/export, modular integration | High |
| Every client requests different terminology and rules | Sales, implementation | Configuration schemas and template library | Critical |
| Staff override decisions without accountability | Security management | Step-up authorization, reason, limits, alerts, audit | Critical |
| Visitor data is collected indefinitely | Legal, security, visitors | Purpose and retention policy by data class | Critical |
| Scanner UI is hard to use in sunlight/noise | Guards | High-contrast field mode, audio/haptic feedback, testing | Critical |
| Temporary workers and vendors remain active too long | Operations | Sponsor, start/end dates, document expiry, access review | High |
| Payment and access status are confused | Beaches, facilities, events | Payment state separate from entitlement and decision | High |
| Management reports raw scans as attendance | Executives | Separate scan, decision, movement, and occupancy metrics | Critical |

---

# 4. Competitor and Alternative Landscape

## 4.1 Competitor Categories

### Category A — Egyptian Enterprise Visitor Management

Representative evidence:

- SignMe: Egyptian ID/passport OCR, visitor records, watchlists, gate integration, cloud/on-premise, API, hardware, enterprise positioning
- ZKTeco Egypt: self-service visitor registration, pre-registration, QR generation, kiosk and access-control integration

Strengths:

- Local hardware familiarity
- Enterprise and government orientation
- National ID workflow
- On-premise options
- Integration experience
- Arabic support and local service claims

Weakness/opportunity for PassOS:

- Often visitor-centric rather than universal identity/pass/authority operating systems
- May lead with ID collection rather than minimum-data access
- Hardware- and implementation-heavy
- Public pricing is limited
- Cross-vertical configuration depth is not always visible

### Category B — Egyptian Compound and Community Platforms

Representative evidence:

- GO+
- Mulak
- Community/access implementations using Nedap and similar hardware

Strengths:

- Resident workflow fit
- Visitor invitations
- Community/facility context
- Local domain familiarity
- Potential hardware integration

Weakness/opportunity for PassOS:

- May be bundled into broader property/community software
- May not expose sophisticated authority, token security, audit, or cross-industry reuse
- Potentially closed to independent deployment across multiple client types

### Category C — Global Visitor-Management SaaS

Representative evidence:

- Envoy
- Sine
- Vizito
- SwipedOn / Sign In App

Common capabilities:

- Pre-registration
- Kiosk or mobile check-in
- Host notifications
- Badges
- Multi-location management
- Agreements and questionnaires
- Watchlists
- Emergency lists
- Integrations
- SSO at higher tiers
- Location-based subscription pricing

Strengths:

- Mature UX
- Clear deployment playbooks
- Enterprise integrations
- Pricing patterns
- Compliance positioning

Weakness/opportunity for PassOS:

- Workplace/office bias
- Location-based pricing may be expensive for high-site emerging-market deployments
- Arabic, Egypt-specific relationships, compounds, beaches, seasonal communities, and cash/proof workflows may be weaker
- Some are check-in systems rather than access operating systems

### Category D — Cloud Physical Access Control

Representative evidence:

- Kisi

Capabilities:

- Door-access control
- QR and access links
- App-free visitor credentials
- Digital credentials
- Hardware terminals/readers
- bookings
- mobile credentials
- visitor workflows

Strengths:

- Strong convergence of software credentials and physical hardware
- Mature door-access model
- Modern cloud platform

Weakness/opportunity for PassOS:

- Hardware ecosystem and market economics may not fit every Egyptian site
- PassOS can initially remain hardware-neutral while creating integration contracts
- PassOS must not claim physical-security parity before certified hardware integration and testing

### Category E — Event Access and Ticketing

Representative evidence:

- Weezevent/WeezAccess
- Ticketing and scanner platforms
- Dedicated mobile ticket scanner applications

Strengths:

- Fast check-in
- High-volume event operations
- duplicate-ticket detection
- ticketing integration
- scanner fleet workflows
- clear green/red decisions

Weakness/opportunity for PassOS:

- Event-specific identity and commercial models
- Limited persistent relationship/authority model
- Risk that PassOS becomes perceived as ticketing software

### Category F — Hardware-Centric Access Vendors

Representative evidence:

- Nedap
- ZKTeco
- QR/BLE/NFC reader vendors
- turnstile, barrier, door-controller integrators

Strengths:

- Physical access reliability
- readers, gates, barriers, vehicle credentials
- established integration and site deployment

Weakness/opportunity for PassOS:

- Hardware procurement and maintenance complexity
- Vendor lock-in
- Software UX and multi-tenant configuration may be secondary
- PassOS can orchestrate policies and credentials across hardware through adapters

## 4.2 Pricing Signals

| Provider / Category | Public Signal | Interpretation |
|---|---|---|
| Vizito | Starts around USD/EUR 29.95 per location/month | Low-friction SaaS floor |
| Sine | Public tiers from approximately USD 69 to USD 209 per site/month, billed annually | Mid-market site pricing |
| Envoy Visitors | Free basic; Premium around USD 362 per location/month billed annually; enterprise custom | Enterprise location pricing |
| SignMe Egypt | Custom bundled quote; API credits; hardware and software separately or bundled | Local enterprise and solution pricing |
| Hardware access vendors | Custom quote | Installation, readers, controllers, gates, and support dominate |

**Research-Based conclusion:**

There is no single market price. Pricing varies with:

- Site count
- Visitor/check-in volume
- Active identities
- Devices/readers
- integrations
- SSO
- data hosting
- support and SLA
- ID scanning/OCR
- badge printing
- hardware
- white label
- implementation and migration

**Proposal:**

PassOS should use a hybrid package structure:

```text
Platform Subscription
+ Organization/Site Capacity
+ Enabled Modules
+ Included Active Identities and Scan Volume
+ Messaging/Payment Usage
+ Scanner Device or Access-Point Capacity
+ Implementation and Training
+ Integration Add-ons
+ White-Label Add-on
+ Enterprise Support/SLA
```

Avoid a pure per-user model because many visitors are temporary and accountless.

## 4.3 Defensible Differentiation

**Proposal**

PassOS differentiation should be:

1. **Universal access model:** one platform for visitors, residents, members, staff, contractors, vehicles, events, facilities, and future use cases
2. **Authority-aware access:** roles do not automatically equal authority
3. **Pass/credential separation:** secure token rotation and multiple presentation channels
4. **Decision/movement separation:** operational and occupancy truth
5. **Configuration engine:** versioned templates rather than client-specific forks
6. **Risk-tier offline architecture:** not uncontrolled offline acceptance
7. **Egypt/MENA operational fit:** Arabic, RTL, accountless access, variable connectivity, WhatsApp/SMS, proof-of-payment, seasonal sites
8. **Hardware neutrality:** smartphone-first, integration-ready
9. **Privacy by configuration:** minimum-data workflows and retention by purpose
10. **Implementation system:** discovery, mapping, migration, training, go-live, support, and governance as a repeatable product

“More features” is not a defensible difference.

---

# 5. Launch-Wedge Analysis

Scoring: 1 = weak, 5 = strong. Scores are structured judgment and must be validated through customer discovery.

| Candidate | Pain Frequency | Fast Pilot | Recurring Revenue | Demonstrates Universal Model | Competition Intensity | Integration Simplicity | Total / 30 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Residential compound visitor access | 5 | 3 | 5 | 5 | 3 | 3 | 24 |
| Beach/resort day access | 4 | 4 | 4 | 5 | 3 | 3 | 23 |
| Event check-in | 4 | 5 | 2 | 3 | 2 | 5 | 21 |
| Enterprise visitor management | 5 | 3 | 5 | 4 | 2 | 3 | 22 |
| Staff/contractor access | 5 | 2 | 5 | 5 | 3 | 2 | 22 |
| Club/gym membership | 5 | 4 | 5 | 4 | 2 | 3 | 23 |
| Parking/vehicle access | 5 | 2 | 5 | 5 | 3 | 1 | 21 |

“Competition Intensity” is scored higher when the landscape is more favorable.

## 5.1 Recommended Commercial Beachhead

**Proposal**

Residential compounds and communities, beginning with visitor access.

Why:

- Recurring daily workflow rather than one-off events
- Natural identity and relationship model: owner, tenant, resident, family, host, visitor, guard, supervisor
- Demonstrates authority, location, zone, access point, invitation, pass, scan, decision, movement, incident, and audit
- Supports later facilities, beach, parking, staff, vendor, and contractor modules
- Strong Egypt relevance
- Existing market proof that buyers and residents understand QR invitations

Risks:

- Long sales and approval cycles
- Integration with existing compound apps and gate hardware
- Poor source data
- Guard change management
- high operational reliability expectations
- local competitors and integrators

## 5.2 Recommended Technical Proving Environment

**Proposal**

Controlled event, office, or internal facility.

Purpose:

- Validate scanner performance
- Validate multi-device duplicate handling
- Validate pass delivery
- Measure scan and decision latency
- Test queue behavior
- Train operators
- test incident and fallback workflows
- collect field evidence quickly

This proving environment is not the final product category.

## 5.3 Recommended First Expansion

**Proposal**

Beach, resort, or bookable-facility day access.

Why:

- Reuses compound identity and relationship data
- Adds family/group size, capacity, booking, payment, and time slots
- Validates reusable facility and commercial modules
- High Egypt seasonal relevance
- Avoids immediate full vehicle/barrier complexity

---

# 6. User Research Program

## 6.1 Required Research Segments

| Segment | Minimum Target | Core Questions |
|---|---:|---|
| Compound general managers | 5 | Purchase trigger, security risk, budget, implementation |
| Security managers/supervisors | 5 | Policy, overrides, incidents, reporting |
| Guards/scanner operators | 12 across shifts | Field workflow, device, language, network, escalation |
| Residents/owners/tenants | 15 | Invitation, trust, account friction, family/delegation |
| Visitors | 12 | Pass receipt, consent, arrival, failure recovery |
| Facility/beach operations | 5 | Capacity, payment, groups, seasonality |
| Event organizers | 5 | Volume, queue, fraud, devices, staffing |
| IT/security administrators | 5 | SSO, APIs, hosting, audit, data ownership |
| Legal/privacy stakeholders | 3 | lawful processing, retention, controller/processor roles |
| Finance/procurement | 5 | pricing unit, contract, approvals, ROI |
| Vendors/contractors | 8 | documents, expiry, sponsor, repeated access |
| Customer support staff | 5 | common failures, evidence, escalation |

## 6.2 Interview Rules

**Locked Research Method**

- Do not pitch PassOS before documenting the current workflow.
- Ask for the last real incident, not general opinions.
- Record exact steps, people, channels, systems, documents, delays, and workarounds.
- Separate buyer, administrator, operator, host, and access subject.
- Ask what happens when the internet, device, QR, identity, approval, or gate fails.
- Ask who is accountable for an incorrect entry or denial.
- Ask which information is truly needed and why.
- Ask who updates resident, employee, contractor, and blacklist data.
- Ask what reports are trusted today.
- Ask what would block adoption even if the software were free.
- Ask the price of the current problem, not only software budget.

## 6.3 Core Interview Guide

### Current Workflow

1. Describe the last visitor from invitation to exit.
2. Who created or approved the visit?
3. What information was collected?
4. Where was it stored?
5. What did the visitor receive?
6. What did the guard see?
7. How was entry recorded?
8. How was exit recorded?
9. What happened when something failed?
10. Which step created the longest delay?

### Authority and Risk

1. Who may invite?
2. Can a tenant invite as an owner can?
3. Can family members invite?
4. Which visitors require approval?
5. Which zones are restricted?
6. Who may override a denial?
7. Which decisions need a supervisor?
8. How are restrictions created, reviewed, and removed?
9. How is a lost device or compromised pass handled?
10. Which incident would be unacceptable?

### Commercial and Implementation

1. Who owns the budget?
2. What is the buying process?
3. What existing contracts or systems must be integrated?
4. What must work on day one?
5. Which reports are mandatory?
6. Which data must be migrated?
7. Which teams require training?
8. How is success measured?
9. What support response is expected?
10. Which pricing unit feels fair?

## 6.4 Field Observation Checklist

- Gate physical layout
- approach distance
- sunlight
- nighttime lighting
- noise
- weather/dust
- device mounting
- charging
- operator gloves
- queue configuration
- vehicles versus pedestrians
- multiple passengers per car
- screen brightness
- camera focus time
- QR size and phone glare
- cellular strength by operator
- Wi-Fi availability
- emergency fallback
- supervisor proximity
- manual log use
- exit process
- shift handoff
- incident evidence
- disabled-access needs
- Arabic/English literacy
- data visible to bystanders

---

# 7. Workflow Research Conclusions

## 7.1 Universal Access Workflow

**Research-Based + Locked Domain Rule**

```text
Request / Invitation / Booking / Assignment
→ Subject Identification or Accountless Record
→ Relationship and Authority Check
→ Required Approval
→ Optional Payment or Document Check
→ Pass Issuance
→ Credential Delivery
→ Credential Presentation
→ Scanner Device and Operator Validation
→ Token Validation
→ Policy Evaluation
→ Decision
→ Human/Automated Confirmation
→ Movement
→ Notification
→ Reconciliation
→ Reporting and Audit
```

## 7.2 Mandatory Failure Paths

Every vertical workflow must define:

- unknown QR
- expired pass
- revoked pass
- suspended identity
- inactive relationship
- wrong date/time
- wrong location
- wrong zone
- wrong direction
- wrong access point
- use limit reached
- duplicate or rapid replay
- payment pending
- document expired
- approval pending
- watch restriction
- scanner not authorized
- operator not authorized
- stale offline policy
- device clock invalid
- server unavailable
- notification delivery failed
- movement not confirmed
- conflicting concurrent scan
- emergency access mode
- supervisor override
- appeal or correction

---

# 8. QR and Credential Technology Research

## 8.1 Core Technical Finding

**Locked Decision**

QR is a presentation mechanism. It is not the source of truth and should not contain an uncontrolled copy of the person’s access record.

## 8.2 Credential Profiles

### Profile Q1 — Opaque Online Credential

**Proposal — Default Candidate**

QR contains:

- credential version
- high-entropy opaque identifier
- optional non-sensitive routing prefix
- checksum or format marker

Server retrieves current pass, policy, subject, organization, access point, use count, restrictions, and revocation state.

Best for:

- normal connected gates
- accountless visitors
- passes that may be revoked
- low-to-high risk where network exists

Advantages:

- smallest QR
- minimal personal-data exposure
- immediate revocation
- flexible policy changes
- simple key exposure profile

Risks:

- network and backend dependency
- concurrency and latency requirements
- needs controlled degraded mode

### Profile Q2 — Rotating Online Credential

**Proposal**

User application presents a short-lived token that rotates.

Best for:

- resident/member/self-entry credentials
- anti-screenshot use cases
- higher replay risk
- recurring access

Advantages:

- screenshots expire
- device/account binding can be introduced
- lower usefulness of copied images

Risks:

- requires app/web session and clock/network behavior
- recovery and accessibility complexity
- not suitable as the only delivery method for every visitor

### Profile Q3 — Signed Offline-Verifiable Credential

**Proposal — Controlled Use Only**

Use compact signed claims with strict profile typing, issuer, audience/organization, pass identifier, policy version, access scope, issued-at, not-before, expiry, key identifier, and unique credential identifier.

Candidate standards include:

- JOSE/JWS/JWT with RFC 8725 best practices
- Compact CBOR Web Token and COSE structures where QR size and constrained validation justify complexity

Best for:

- explicitly approved low/medium-risk offline access
- preauthorized devices
- short validity windows
- controlled site policies

Risks:

- revocation delay
- stale authorization
- clock manipulation
- copied credential replay
- key distribution and rotation
- policy-version mismatch
- larger QR payload
- implementation complexity

### Profile Q4 — Printed Static Credential

**Proposal — Low Risk / Supervised**

May reference an opaque token or low-risk signed credential.

Best for:

- visitors without smartphones
- accessibility
- preprinted badges
- controlled events

Controls:

- short validity
- visible date or pass type
- photo/identity verification where justified
- one-use or count limits
- online duplicate detection
- operator confirmation

## 8.3 Security Requirements from Standards

**Research-Based — Grade A**

JWT Best Current Practices requires strict algorithm verification, appropriate algorithms, validation of cryptographic operations and inputs, sufficient key entropy, and protection against token substitution and type confusion.

NIST SP 800-63-4 uses risk-based identity proofing, authentication, and federation assurance. PassOS should apply comparable risk thinking without claiming NIST certification.

OWASP guidance supports:

- deny-by-default authorization
- authorization checks on every request
- secure mobile storage and avoidance of sensitive leakage through logs and screenshots
- security-relevant logging
- HTTPS for REST services
- controlled secrets management
- least privilege

## 8.4 Preliminary Replay Protection

**Proposal**

Use layered controls rather than one mechanism:

- high-entropy unique token identifier
- pass and credential status
- expiry and not-before
- organization and access-point audience
- direction restrictions
- use counters
- last-use timestamp
- rapid-repeat detection
- scanner device identity
- operator identity
- server-side atomic decision transaction
- short-lived rotation for recurring high-risk credentials
- offline spent-token cache
- offline reconciliation and anomaly detection
- incident and override workflows

## 8.5 Atomic Decision Requirement

**Proposal — Critical**

For count-limited, single-use, or capacity-sensitive access, the server decision must be atomic.

The system must prevent two scanners from both accepting the last allowed use due to race conditions.

Required design topics:

- idempotency key
- credential/pass lock or serializable update strategy
- transaction boundary
- authoritative decision timestamp
- movement confirmation relationship
- safe retry behavior
- duplicate scan response
- outbox event after commit

---

# 9. Offline Validation Research

## 9.1 Research Finding

**Research-Based — High Confidence**

Network dependency can create severe queues and operational disruption. Current reporting on digital ticketing failures documents slow transactions in weak-connectivity areas and outages that forced fallback to manual or alternative channels. Large-event and critical-entry systems must not depend on one digital path.

## 9.2 Offline Risk Tiers

| Tier | Example | Offline Position |
|---|---|---|
| O0 | High-security government, sensitive enterprise zone, watchlist-critical access | Online only unless formal security architecture approves otherwise |
| O1 | Compound visitor entry with recent preauthorization | Short controlled offline window may be allowed |
| O2 | Event ticket with one-time use | Offline may be required, but duplicate use across devices must be managed |
| O3 | Member/resident recurring access | Rotating online preferred; limited signed offline policy possible |
| O4 | Low-risk attendance or session check-in | Offline can be broadly supported with later sync |

## 9.3 Offline Bundle

**Proposal**

An approved scanner receives a signed, encrypted, versioned offline bundle containing only required data:

- organization and site
- device identifier
- allowed access points
- bundle version
- issued time
- expiry
- public verification keys
- policy versions
- allowed pass/credential subset or revocation information
- reason-code dictionary
- emergency instructions
- operator authorization constraints

Controls:

- device secure storage
- hardware-backed keys where available
- short bundle lifetime
- server-side revocation
- remote wipe/revocation
- no broad identity export unless necessary
- bundle size and freshness monitoring
- mandatory re-sync thresholds
- audit of every offline decision
- reconciliation before the device returns to normal service

## 9.4 Offline Conflict Rules

**Proposal**

When devices reconnect:

- Never silently delete an offline decision.
- Preserve device timestamp and server receipt timestamp.
- Mark clock uncertainty.
- Detect duplicate acceptance across devices.
- Detect revoked or changed passes accepted offline.
- Create anomaly/incident records.
- Reconcile occupancy through correction movements.
- Never retroactively rewrite the original decision; append a reconciliation outcome.

---

# 10. Authentication, Authorization, and Authority Research

## 10.1 Authentication Model

**Proposal**

| Persona | Baseline Authentication |
|---|---|
| Accountless visitor | Secure pass link/QR; no account required for low-risk workflows |
| Resident/member/user | Phone or email OTP; optional password/passkey; step-up for sensitive actions |
| Admin | MFA required; stronger session controls |
| Security supervisor | MFA and device-aware session |
| Scanner operator | Device enrollment plus operator login/PIN/SSO; short shift session |
| Platform operator | Phishing-resistant MFA preferred; privileged-access controls |
| Enterprise workforce | SSO/SAML/OIDC where package allows |
| API client | OAuth client credentials or signed service authentication |

## 10.2 Authorization Model

**Locked Direction**

PassOS requires a hybrid model:

- RBAC for understandable role templates
- scoped authority for organization/location/zone/access point/module
- attributes for time, relationship, risk, pass type, direction, device, and policy
- explicit deny and restriction rules
- separation of duties
- step-up approval for sensitive actions
- package entitlements separate from user permissions

## 10.3 High-Risk Actions

High-risk actions include:

- creating platform operators
- changing tenant ownership
- changing package entitlements
- granting authority-management permissions
- creating or removing restrictions/watch records
- overriding access denials
- exporting sensitive data
- changing retention
- changing offline rules
- changing token keys or QR policy
- deleting/anonymizing records
- accessing cross-tenant support tools
- enabling integrations
- changing audit configuration
- issuing emergency passes
- bulk identity import
- changing payment or billing settings

Required controls:

- reason
- step-up authentication
- approval where configured
- before/after values
- actor and effective authority
- notification to accountable owner
- immutable audit event
- anomaly alert for unusual volume

---

# 11. Egyptian Privacy and Regulatory Research

## 11.1 Applicable Direction

**Research-Based — Grade A/C — High Confidence**

Law No. 151 of 2020 governs electronic processing of personal data in Egypt.

Executive Regulations issued in 2025 operationalize licensing, consent, record keeping, security, breach notification, cross-border transfers, special categories, children’s data, direct electronic marketing, DPO responsibilities, and regulatory oversight.

Legal analyses identify 31 October 2026 as the full-compliance deadline following the transition period.

The Egyptian Personal Data Protection Center now has an official web presence.

## 11.2 Product Consequences

**Proposal — Must Become Legal Requirements After Counsel Review**

PassOS must support:

- controller and processor role mapping per deployment
- processing-purpose register
- data-category inventory
- lawful-ground/consent record where required
- notice version and acceptance evidence
- data-subject request workflow
- correction
- access/copy
- deletion or anonymization where legally allowed
- consent withdrawal where consent applies
- objection/restriction handling
- retention schedule by purpose
- deletion holds for legal/security needs
- DPO contact and case workflow
- processor/subprocessor register
- breach incident workflow
- breach assessment and notification timers
- export and cross-border-transfer controls
- children’s data and guardian controls
- sensitive-data controls
- direct-marketing consent and opt-out
- license/permit/certification register
- audit evidence for regulator or client

## 11.3 Data Minimization Policy

**Proposal — Strong**

Default visitor record should not require national ID number or full ID-card image.

Possible minimum:

- visitor name or alias appropriate to risk
- contact channel
- host or sponsor
- date/time validity
- location and allowed scope
- pass status
- consent/notice evidence where required

Add stronger data only when a documented policy and lawful purpose require it:

- photo
- identity document reference
- date of birth
- vehicle plate
- company
- nationality
- health/safety declaration
- background/watchlist result

A client preference is not enough. The configuration engine should require purpose, retention, access role, and legal approval for sensitive data fields.

## 11.4 Movement and Access Logs

**Proposal**

Access and movement histories can reveal behavior patterns and must receive strong protection.

Controls:

- purpose-limited retention
- restricted report permissions
- no casual staff browsing
- masked displays
- export controls
- reason for sensitive lookup
- anomaly detection
- append-only correction history
- documented emergency-access use
- tenant-specific retention within platform minimum/maximum policies

## 11.5 Blacklist Terminology and Governance

**Proposal**

Use a neutral internal entity such as `Access Restriction` or `Watch Condition`.

Required fields:

- subject
- scope
- restriction type
- reason code
- evidence reference
- creator authority
- approver
- effective and expiry dates
- review date
- appeal/correction status
- visibility classification
- automated decision effect
- legal basis/policy reference
- audit history

Avoid permanent informal blacklists.

## 11.6 Payment Regulation Boundary

**Research-Based Direction**

When PassOS accepts digital payments:

- Use regulated payment service providers.
- Avoid storing raw card details.
- Keep provider payment records, settlement, refund, and dispute state separate from PassOS access decisions.
- Use signed webhooks, idempotency, reconciliation, and manual-review states.
- Contractually allocate responsibility for payment data.

---

# 12. Cybersecurity and Threat Research

## 12.1 Preliminary Threat Actors

- visitor sharing a pass
- attendee copying a ticket
- resident inviting beyond authority
- guard accepting payment or favors
- compromised guard account
- stolen scanner device
- malicious tenant administrator
- platform operator abuse
- API integration compromise
- credential-stuffing attacker
- bot issuing or testing invitations
- insider exporting movement logs
- counterfeit app or phishing link
- denial-of-service attacker
- competitor or vandal disrupting an event
- compromised messaging provider
- supply-chain dependency compromise

## 12.2 Preliminary Threat Matrix

| Threat | Example | Required Control Direction |
|---|---|---|
| QR sharing | Screenshot sent to another person | short validity, rotation, identity check where justified, duplicate detection |
| Replay | Same QR scanned repeatedly | atomic use count, jti, cooldown, rapid-repeat rule |
| Forgery | Random or modified QR | high-entropy opaque token or verified signature |
| Token theft | Pass link intercepted | channel security, link expiry, device/account binding for high risk |
| Privilege escalation | Guard gains admin authority | deny by default, scoped permissions, server-side checks |
| Tenant breakout | Admin queries another organization | tenant context enforcement, database isolation tests |
| Offline abuse | Old pass accepted | bundle expiry, revocation data, incident reconciliation |
| Clock rollback | Device time changed | trusted server time baseline, monotonic checks, clock-health state |
| Lost scanner | Device remains authorized | remote revoke, short session, secure storage |
| Insider override | Guard bypasses denial | step-up, reason, limits, supervisor alert |
| Audit tampering | Operator removes evidence | append-oriented audit, restricted retention, integrity controls |
| API replay | Webhook repeated | signature, timestamp, nonce/idempotency |
| Mass enumeration | Token IDs guessed | unguessable identifiers, rate limits |
| PII exposure | QR or logs show full identity | minimal payload, masked UI, secure logging |
| Service outage | Gate cannot validate | degraded and emergency playbooks |
| Notification failure | Visitor never receives pass | status tracking, resend, alternate channel, lookup |
| Config error | Rule blocks everyone | validation, simulation, staged publish, rollback |

## 12.3 Security Baseline Proposal

- TLS everywhere
- encryption at rest
- managed key service
- rotation and versioned keys
- no secrets in source or ordinary environment files
- secure mobile storage
- root/jailbreak risk signal for scanner devices
- application integrity checks where feasible
- MFA for privileged users
- session revocation
- least privilege
- security logs separate from business analytics
- rate limiting and bot protection
- dependency scanning
- SAST/DAST
- mobile security testing
- penetration testing before high-risk production
- backup restoration tests
- incident response exercises
- tenant-isolation automated tests
- audit export controls
- privacy and security review for every new configurable field

---

# 13. Technical Feasibility and Architecture Research

## 13.1 Architecture Direction

**Proposal**

Start with a modular platform organized by bounded context. Do not begin with dozens of distributed microservices.

Recommended initial bounded contexts:

1. Platform and tenant management
2. Accounts and authentication
3. Identity and relationships
4. Roles, permissions, authority, and policies
5. Locations, zones, access points, and devices
6. Pass templates, passes, and credentials
7. Scan, decision, movement, and occupancy
8. Approvals and incidents
9. Notifications
10. Configuration and branding
11. Reporting and analytics
12. Subscription, entitlement, usage, and billing
13. Integrations and webhooks
14. Audit, privacy, and governance

Each context must have:

- owned data
- application service boundary
- API contract
- domain events
- authorization boundary
- audit events
- test contract
- extraction path if scale requires service separation

## 13.2 Why Not Immediate Full Microservices

**Research-Informed Proposal**

Full microservices add:

- deployment complexity
- distributed transactions
- eventual consistency
- event versioning
- observability burden
- secrets and identity between services
- higher cloud and DevOps cost
- more failure modes
- harder local development
- slower early product changes

PassOS needs enterprise boundaries, not performative service count.

## 13.3 Data Layer Direction

**Proposal**

PostgreSQL remains the preferred transactional foundation because the domain contains:

- strongly related entities
- constraints
- temporal validity
- transactional access decisions
- audit and reason-code requirements
- tenant scoping
- reporting joins
- structured and configurable data

Use JSON/JSONB only for:

- versioned configuration documents
- external provider payload snapshots
- constrained metadata
- policy expressions where schema-governed

Do not use JSON as a substitute for unresolved domain modeling.

## 13.4 Scanner Technology Direction

**Proposal**

Initial Scanner App:

- Android-first for controlled device economics and broader hardware options
- optional iOS later or where customer fleets require it
- native or high-performance cross-platform camera module
- local encrypted store
- approved-device enrollment
- field mode
- offline queue
- secure update policy
- remote revocation
- device health and sync status
- kiosk/lock-task support where managed devices allow it

Phone cameras are viable for pilots, but first-party ticketing guidance warns that ordinary phone cameras may be slower and inconsistent for large events. Dedicated scanning hardware or optimized devices may be required at high throughput.

## 13.5 Performance Metrics Requiring Prototype

- median QR decode time
- P95 QR decode time
- median online decision latency
- P95 and P99 decision latency
- successful scan rate by lighting condition
- minimum QR size and brightness
- throughput per operator
- duplicate decision consistency across devices
- offline bundle download time
- sync backlog recovery
- battery drain per shift
- thermal behavior
- camera focus behavior
- failure rate with cracked/low-brightness screens
- behavior with printed passes
- behavior in moving vehicles
- performance under 2G/3G/weak 4G
- peak concurrent scans per organization

No production SLA should be locked before these tests and expected volumes are known.

---

# 14. Business and Financial Feasibility

## 14.1 Buyer Map

| Vertical | Economic Buyer | Operational Champion | Security Approver | Daily Operator |
|---|---|---|---|---|
| Compound | General manager/developer/owners association | community operations | security manager/IT | guards |
| Beach/resort | resort GM/operations director | beach/facility manager | security | gate staff |
| Event | organizer/venue | event operations | security/venue | check-in staff |
| Enterprise | facilities/security/IT | reception/facilities | CISO/legal | reception/security |
| Club/gym | club management | membership operations | security/IT | reception |
| Contractor access | operations/procurement | site admin | HSE/security | gate security |

## 14.2 Revenue Streams

**Proposal**

- setup and discovery
- data migration
- tenant configuration
- subscription
- site/access-point packs
- scanner device packs
- active identity/pass/scan usage
- messaging
- payment integration
- premium reports
- advanced offline
- SSO
- API/webhook
- hardware integration
- white label
- training
- premium support
- dedicated environment
- on-premise/private-cloud option for qualified enterprise contracts

## 14.3 Main Cost Drivers

- engineering and QA
- cloud compute and database
- audit and event storage
- notification messages
- file/image storage
- mapping and onboarding
- customer support
- onsite implementation
- training
- mobile-device procurement
- payment-provider fees
- app-store and signing operations
- monitoring/security tooling
- legal and compliance
- penetration tests
- integrations
- hardware support
- white-label release complexity
- sales cycle and account management

## 14.4 Unit Economics Model

**Proposal**

For each customer:

```text
Annual Contract Value
− Payment and Messaging Variable Cost
− Hosting and Storage Allocation
− Support Cost
− Implementation Amortization
− Hardware/Integration Support
= Contribution Margin
```

Required metrics:

- CAC
- sales-cycle days
- implementation hours
- time to first live scan
- first-year gross margin
- renewal rate
- expansion revenue
- support tickets per 1,000 scans
- message cost per issued pass
- cloud cost per 1,000 decisions
- onboarding cost per organization
- hardware replacement rate
- net revenue retention

## 14.5 Pricing Experiments

No price is locked.

Test three structures:

### Experiment A — Site Package

- organization platform fee
- number of sites/access points
- included scans
- modules
- support tier

Best for compounds and enterprise.

### Experiment B — Seasonal Capacity Package

- seasonal setup
- monthly platform fee during season
- active members/households
- scan volume
- facility/booking module

Best for beaches and resorts.

### Experiment C — Event Operations Package

- per event
- attendee or scan band
- scanner device rental
- onsite support
- optional ticketing/payment integration

Best for technical proving and event vertical.

---

# 15. Adoption Barriers

| Barrier | Evidence/Reason | Mitigation |
|---|---|---|
| Guards prefer paper/manual judgment | Familiar workflow and low trust in new systems | co-design, simple field UI, training, supervisor support |
| Unreliable network | documented connectivity variability and ticketing failures | degraded mode, offline risk tiers, multiple networks |
| Residents resist app download | visitor may be occasional | accountless web pass and printable QR |
| QR screenshots can be shared | inherent static credential risk | rotation, short validity, identity check, duplicate detection |
| Existing compound/ERP app | integration and political ownership | API-first integration, coexistence, phased replacement |
| Poor source data | stale units, residents, staff | migration validation, attestation, expiry, reconciliation |
| Privacy concern | movement/ID data is sensitive | minimization, notice, retention, access controls |
| Hardware lock-in | existing gate vendors | adapter contracts and hardware-neutral core |
| Long procurement | enterprise/compound approvals | paid pilot, narrow scope, implementation pack |
| Price sensitivity | global list prices do not map directly | modular packages, local hosting/cost model |
| Change in staff shifts | continuous training need | role-based guides, in-app training, certification |
| Over-configuration | every client requests exceptions | safe schemas, template governance, change control |
| White-label demand | can fragment releases | one codebase, tokenized branding, controlled variants |
| Single-channel dependency | outage can block entry | alternative channels and emergency workflow |
| False occupancy | exits and manual corrections missing | movement confirmation and reconciliation |
| Fear of denial at gate | trust and social conflict | clear reason, recovery, supervisor escalation |

---

# 16. Success and Failure Analysis

## 16.1 Success Patterns

**Research-Based**

Successful access and visitor systems commonly combine:

- pre-registration
- app-free visitor credentials
- clear scoped validity
- immediate host/admin notification
- multi-site visibility
- integration with physical access
- simple field feedback
- branded user experience
- accurate records
- reporting
- multiple credential technologies
- operational implementation

Egypt-specific evidence from Marassi shows value in integrating resident-generated visitor invitations with multi-technology readers.

## 16.2 Failure Patterns

**Research-Based**

Observed failure classes include:

1. **Network dependency:** digital ticketing becomes slow in weak coverage.
2. **Cloud/platform outage:** a single dependency blocks ticketing or entry.
3. **No fallback:** users are forced into queues or manual counters.
4. **Activation complexity:** tickets become active too late or require unfamiliar apps.
5. **Hardware limitation:** phone camera focus and lighting reduce throughput.
6. **Occupancy inconsistency:** virtual queues or access systems do not match physical reality.
7. **Poor communication:** users and operators do not understand the failure state.
8. **Single-interface dependency:** WhatsApp/app-only delivery becomes unavailable.
9. **Premature high-volume deployment:** untested systems fail at peak demand.
10. **Security without usability:** aggressive controls cause unsafe crowding or unauthorized manual bypass.

## 16.3 PassOS Failure Prevention Rules

**Proposal**

- Never launch a high-volume gate without a measured load and field test.
- Never depend on one messaging or pass-delivery channel.
- Never call a raw scan a completed entry.
- Never enable offline mode without an expiry and reconciliation design.
- Never deploy dynamic QR without recovery for low battery, lost phone, and accessibility.
- Never allow silent overrides.
- Never release configuration directly to production without validation and rollback.
- Never expose internal technical errors to guards; provide operational reason and action.
- Never collect National ID or full documents by default.
- Never promise real-time occupancy when exit/movement integrity is not controlled.
- Never use ordinary consumer phones for high-throughput events without benchmarking.

---

# 17. Preliminary Product Metrics

These are **Proposals** for Phase 2 KPI design.

## 17.1 North-Star Candidate

**Valid confirmed access movements completed under policy with no unresolved security or reconciliation exception.**

This is preferable to “number of scans” because scans may be duplicates, denied, erroneous, or unconfirmed.

## 17.2 Operational Metrics

- valid decision rate
- confirmed movement rate
- P50/P95/P99 decision latency
- scan decode success
- queue wait estimate
- offline decision percentage
- offline reconciliation exception rate
- override rate
- denial reason distribution
- repeat-scan rate
- stale authority rate
- expired relationship attempts
- movement correction rate
- notification delivery rate
- time to recover failed pass
- incidents per 10,000 movements
- device sync health
- access-point uptime

## 17.3 Customer Metrics

- time to first live scan
- admin setup completion
- active hosts
- invitations per active host
- self-service completion
- reduction in manual entries
- support requests per organization
- monthly organization retention
- module expansion
- customer-reported guard adoption
- audit/report usage

## 17.4 Commercial Metrics

- qualified pipeline
- pilot-to-paid conversion
- sales cycle
- implementation cost
- ACV
- gross margin
- CAC payback
- renewal
- net revenue retention
- support cost per account
- revenue per site/access point

## 17.5 Guardrails

- unauthorized acceptance
- false denial
- privacy complaint
- data-subject request overdue
- security incident
- tenant-isolation failure
- audit completeness failure
- unresolved offline conflict
- app crash during shift
- emergency fallback activation
- high-risk override

---

# 18. Research Findings Register

| ID | Finding | Classification | Confidence | Product Impact |
|---|---|---|---|---|
| RF-001 | QR visitor access already exists in Egyptian compounds | Research-Based | High | Differentiation cannot be QR alone |
| RF-002 | Egypt has strong but non-universal internet use | Research-Based | High | mobile-first plus fallback |
| RF-003 | Digital payments and mobile wallets are widely used | Research-Based | High | optional payment module viable |
| RF-004 | Local enterprise VMS competition is established | Research-Based | Medium/High | avoid generic enterprise VMS positioning |
| RF-005 | Global VMS pricing commonly uses per-location tiers | Research-Based | High | site/package model is credible |
| RF-006 | Enterprise products use custom pricing and hardware bundles | Research-Based | High | setup/integration revenue needed |
| RF-007 | App-free visitor QR is common | Research-Based | High | accountless visitor access required |
| RF-008 | Cloud access systems converge QR, mobile credentials, bookings, and hardware | Research-Based | High | integration architecture required |
| RF-009 | Events are fast to pilot but risk category dilution | Research-Based + Analysis | Medium | use as proving environment |
| RF-010 | Compound visitor access exercises the strongest reusable domain chain | Analysis | Medium/High | recommended beachhead |
| RF-011 | Beach/facility access adds capacity/payment without changing core | Analysis | Medium/High | recommended expansion |
| RF-012 | Static QR is vulnerable to sharing/replay without policy controls | Research-Based | High | risk-tier credentials |
| RF-013 | Network dependency can cause serious queue delays | Research-Based | High | degraded/offline architecture |
| RF-014 | Phone camera performance varies | Research-Based | High | benchmark devices before scale |
| RF-015 | Offline signed credentials introduce revocation and clock risk | Technical Analysis | High | controlled use only |
| RF-016 | Opaque server-validated token is the simplest default | Technical Analysis | High | default credential candidate |
| RF-017 | JWT/COSE require strict profiles and implementation controls | Research-Based | High | security specification |
| RF-018 | Identity assurance must be risk-based | Research-Based | High | configurable verification levels |
| RF-019 | Role alone is insufficient for physical-access authority | Research-Based + Domain Analysis | High | scoped authority model |
| RF-020 | Egyptian PDPL compliance is now an immediate build concern | Research-Based | High | privacy architecture now |
| RF-021 | Full compliance transition is identified for 31 October 2026 | Research-Based legal analysis | Medium/High | compliance program deadline |
| RF-022 | National ID collection increases privacy and operational exposure | Legal/Product Analysis | High | not default |
| RF-023 | Movement data is sensitive behavioral data | Privacy Analysis | High | restricted access and retention |
| RF-024 | “Blacklist” requires governance, expiry, evidence, and review | Legal/Product Analysis | High | restriction entity |
| RF-025 | White label creates operational fragmentation risk | Product Analysis | High | one codebase and theme tokens |
| RF-026 | Immediate full microservices would add unjustified complexity | Architecture Analysis | Medium/High | modular platform first |
| RF-027 | PostgreSQL fits the transactional domain | Architecture Analysis | High | retain as proposed foundation |
| RF-028 | JSON configuration must be schema governed | Architecture Analysis | High | configuration-engine requirement |
| RF-029 | A successful scan is not reliable attendance or occupancy | Locked Domain Analysis | High | movement model required |
| RF-030 | Real implementation capability is part of the product | Market/Operational Analysis | High | onboarding and support system |

---

# 19. Proposed Decisions for Phase 2 Approval

These are not yet Locked Decisions.

| Proposed Decision ID | Proposal | Basis |
|---|---|---|
| PDEC-001 | Commercial beachhead: compound/community visitor access | strongest recurring Egypt fit and reusable domain demonstration |
| PDEC-002 | Controlled event/facility used as technical proving pilot | fast access to scan and queue evidence |
| PDEC-003 | First expansion: beach/resort/facility day access | reuses compound model and adds capacity/payment |
| PDEC-004 | Release 1 external user experience includes accountless responsive web pass | visitor adoption and app-friction evidence |
| PDEC-005 | Native User Mobile is for recurring residents/members, not mandatory for every visitor | segmented identity model |
| PDEC-006 | Android-first Scanner App | device availability, manageability, and operational focus |
| PDEC-007 | Opaque online QR token is default credential | privacy, revocation, flexibility |
| PDEC-008 | Rotating QR is used for recurring higher-risk self-entry | screenshot/replay reduction |
| PDEC-009 | Signed offline credential is optional and risk-tiered | operational need balanced with revocation risk |
| PDEC-010 | Initial backend deployment is modular, with documented service boundaries | delivery and maintainability |
| PDEC-011 | National ID is optional and policy-justified, never platform-default | minimization and compliance |
| PDEC-012 | Pricing uses platform + capacity/module + usage + implementation | market pricing patterns |
| PDEC-013 | Hardware integration is adapter-based; proprietary gate hardware is not MVP dependency | software-first launch |
| PDEC-014 | Payment processing is delegated to regulated providers | compliance and security |
| PDEC-015 | Privacy and compliance capabilities are P0 platform work | October 2026 compliance timing |

---

# 20. Updated Research Gaps

| Gap ID | Remaining Gap | Closure Evidence |
|---|---|---|
| RG1-001 | Actual compound buyer willingness to pay | 5+ economic-buyer interviews and pricing tests |
| RG1-002 | Guard workflow and literacy | 12+ shift-based interviews and observations |
| RG1-003 | Gate connectivity | measurements at target pilot sites across time and operators |
| RG1-004 | QR scan throughput | benchmark prototype on selected devices |
| RG1-005 | Offline acceptance needs | site risk workshops and outage logs |
| RG1-006 | Legal license/permit requirements for PassOS entity | Egyptian counsel and PDPC interaction |
| RG1-007 | Controller/processor model by product package | contract and legal architecture |
| RG1-008 | Cross-border hosting constraints | counsel and provider design |
| RG1-009 | DPO and breach workflow details | counsel-reviewed compliance matrix |
| RG1-010 | Children/minors in family and club access | legal and operational validation |
| RG1-011 | Restriction/watchlist legal basis | counsel and customer policy review |
| RG1-012 | Hardware protocols in Egyptian target sites | inventory of installed vendors/controllers |
| RG1-013 | WhatsApp/SMS provider cost and template constraints | provider quotes and technical tests |
| RG1-014 | Payment-provider choice | provider comparison and commercial quotes |
| RG1-015 | Exact release-one application set | product strategy and pilot evidence |
| RG1-016 | Expected scale/SLO | pipeline/customer volume model |
| RG1-017 | White-label demand | paid-customer discovery |
| RG1-018 | On-premise/private cloud demand | enterprise procurement interviews |
| RG1-019 | Data migration quality | sample customer exports |
| RG1-020 | Emergency and evacuation requirements | site security and HSE interviews |

---

# 21. Phase 1 Validation Plan

## Stage A — Problem Evidence

Deliverables:

- current-state workflow maps
- stakeholder map
- incident examples
- problem-frequency matrix
- data-field inventory
- access-policy examples
- system/integration inventory

Exit test:

- At least three separate organizations show the same high-value problem.
- The buyer recognizes a measurable operational or security cost.
- The workflow can be solved without proprietary hardware in the first pilot.

## Stage B — Prototype Evidence

Deliverables:

- pass-generation service
- accountless pass
- scanner prototype
- online opaque-token validation
- duplicate prevention
- allow/deny/review responses
- movement confirmation
- basic audit
- device benchmark

Exit test:

- Measured throughput supports the pilot.
- Operators understand decisions without developer help.
- Duplicate and replay scenarios behave predictably.
- Fallback is documented.

## Stage C — Commercial Evidence

Deliverables:

- pilot scope
- implementation plan
- pricing offer
- success metrics
- data-processing responsibilities
- support model
- conversion terms

Exit test:

- Named buyer
- access to users and site
- data and operational owner
- paid pilot or explicit conversion agreement
- legal/security permission to run

---

# 22. Phase 1 Exit Assessment

| Requirement | Status |
|---|---|
| Egypt market desk research | Complete baseline |
| Global competitor research | Complete baseline |
| Local competitor research | Complete baseline; additional direct demos required |
| User research hypotheses | Complete |
| Customer interviews | Not completed; research program prepared |
| Workflow research | Complete baseline |
| Technical feasibility | Complete baseline |
| QR/offline security research | Complete baseline; prototype required |
| Business feasibility | Complete baseline |
| Financial feasibility | Model prepared; prices and costs not validated |
| Regulations/privacy | Current baseline; counsel validation required |
| Pricing/monetization | Benchmarks and experiments prepared |
| Adoption barriers | Complete baseline |
| Success/failure analysis | Complete baseline |
| Source catalog | Complete |
| Product-strategy inputs | Sufficient to begin Phase 2 with explicit assumptions |

**Phase 1 status:** Desk Research Baseline Complete.  
**Governance consequence:** Phase 2 may proceed, but the Research Gap Register remains active and no field-research assumption becomes a locked market fact.

---

# 23. Source Catalog

No source below should be interpreted beyond its evidence grade.

| Source ID | Source | Publisher / Domain | Date | Grade | Used For |
|---|---|---|---|---|---|
| S01 | Second Financial Inclusion Strategy announcement | Central Bank of Egypt | 2026-02-17 | A | 77.6% inclusion; 54.7M active accounts |
| S02 | Financial Inclusion Data and Reports | Central Bank of Egypt | 2025/2026 | A | digital-payment context |
| S03 | Mobile Wallet Usage Indicators Q2 2025 | NTRA Egypt | 2025-09-10 | A | wallet and transaction scale |
| S04 | Individuals Using the Internet — Egypt | ITU DataHub | 2024 data | A | internet use |
| S05 | Mobile and Fixed Internet Satisfaction Survey Q2 2025 | NTRA Egypt | 2025-08-24 | A | service variability |
| S06 | Mobile Network Quality Q1 2025 | NTRA Egypt | 2025-05-27 | A | network expansion |
| S07 | Personal Data Protection Law No. 151 of 2020 | Egyptian law text / Manshurat and ILO Natlex | 2020 | A | privacy law |
| S08 | Egyptian Personal Data Protection Center | PDPC Egypt | current 2026 | A | regulator presence |
| S09 | Executive Regulations analysis | Kennedys | 2026-03-25 | C | regulation issuance and implementation |
| S10 | Egypt regulatory update on data privacy | Clyde & Co | 2026-01-21 | C | compliance transition |
| S11 | Executive Regulations operational summary | Al Tamimi | 2026-02-04 | C | consent, licensing, breach, transfer, children |
| S12 | IoT Regulatory Framework | NTRA Egypt | 2023 | A | Law 151 and Cybercrime Law context |
| S13 | Payment Systems and Services Oversight | Central Bank of Egypt | current | A | regulated payment boundary |
| S14 | RFC 8725 JWT Best Current Practices | RFC Editor / IETF | 2020 | A | signed-token security |
| S15 | RFC 8392 / COSE-related standards | RFC Editor / IETF | current | A | compact signed offline credential option |
| S16 | NIST SP 800-63-4 Digital Identity Guidelines | NIST | 2025 | A | risk-based identity assurance |
| S17 | Authorization Cheat Sheet | OWASP | current | A/B technical guidance | authorization |
| S18 | Logging Cheat Sheet | OWASP | current | A/B technical guidance | audit/security logging |
| S19 | Mobile Application Security Cheat Sheet | OWASP | current | A/B technical guidance | scanner/mobile security |
| S20 | SignMe Visitor Management and Pricing | SignMe Egypt | current 2026 | B | local competitor |
| S21 | GO+ Access Control | GO+ Egypt | current | B | compound QR workflow |
| S22 | Mulak application listing | Google Play / Mulak | 2024 listing | B | compound QR workflow |
| S23 | Emaar Marassi QR visitor-access case | Nedap | current case study | B | Egypt implementation proof |
| S24 | Envoy Visitors pricing and platform | Envoy | current 2026 | B | enterprise VMS/pricing |
| S25 | Sine pricing and platform | Sine / Honeywell | current | B | VMS pricing |
| S26 | Vizito pricing | Vizito | current 2026 | B | low-cost SaaS benchmark |
| S27 | Kisi digital credentials and visitor access | Kisi documentation | updated 2026 | B | QR/cloud access convergence |
| S28 | WeezAccess event access | Weezevent | current | B | event scanning model |
| S29 | Ticketor gate control guidance | Ticketor | current | B | phone camera limitation |
| S30 | Digital ticketing risk paper | Center for Internet Security | 2026 | A/B | availability and integrity threats |
| S31 | Hyderabad digital ticketing delays | Times of India | 2026-03-14 | C | weak-network failure |
| S32 | Nagpur Metro WhatsApp ticketing outage | Times of India | 2026-03-19 | C | single-channel outage |
| S33 | UK airport e-gate technical failure | established news reporting | 2024 | C | manual fallback |
| S34 | Aruba visitor-management case | Envoy | current | B | host notification/integration success |
| S35 | UWCSEA case study | Envoy | 2025 | B | manual workflow and school-security context |

---

# 24. Dependencies

This document depends on:

- PASSOS-PB-00 Phase 0 Project Audit
- Missing canonical source files referenced by `00_START_HERE.md`
- Future customer interviews and site observations
- Egyptian legal advice
- Scanner and offline prototypes
- Vendor demos and quotations

Downstream documents:

- PASSOS-PB-02 Product Strategy
- PASSOS-PB-03 Business Architecture
- PASSOS-PB-04 Domain Model
- PASSOS-PB-05 Master PRD
- PASSOS-PB-10 Configuration Engine
- PASSOS-PB-11 Technical Architecture
- PASSOS-PB-14 Security Architecture
- PASSOS-PB-18 Operations

---

# 25. Business Rules Established by Research

1. PassOS must remain universal internally and focused externally.
2. QR generation alone is not a product differentiator.
3. Accountless visitor access is mandatory for low-friction workflows.
4. Native applications are persona-dependent, not mandatory for every access subject.
5. National ID collection is not a default requirement.
6. Payment, pass entitlement, access decision, and movement are separate states.
7. Online opaque credential validation is the default candidate.
8. Offline access must be risk-tiered, short-lived, device-bound, and reconciled.
9. High-volume deployments require device and queue benchmarks.
10. The configuration engine must not create client-specific security exceptions.
11. Privacy capabilities are P0 because Egypt’s compliance framework is active and the transition deadline is near.
12. Hardware integration must occur through controlled adapters.
13. The launch sales offer must not list every possible industry.
14. Customer onboarding, data cleanup, training, and go-live are core product capabilities.
15. Reports must use confirmed movements rather than raw scans for attendance and occupancy claims.

---

# 26. Technical Notes

- The final QR protocol remains unapproved.
- RFC and NIST sources are reference frameworks, not certifications.
- The current SQL database is not yet reconciled against all findings.
- An authorization policy language has not been selected.
- Offline key provisioning, bundle format, and device attestation remain open.
- Android-first is a proposal, not a locked framework decision.
- Expected transaction volumes remain unknown.
- Hardware relay/door control is not in the initial software-first pilot.
- Audit integrity architecture requires Phase 11 and Phase 14 design.

---

# 27. UX Considerations

- The scanner decision must prioritize action, not data.
- Green/red alone is insufficient for color-blind accessibility; use icon, text, sound, and haptic signals.
- Arabic field language must be tested with actual guards.
- The user must know what to do after denial or review.
- Pass delivery must work without an app.
- Bright sunlight, low light, glare, cracked screens, printed codes, and vehicle approach must be tested.
- Avoid exposing full visitor details at gates.
- Support group/family/vehicle contexts.
- Provide visible offline, stale-data, and sync-health states.
- Provide emergency and supervisor escalation without hidden gestures.
- Do not display raw cryptographic or server errors to field operators.

---

# 28. Security Considerations

- Threat-model accountless links.
- Treat movement logs and access restrictions as high sensitivity.
- Use atomic transactions for one-use/count-limited credentials.
- Restrict offline data to the minimum necessary.
- Separate business audit from technical logs.
- Protect privileged support and tenant impersonation workflows.
- Enforce package and module entitlements server-side.
- Do not trust a scanner merely because the app is installed.
- Revoke devices and sessions independently.
- Treat clock health as a security input.
- Provide safe emergency procedures; do not disguise emergency bypass as normal access.

---

# 29. Testing Notes

Phase 16 must include tests derived directly from this research:

- weak-network scan tests
- complete outage tests
- multiple scanner duplicate tests
- static screenshot replay
- rotating QR screenshot
- revoked pass in offline cache
- device clock rollback
- lost/stolen scanner
- high-brightness sunlight
- low-light camera
- cracked/low-brightness phone display
- printed QR
- group and vehicle entry
- operator shift handoff
- tenant isolation
- stale relationship
- expired contractor document
- supervisor override
- payment webhook duplicate
- notification provider failure
- configuration rollback
- movement reconciliation
- privacy retention execution
- data-subject request export/deletion
- Arabic/RTL accessibility
- color-blind decision communication
- app background/resume and battery behavior

---

# 30. Future Considerations

**Future Enhancement**

- NFC and BLE credentials
- Apple Wallet / Google Wallet passes
- hardware secure elements
- biometric verification where lawful and justified
- advanced risk scoring
- verifiable credentials
- privacy-preserving attribute proofs
- vehicle plate recognition
- turnstile and barrier control
- video event correlation
- dedicated handheld scanners
- enterprise MDM integration
- government digital identity integration
- cross-organization federation
- AI-assisted policy simulation
- AI anomaly investigation
- predictive capacity and staffing
- MENA country compliance packs

None of these should delay the secure QR and access-decision foundation.

---

# 31. Change Log

| Version | Date | Change | Author |
|---|---|---|---|
| 1.0 | 2026-07-13 | Created Phase 1 research and evidence baseline | PassOS Product Brain |

---

# 32. Version History

| Version | Status | Phase | Notes |
|---|---|---|---|
| 1.0 | Active | Phase 1 | Desk-research baseline; field validation remains open |

---

# 33. Final Research Baseline

**Research-Based / Proposal**

PassOS has a credible technical and commercial foundation, but its opportunity is not based on QR novelty.

The strongest path is to:

- preserve one universal access domain model;
- sell a focused compound/community visitor solution first;
- use controlled events or facilities to prove scanner reliability quickly;
- expand next into beaches, resorts, and facility access;
- make accountless passes, Arabic/RTL, operational fallbacks, authority scope, audit, and privacy core;
- default to opaque online tokens;
- introduce rotating and offline-verifiable credentials only by risk tier;
- build a modular platform before distributing it into microservices;
- avoid default National ID collection;
- design now for Egypt’s active data-protection compliance obligations;
- treat implementation, migration, training, support, and reconciliation as part of the product.

The Phase 2 Product Strategy may now convert these findings into vision, positioning, goals, KPIs, rollout, pricing architecture, and go-to-market decisions while retaining explicit validation gates.
