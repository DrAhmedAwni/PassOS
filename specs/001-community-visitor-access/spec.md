# Feature Specification: PassOS Release 1 Community Visitor Access

**Short Name**: `community-visitor-access`

**Feature Branch**: `001-community-visitor-access`

**Created**: 2026-07-19

**Status**: Implementation scope amended 2026-07-24

**Input**: Build PassOS Release 1 as a complete, safe, auditable, multi-tenant
community visitor-access platform for a paid design-partner pilot.

## Product Summary

PassOS Release 1 (R1) proves a complete controlled-access lifecycle for compound
and community visitor access. Authorized residents and hosts invite accountless
visitors; governed approval produces a Pass and separate secure QR Credential;
authorized devices and operators evaluate the credential; an explainable Access
Decision is confirmed into a distinct Entry or Exit Movement; and authorized users
receive notifications, operational reports, and immutable audit evidence.

The release is a configurable slice of the Universal QR Access Operating System,
not a customer-specific product fork. It MUST preserve a shared multi-tenant source
of truth, canonical domain distinctions, Arabic/English parity, accessibility,
white-label safety, risk-controlled offline operation, and auditable governance.

## Clarifications

### Session 2026-07-19

- Q: How must PassOS distinguish the SaaS Tenant boundary from a community renter persona? → A: Reserve `Tenant` for the SaaS isolation boundary; use `Resident`, `Owner`, or `Property Renter` for the community persona.

### Session 2026-07-24

- Q: Which application surfaces ship in Release 1? → A: The PassOS owner uses the
  Platform Console, client owners/administrators use Admin Web, and all end users
  and client staff use one PassOS Mobile application on Android and iPhone.
- Q: How are user and staff mobile experiences separated? → A: One application
  exposes permission-controlled Pass and Staff modes. Staff scanning privileges do
  not follow merely from holding a Pass and require current device, operator,
  assignment, and shift authorization.
- Q: Must a temporary visitor create a conventional password account? → A: No.
  A temporary visitor activates a secure invitation in PassOS Mobile using a
  bounded guest session; recurring users and staff may use governed accounts.

## Problem Statement

Community visitor access is often coordinated through informal messages, manual
lists, loosely controlled QR codes, and reports that confuse scans with attendance.
This creates gate delays, excess personal-data exposure, unclear operator actions,
weak authority controls, cross-tenant risk, and unreliable occupancy evidence. R1
must replace this fragmented chain with a short visitor and host experience plus a
safe, explainable, recoverable, and measurable gate operation.

## Release Objective

R1 MUST demonstrate that an authorized host can create a governed invitation for
an accountless visitor; that approval and policy controls create a Pass and separate
QR Credential; that an authorized Scanner Device and Scanner Operator can obtain an
explainable outcome; that Allow requires explicit confirmation before Movement;
and that reports and audits preserve the complete evidence chain.

The release is accepted only as a paid, fixed-term, measurable design-partner pilot
with approved scope, UAT, operational readiness, and conversion or exit criteria.

## Governance and Source Classification *(mandatory)*

- **Requirement classification**: R1 scope and canonical rules are Locked Decisions
  or approved Requirements. Proposed numerical targets are identified as assumptions
  or open decisions and do not become contractual commitments through this spec.
- **Governing sources**: PassOS Master Handoff Manual; Phase 0 Project Audit and
  Decision Register; Phase 5 PRD; Phases 6–20; PassOS Engineering Constitution
  v1.0.0. Source identifiers are cited in Requirements Traceability.
- **Source location**: The requested `Docs/PRD/Pass OS` path is absent. The approved
  repository corpus at `Docs/PRD/Pass OS .md Data Base` is used, consistent with the
  constitution. This path discrepancy changes no product decision.
- **Upstream/downstream dependencies**: Decision Register, PRD, domain terminology,
  configuration, architecture, data, contracts, UX, design system, screens,
  security, reporting, testing, deployment, operations, documentation, and AI
  handoff all require downstream review when R1 decisions change.
- **Scope**: Paid design-partner compound/community visitor access through PassOS
  Mobile for Android/iPhone, Admin Web, and the PassOS Platform Console.
- **Exclusions**: End-user User Web and Admin Mobile plus the items in Out of Scope.
- **Conflicts or proposed deviations**: No unresolved source contradiction changes
  active scope. Missing numerical and privacy-lifecycle targets are governed by the
  approval gates in OD-001 through OD-003 and MUST NOT be silently invented.

## Scope

### In Scope

- Tenant and organization provisioning, lifecycle, context, and isolation.
- Site, zone, access-point, direction, unit/household, relationship, role,
  permission, scoped authority, and entitlement configuration needed by R1.
- Resident mobile visitor-invitation creation and optional approval, followed by
  mobile guest or account-linked activation, Pass and QR Credential lifecycle,
  delivery tracking, native pass presentation, and recovery.
- Scanner enrollment, device approval/revocation, operator authentication, shift
  control, QR capture, policy evaluation, distinct outcomes, confirmation, and
  field-safe recovery.
- Entry/Exit Movement, occupancy derivation, reconciliation, restrictions, review,
  warning, override, incident, and append-only correction evidence.
- Controlled offline validation where explicitly enabled by approved risk policy.
- Notifications, operational dashboards, filters, exports, audit, privacy controls,
  subscriptions, entitlements, support sessions, imports, and bulk operations
  necessary to operate the pilot.
- Arabic and English, structural RTL/LTR, accessibility, approved white-label
  presentation, UAT, training, operational readiness, and release evidence.

### Application Boundaries

| Surface | R1 responsibility | Boundary |
|---------|-------------------|----------|
| PassOS Mobile for Android and iPhone | Resident visitor-invitation creation, invitation activation, Pass wallet and QR presentation, plus permission-controlled staff scanning and urgent operations | One distributable application for residents, pass holders, and client staff, with strictly separated resident/Pass and Staff authority; staff mode requires independent device/operator authorization |
| Client Control Center (Admin Web) | Client administrators provision assigned residents/users and staff, approve staff devices and exact scopes, decide resident visitor requests, view assigned properties read-only, and monitor aggregate access activity, subscription context, and support access | Client administrators cannot create tenants, compounds, sites, buildings, gates, custom roles, or manually issue visitor Passes; an approved visitor request is issued only by the governed server workflow, and all authority is tenant and organization scoped |
| PassOS Platform Owner Portal | Platform-owner-only client onboarding, tenant/compound/site/gate provisioning, packages, entitlements, global analytics, support, health, security visibility, and controlled limitation | This is a separate owner identity and dashboard boundary; property creation and platform-wide operations never appear in the client portal |
| Admin Mobile | Deferred or conditional limited foundation | No complete R1 application; promotion requires approved scope change |
| User Web | Not an R1 end-user surface | Existing implementation may remain temporarily for migration evidence but MUST NOT be required by an R1 user journey |

## Personas

| Persona | R1 responsibility and outcome |
|---------|-------------------------------|
| PassOS Owner | Initial platform owner who governs tenants, packages, platform roles, eligibility, limitation, platform audit, and operational health and may create additional governed platform roles |
| Platform Support Operator | Performs approved, visible, time-limited support within one tenant scope |
| Tenant Owner | Owns tenant-level commercial and lifecycle accountability without bypassing organization authority |
| Organization Owner | Accountable for organization go-live, governance, and high-risk approval |
| Organization Administrator | Configures organization, sites, people relationships, policies, and readiness |
| Security Administrator | Governs access security, devices, operators, restrictions, and policy publication |
| Site Manager | Operates assigned sites, access points, devices, and local readiness |
| Access Supervisor | Resolves Review outcomes, incidents, exceptions, and reconciliation within scope |
| Scanner Operator / Guard | Runs an assigned shift and executes clear gate actions using minimum necessary data |
| Resident / Owner / Property Renter / Authorized Host | Uses PassOS Mobile to create visitor invitations within an active relationship and assigned compound/site scope |
| Mobile Guest Visitor | Activates an invitation, completes required details, and presents a usable Pass through a bounded mobile guest session without creating a conventional password Account |
| Mobile User | Uses the Pass wallet, invitations, status, activity, and permitted self-service in PassOS Mobile |
| Privacy / Data Administrator | Controls purpose, masking, retention decisions, exports, and data-subject operations within authority |
| Billing Administrator | Views subscription, usage, capacity, and billing status without receiving access-policy authority |
| Auditor | Reviews immutable, scoped evidence without operational mutation rights |

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Configure a Pilot Organization (Priority: P1)

**Persona / goal**: The PassOS Owner provisions a subscribed client together with
its initial compound, site/building, gate, and client administrator as one audited
operation that is safe to continue into UAT.

**Business value**: Establishes the governed foundation on which every visitor and
gate workflow depends.

**Preconditions and trigger**: The PassOS Owner is authenticated in the separate
Platform Owner Portal and initiates guided client onboarding.

**Main flow**: Create the tenant/client, initial compound/organization,
site/building, gate/access point, and client-administrator account atomically; then
govern packages, policy, readiness, and later owner-controlled property changes.
The client administrator receives the assigned property inventory read-only and
can provision users and staff without mutating that inventory.

**Alternates / failure and recovery**: Save a governed draft, compare changes,
simulate policies, correct validation failures, or roll forward from a prior version.
Missing device, authority, policy, security, localization, accessibility, training,
test, or monitoring evidence blocks go-live and identifies its owner and next action.

**Access context**: Requires configuration permissions, organization/site-scoped
authority, applicable package entitlements, and explicit tenant/organization/site
context. Publications and readiness changes are audited with reason and before/after.

**Independent Test**: Configure one isolated pilot tenant from provisioning through
UAT-ready status and prove that every missing mandatory control blocks go-live.

**Acceptance Scenarios**:

1. **Given** an entitled pilot tenant, **when** authorized administrators complete
   all mandatory configuration and evidence, **then** the organization becomes
   eligible for UAT and its full versioned history is auditable.
2. **Given** any mandatory readiness item is missing or invalid, **when** go-live is
   requested, **then** the request is blocked with a safe explanation, owner, and
   next permitted action.
3. **Given** an administrator follows a cross-tenant link or switches context while
   editing, **when** the change is submitted, **then** no data crosses scope and the
   user must revalidate the active context before proceeding.

---

### User Story 2 — Create a Visitor Invitation (Priority: P1)

**Persona / goal**: An authorized Host creates a visitor invitation using Who →
When → Where → Details → Review → Send.

**Business value**: Replaces informal coordination with the shortest safe,
traceable visitor-access request.

**Preconditions and trigger**: The host has an active Identity relationship,
permission, scoped authority, entitlement, and invitation allowance in an active
tenant and organization; the host chooses Invite.

**Main flow**: Identify or revalidate the visitor, select time, site/access point,
purpose and permitted details, review approval and privacy implications, then send.

**Alternates / failure and recovery**: Save an allowed draft; route for approval;
correct invalid time/site/data; show limit, entitlement, relationship, restriction,
or authority blockers; retry failed delivery without duplicating the invitation.

**Access context**: Host invitation permission, relationship-derived authority,
package entitlement, and tenant/organization/site scope are mandatory. Creation,
changes, submission, and delivery attempts are audited.

**Independent Test**: A representative resident completes the PassOS Mobile flow
on Android or iPhone and produces one traceable invitation, scoped to an assigned
destination, whose recipient can activate it in PassOS Mobile without creating a
conventional password Account.

**Acceptance Scenarios**:

1. **Given** an eligible host and valid visitor request, **when** the host reviews and
   sends, **then** one invitation is created and either authorized or routed to the
   correct approval policy.
2. **Given** the host relationship or authority is no longer active, **when** the
   host submits, **then** submission is blocked without exposing restriction details.
3. **Given** notification delivery fails, **when** an authorized retry occurs,
   **then** delivery history is appended without duplicating the invitation.

---

### User Story 3 — Approve or Reject an Invitation (Priority: P1)

**Persona / goal**: An authorized approver reviews a request and approves, rejects,
or requests a permitted change.

**Business value**: Provides accountable risk control without disclosing unrelated
visitor information.

**Preconditions and trigger**: A pending request matches the approver's permission,
authority scope, entitlement, and current tenant/organization/site context.

**Main flow**: Review necessary context and risk, choose an allowed outcome, provide
a reason when required, and create a traceable approval decision.

**Alternates / failure and recovery**: Delegate or escalate only where policy allows;
expire requests outside the visit window; request permitted changes; block action
after authority/session revocation; preserve a safe next step if no approver exists.

**Access context**: Approval permission and matching scoped authority are required;
step-up authentication applies where risk policy requires. Views and decisions are
audited and privacy-minimized.

**Independent Test**: Process approval, rejection, requested change, expired-window,
and unauthorized-approver cases without exposing unrelated data.

**Acceptance Scenarios**:

1. **Given** a valid pending request and authorized approver, **when** approval is
   submitted, **then** the decision, reason, effective authority, and next lifecycle
   transition are recorded once.
2. **Given** approval arrives after the intended visit window, **when** it is
   submitted, **then** no usable Pass is silently issued and the request follows the
   configured expiry or reschedule path.
3. **Given** an approver lacks scope, **when** the queue or record is accessed,
   **then** unrelated visitor data and decision actions are unavailable and the
   attempt is auditable.

---

### User Story 4 — Issue, Deliver, and Present a Pass (Priority: P1)

**Persona / goal**: A Mobile Guest Visitor receives an app/deep link, activates a
bounded guest session, completes only required information, understands status, and
presents the QR Credential in PassOS Mobile.

**Business value**: Enables low-friction visitor arrival while preserving privacy
and separate Pass/Credential lifecycle control.

**Preconditions and trigger**: The invitation is authorized automatically or by an
approval decision; issuance policy and entitlement are active.

**Main flow**: Create a Pass, issue a separate QR Credential, deliver a secure
app/deep link, activate or resume the mobile session, collect required data and
acknowledgment, show validity/site/gate/instructions, and provide a fullscreen
high-contrast QR in Arabic or English.

**Alternates / failure and recovery**: Clearly handle pending, not-yet-valid,
expired, revoked, fully used, invalid, unavailable, and failed-delivery states;
permit approved print/save, resend, reissue, host contact, or support recovery.

**Access context**: Guest visitor access is app-link-bound and minimum-data; host/admin
management still requires permission, scope, and entitlement. Issuance, credential
rotation/revocation, presentation, acknowledgments, and delivery are auditable.

**Independent Test**: On representative Android and iPhone devices in Arabic and
English, a guest visitor installs/opens PassOS Mobile, activates, completes,
understands, and displays a valid Pass without assistance, while every unusable
state provides controlled recovery.

**Acceptance Scenarios**:

1. **Given** an authorized invitation, **when** issuance completes, **then** one Pass
   and a separate active QR Credential are traceably created and securely delivered.
2. **Given** a visitor changes language mid-flow, **when** the page direction changes,
   **then** entered data and current lifecycle state are preserved in structural RTL/LTR.
3. **Given** a revoked or fully used Pass, **when** its link opens, **then** no usable
   credential is shown and the next permitted action is explained safely.

---

### User Story 5 — Scan and Evaluate a Credential (Priority: P1)

**Persona / goal**: A Scanner Operator obtains a fast, explainable outcome at the
assigned access point.

**Business value**: Produces a secure Access Decision without collapsing capture,
decision, or physical Movement.

**Preconditions and trigger**: The Scanner Device is approved, the operator is
authenticated and assigned, a shift is active, and access-point/direction context is
confirmed; a QR is presented.

**Main flow**: Capture or resolve the QR, create a Scan Attempt, evaluate current
Credential, Pass, Identity, relationship, policy, restriction, location, time,
direction, device, operator, and usage state, then return ALLOW, DENY, REVIEW,
WARNING, or ERROR with a stable safe reason code.

**Alternates / failure and recovery**: Debounce duplicates; retry damaged/unreadable
or unknown QR safely; show bounded evaluating/slow states; block unauthorized device
or operator; escalate Review; acknowledge Warning; keep technical failure as ERROR.

**Access context**: Both device authorization and operator permission/authority are
required independently. The device, operator, shift, access point, direction,
network, policy version, Scan Attempt, decision, reason, and correlation are audited.

**Independent Test**: Exercise each canonical outcome and major denial reason while
proving that no Scan Attempt alone creates a Decision or Movement.

**Acceptance Scenarios**:

1. **Given** an eligible credential at the correct gate and time, **when** it is
   scanned, **then** an independent Scan Attempt and explainable ALLOW decision are
   recorded and confirmation is required.
2. **Given** an expired, revoked, used, wrong-gate, wrong-direction, wrong-time,
   restricted, or over-limit credential, **when** scanned, **then** the appropriate
   DENY or REVIEW reason and safe next action appear without sensitive disclosure.
3. **Given** a dependency fails or input is unreadable, **when** evaluation cannot
   establish a policy outcome, **then** the result is ERROR, never ALLOW or DENY.
4. **Given** a revoked device or unauthorized operator, **when** scanning is
   attempted, **then** validation is blocked and the security event is audited.

---

### User Story 6 — Confirm Entry or Exit (Priority: P1)

**Persona / goal**: A Scanner Operator confirms the real-world result of an ALLOW
decision as Entry, Exit, Did Not Enter, or Cancel where permitted.

**Business value**: Maintains accurate Movement and occupancy evidence instead of
misreporting scans as attendance.

**Preconditions and trigger**: A current ALLOW decision awaits confirmation in the
same authorized shift and access-point context.

**Main flow**: Show direction and consequence, accept explicit confirmation, create
the corresponding Movement once, update derived occupancy, clear visitor data, and
return the scanner to Ready.

**Alternates / failure and recovery**: Repeated confirmation is idempotent; timeout
releases temporary reservation; pass revocation between scan and confirmation causes
controlled reevaluation; wrong-direction action requires correction/reconciliation.

**Access context**: Confirmation permission, active operator assignment, and exact
tenant/site/access-point/direction scope are required. All actions and timeouts are
audited.

**Independent Test**: Confirm Entry and Exit, repeat submissions, timeout, cancel,
did-not-enter, intervening revocation, and wrong-direction recovery.

**Acceptance Scenarios**:

1. **Given** an ALLOW decision for Entry, **when** Entry is confirmed, **then** one
   Entry Movement is appended and occupancy changes from confirmed evidence only.
2. **Given** the same confirmation is submitted repeatedly, **when** duplicates are
   received, **then** only one Movement exists and all attempts remain traceable.
3. **Given** confirmation times out or the Pass is revoked before confirmation,
   **when** the operator acts, **then** temporary reservation is released and no
   unsafe Movement is silently created.

---

### User Story 7 — Operate with Weak or No Network (Priority: P1, Conditional)

**Persona / goal**: A Scanner Operator continues approved low-risk validation during
connectivity loss and understands all degraded-state limits.

**Business value**: Preserves controlled gate continuity without unrestricted local
acceptance or silent evidence loss.

**Preconditions and trigger**: Offline validation is explicitly enabled for the
organization, policy, access point, device, credential class, time window, and risk;
an encrypted, signed, scoped, unexpired bundle is present; connectivity degrades.

**Main flow**: Display bundle scope/version/issue/expiry/freshness, mark every result
OFFLINE, queue decisions and confirmations locally, expose queue health, then sync on
reconnect while preserving device event time and server receipt time.

**Alternates / failure and recovery**: Expired, missing, unauthorized, stale beyond
policy, or unverifiable bundle blocks offline validation; app restart restores the
queue; server conflict creates reconciliation evidence; high-risk flows remain online-only.

**Access context**: Device and operator remain separately authorized and locally
scoped. Bundle use, decisions, queue mutations, sync, conflicts, and reconciliation
are audited without overwriting original evidence.

**Independent Test**: Run an approved offline shift through restart, expiry,
reconnect, conflict, and reconciliation, and prove unauthorized offline acceptance
is impossible.

**Acceptance Scenarios**:

1. **Given** an approved fresh bundle, **when** the network fails, **then** permitted
   decisions are visibly offline, queued durably, and retain original event time.
2. **Given** a bundle expires during shift, **when** another credential is presented,
   **then** offline validation is blocked with an escalation path.
3. **Given** a queued result conflicts with a server-side revocation, **when** sync
   occurs, **then** both facts remain and a reconciliation item is created.

---

### User Story 8 — Reconcile Movement Evidence (Priority: P1)

**Persona / goal**: An Access Supervisor resolves missing exit, exit without entry,
late offline sync, duplicate acceptance, clock, capacity, occupancy, timeout, and
manual correction cases.

**Business value**: Restores operational truth without rewriting history.

**Preconditions and trigger**: A discrepancy rule or authorized report creates a
reconciliation item within the supervisor's scope.

**Main flow**: Review linked evidence, select a permitted correction and reason,
preview reporting/occupancy impact, approve or escalate as required, and append
correction evidence.

**Alternates / failure and recovery**: Insufficient authority, missing evidence,
high-risk correction, or stale context blocks action and routes to the responsible
role. Original Scan Attempts, Decisions, Confirmations, and Movements remain immutable.

**Access context**: Reconciliation permission, scoped authority, entitlement, and
step-up/approval where required. Views, decisions, reasons, before/after derived
state, and effective authority are audited.

**Independent Test**: Resolve every listed discrepancy and prove original evidence
is unchanged while reports and occupancy reflect the appended correction.

**Acceptance Scenarios**:

1. **Given** an Entry without Exit, **when** an authorized correction is approved,
   **then** correction evidence is appended and the original Movement is preserved.
2. **Given** the supervisor lacks site scope, **when** correction is attempted,
   **then** mutation is blocked and unrelated evidence is not exposed.
3. **Given** delayed offline data changes confidence, **when** it reconciles, **then**
   reports update freshness/confidence without silently changing prior evidence.

---

### User Story 9 — Revoke or Reschedule a Pass (Priority: P1)

**Persona / goal**: An authorized Host or Administrator changes or ends future access.

**Business value**: Keeps granted access aligned with current intent and risk while
preserving the lifecycle record.

**Preconditions and trigger**: A manageable Pass exists within the actor's permission,
authority, entitlement, tenant, organization, and site scope.

**Main flow**: Select reschedule or revoke, review impact, provide reason, trigger
reapproval where policy requires, rotate/revoke/reissue credentials, notify affected
users when configured, and preserve history.

**Alternates / failure and recovery**: Block changes to inactive/out-of-scope Passes;
handle notification failure separately; prevent an old credential from remaining
usable; require high-risk confirmation or approval.

**Access context**: Host-self-service or administrative permission plus matching
authority. Every status, policy, credential, and notification change is audited.

**Independent Test**: Reschedule and revoke across approval-required, delivery-
failure, already-used, and out-of-scope cases.

**Acceptance Scenarios**:

1. **Given** a future valid Pass, **when** it is rescheduled under a policy requiring
   reapproval, **then** access pauses until reapproved and old credentials cannot work.
2. **Given** a Pass is revoked, **when** its credential is presented, **then** the
   result reflects revocation and all prior history remains available.

---

### User Story 10 — Enroll and Revoke a Scanner Device (Priority: P1)

**Persona / goal**: A Security Administrator enrolls, approves, scopes, monitors,
and revokes Scanner Devices.

**Business value**: Ensures only governed hardware participates in access decisions.

**Preconditions and trigger**: The tenant is entitled and the administrator has
device-management permission and authority; a new, lost, compromised, unsupported,
or retired device requires action.

**Main flow**: Issue a short-lived enrollment method, receive and review request,
approve/reject, assign site/access-point scope, monitor health/update state, and revoke.

**Alternates / failure and recovery**: Expired enrollment, duplicate device, pending
approval, unsupported/critical update, lost device, or scope change blocks scanning
until safely resolved.

**Access context**: Device-management permission and site-scoped authority are
required; enrollment secret issuance, approval, assignment, health, and revocation
are privileged audited actions.

**Independent Test**: Enroll and approve one device, reject another, then remotely
revoke an active device and prove scanning stops.

**Acceptance Scenarios**:

1. **Given** a valid short-lived enrollment request, **when** an authorized admin
   approves and scopes it, **then** the device can enter operator login only in scope.
2. **Given** a device is revoked mid-shift, **when** the next scan is attempted,
   **then** scanning is blocked, queue safety is preserved, and an audit event exists.

---

### User Story 11 — Start, Handoff, and End an Operator Shift (Priority: P1)

**Persona / goal**: A Scanner Operator controls an accountable work shift.

**Business value**: Binds operational decisions to the actual authorized person,
device, place, direction, and time.

**Preconditions and trigger**: An approved device and assigned operator exist; the
operator authenticates to start or receive a handoff.

**Main flow**: Confirm device, site, access point, direction, network, bundle, and
queue; start shift; work; separately authenticate the receiving operator at handoff;
review unresolved queue/incidents; end with an auditable summary.

**Alternates / failure and recovery**: Block unauthorized/expired sessions; require
supervised force-close where permitted; preserve queue/incidents across handoff;
show missing bundle, wrong assignment, or critical update as blockers.

**Access context**: Operator permission and exact assignment scope plus any shift
entitlement are required. Login, context, handoff, force-close, and summary are audited.

**Independent Test**: Complete normal start/end, valid handoff, unauthorized handoff,
session expiry during scan, and force-close recovery.

**Acceptance Scenarios**:

1. **Given** an assigned operator and ready device, **when** context is confirmed,
   **then** an active shift binds all subsequent actions to that operator and scope.
2. **Given** a handoff, **when** the receiving operator authenticates, **then** the
   first shift closes, the second begins, and unresolved evidence remains visible.
3. **Given** session expiry during a scan, **when** further action is attempted,
   **then** privileged action stops and controlled reauthentication preserves evidence.

---

### User Story 12 — Handle Review, Warning, Override, and Incident (Priority: P1)

**Persona / goal**: An Access Supervisor resolves permitted exceptions without an
informal bypass; a Guard records an operational incident quickly.

**Business value**: Handles uncertainty and field events while retaining least
privilege, reasoned decisions, minimal exposure, and accountability.

**Preconditions and trigger**: A REVIEW/WARNING outcome or operational event occurs;
the actor has the required permission, authority, and entitlement.

**Main flow**: Show minimum necessary evidence, acknowledge Warning, route Review,
apply a policy-permitted override with reason/impact/expiry/approval, or capture a
fast incident and return to scanning.

**Alternates / failure and recovery**: Supervisor unavailable provides the approved
next action but never an Allow fallback; insufficient scope blocks override; severe
incidents escalate; sensitive restriction detail remains masked.

**Access context**: Review, override, restriction, and incident permissions are
separate and scoped. All views and actions are correlated and audited.

**Independent Test**: Exercise Review with/without supervisor, Warning acknowledgment,
allowed and prohibited override, sensitive restriction, and rapid incident capture.

**Acceptance Scenarios**:

1. **Given** REVIEW and an available scoped supervisor, **when** a permitted action
   is chosen, **then** its reason, authority, evidence, and resulting state are recorded.
2. **Given** no supervisor is available, **when** REVIEW occurs, **then** the scanner
   explains the approved escalation/recovery path and does not silently allow access.
3. **Given** an incident during scanning, **when** minimum required details are saved,
   **then** an incident is linked and the operator can safely return to Ready.

---

### User Story 13 — View Operational Reports and Audit Evidence (Priority: P1)

**Persona / goal**: Site Managers, Security/Privacy Administrators, Billing
Administrators, and Auditors view evidence appropriate to their role.

**Business value**: Supports gate operations, accountability, reconciliation,
privacy, commercial control, and trustworthy pilot evaluation.

**Preconditions and trigger**: The user is authenticated with report/export/audit
permission, scoped authority, and entitlement; they open a dashboard, report, or audit.

**Main flow**: Filter by permitted tenant/organization/site/access point/time and
view distinct Scan Attempts, Decisions, Entries, Exits, Open Entries, corrections,
occupancy, overrides, offline results, incidents, devices, usage, and audit evidence
with definitions, freshness, confidence, and drill-down.

**Alternates / failure and recovery**: Empty, delayed, stale, low-confidence,
restricted, large-export, and partial-generation states explain safe next actions;
sensitive exports require preview, confirmation, and step-up where required.

**Access context**: Visibility, export, billing, privacy, and audit rights remain
separate. Queries, views of sensitive fields, exports, and support access are audited.

**Independent Test**: Reconcile report values to source evidence and prove scans are
never represented as confirmed attendance or occupancy.

**Acceptance Scenarios**:

1. **Given** mixed attempts, decisions, and movements, **when** a report is opened,
   **then** each metric is distinct and shows definition, scope, freshness, confidence,
   filters, and evidence drill-down.
2. **Given** restricted fields, **when** a user lacks privacy/export authority,
   **then** fields remain masked or absent from search, report, and export.
3. **Given** delayed offline synchronization, **when** the dashboard is viewed,
   **then** freshness and confidence communicate the limitation without false certainty.

---

### User Story 14 — Govern Tenants, Entitlements, and Support (Priority: P1)

**Persona / goal**: Platform Super Administrator and Platform Support Operator
provision and support R1 tenants safely.

**Business value**: Operates the paid SaaS pilot without granting broad hidden access
or allowing billing failures to create unsafe gate behavior.

**Preconditions and trigger**: The platform actor has privileged permission,
authority, step-up authentication, and an approved purpose.

**Main flow**: Manage Customer Account and tenant lifecycle, environment, packages,
modules, entitlements, capacity, release eligibility, operational health, security
visibility, limitation/suspension, export/offboarding foundation, and platform audit;
open a purpose-bound, tenant-scoped, time-limited visible support session.

**Alternates / failure and recovery**: Entitlement or capacity limitation uses safe
configured behavior; billing/notification failure cannot alter authoritative access;
expired/revoked support sessions close immediately; suspension shows impact and recovery.

**Access context**: Platform permissions never imply organization-level authority.
Every support, entitlement, limitation, suspension, export, and security action is
privileged, scoped, reasoned, and audited.

**Independent Test**: Provision and entitle one pilot tenant, safely limit another,
and exercise visible support access without cross-tenant leakage or hidden persistence.

**Acceptance Scenarios**:

1. **Given** an approved package, **when** a tenant is provisioned and entitled,
   **then** only assigned modules/capacity are available and no permission is inferred.
2. **Given** a purpose-bound support request, **when** an authorized operator starts
   a session, **then** tenant, purpose, visibility, expiry, actions, and termination
   are explicit and audited.
3. **Given** billing failure or subscription expiry, **when** limitation policy runs,
   **then** commercial controls apply safely without converting system failure into
   an access entitlement or abrupt unsafe gate decision.

## Requirements *(mandatory)*

### Functional Requirements

#### Tenant and Organization Isolation

- **FR-TEN-001 [US1–US14]**: PassOS MUST scope every transactional record, user
  action, query, job, event, cache item, report, export, audit record, and file to its
  tenant and MUST deny access when tenant context is missing or mismatched.
- **FR-TEN-002 [US1, US13, US14]**: PassOS MUST keep tenant, organization,
  environment, and support-session context visible wherever a user could view or
  change scoped information.
- **FR-TEN-003 [US1, US13, US14]**: Cross-tenant links, searches, imports, exports,
  support actions, and context switches MUST reveal no unauthorized existence or data
  and MUST produce security evidence.

#### Authentication and Sessions

- **FR-AUTH-001 [US1–US3, US8–US14]**: Privileged users MUST authenticate through
  governed sessions, use MFA, and complete step-up authentication for actions whose
  approved risk policy requires it.
- **FR-AUTH-002 [US5, US7, US10, US11]**: Scanner Device authentication and Scanner
  Operator authentication MUST be independent and both MUST remain valid for scanning.
- **FR-AUTH-003 [US3, US6, US11, US14]**: Session expiry, revocation, logout, and
  handoff MUST stop further privileged action while preserving in-progress evidence
  and offering controlled reauthentication.

#### Unified Mobile Application

- **FR-MOB-001 [US2, US4, US5–US7, US9–US12]**: PassOS MUST provide one supported
  mobile application on Android and iPhone for end users and client staff.
- **FR-MOB-002 [US2, US4, US9]**: Authorized residents/end users MUST be able to
  create visitor invitations for only their assigned compound/site/gates, activate
  received invitations, view Pass status, recover onto a permitted replacement
  device, and present QR Credentials without depending on User Web. Privileged
  approvals and Pass changes remain server-governed.
- **FR-MOB-003 [US5–US7, US10–US12]**: Staff capabilities MUST appear only after
  current permission, scoped authority, entitlement, device approval, assignment,
  operator authentication, and shift requirements are satisfied.
- **FR-MOB-004 [US4, US5]**: A person who is both a Pass holder and authorized staff
  MAY switch between Pass and Staff modes without combining their authorization
  contexts or exposing visitor data across modes.
- **FR-MOB-005 [US2, US4]**: A temporary visitor MUST be able to activate a
  purpose-bound, expiring guest session from an invitation without creating a
  conventional password Account.
- **FR-MOB-006 [US2, US4, US9]**: Mobile app links MUST recover safely when the app
  is absent, newly installed, signed out, expired, revoked, already activated, or
  opened on a replacement device.
- **FR-MOB-007 [US2, US4, US5–US7]**: Security-sensitive local mobile data MUST use
  platform-protected storage, minimum-data caching, explicit lifecycle clearing,
  and screenshot/screen-capture controls where supported and appropriate.
- **FR-MOB-008 [US2, US4, US5–US7, US9–US12]**: Critical mobile journeys MUST have
  equivalent Arabic/English behavior, structural RTL/LTR, accessibility, text
  scaling, non-color status, and controlled offline/error recovery on both platforms.

#### Authorization, Authority, and Entitlement

- **FR-AUTHZ-001 [US1–US14]**: Every protected action MUST evaluate permission,
  scoped authority, entitlement, tenant, organization, site/access-point where
  applicable, lifecycle state, and required step-up independently.
- **FR-AUTHZ-002 [US1, US2, US10, US14]**: Role templates MAY bundle permissions but
  MUST NOT themselves create Authority or Entitlement; payment state MUST NOT create
  access entitlement.
- **FR-AUTHZ-003 [US2, US3, US8, US12, US14]**: Revoked, expired, out-of-scope, or
  insufficient authority MUST take effect before the next protected action and MUST
  fail securely without exposing unrelated data.

#### Accounts, Identities, and Relationships

- **FR-ID-001 [US2, US4]**: An Identity MUST be creatable and usable for visitor
  access without an Account; Account lifecycle MUST remain separate.
- **FR-ID-002 [US1, US2]**: Units, households, host/resident relationships,
  verification state, validity, and organization scope MUST govern host eligibility.
- **FR-ID-003 [US2, US9]**: Reinviting a prior visitor MUST revalidate current
  relationship, restriction, required data, and policy rather than copying old eligibility.

#### Invitations and Approvals

- **FR-INV-001 [US2]**: The host flow MUST support Who → When → Where → Details →
  Review → Send and validate tenant/organization state, host eligibility, site/access
  point, time, limits, restrictions, required data, approval, and delivery channel.
- **FR-INV-002 [US3]**: Invitation approval MUST support approve, reject, and
  policy-permitted requested changes with reason, effective authority, decision time,
  and minimum necessary visitor context.
- **FR-INV-003 [US2, US3]**: An unavailable approver, expired visit window, or failed
  delivery MUST produce a controlled pending, expiry, escalation, reschedule, or retry
  path and MUST NOT silently authorize access.

#### Pass Lifecycle

- **FR-PASS-001 [US4]**: An authorized invitation MUST produce a Pass with a lifecycle
  independent of Invitation, payment, and QR Credential state.
- **FR-PASS-002 [US4, US9]**: Pass states MUST include all approved pending, not-yet-
  valid, active, expired, revoked, fully-used, cancelled, and unavailable behaviors
  with safe recovery where permitted.
- **FR-PASS-003 [US9]**: Reschedule, extension, revoke, and reissue MUST preview
  impact, require reason, trigger reapproval where policy requires, preserve history,
  and update credentials and notifications consistently.

#### QR Credential Lifecycle and Presentation

- **FR-CRED-001 [US4, US5]**: A Pass MUST be represented by one or more historical
  QR Credentials whose issuance, validity, usage, rotation, and revocation are separate.
- **FR-CRED-002 [US4]**: The accountless pass MUST display a secure minimum-data QR,
  clear status, validity, organization, site/gate, instructions, language control,
  and a fullscreen high-contrast presentation on responsive devices.
- **FR-CRED-003 [US4, US5, US9]**: Credential policy MUST enforce configured replay,
  expiry, revocation, location, direction, time-window, and one-time/count limits and
  MUST render old credentials unusable after required rotation or revocation.

#### Scanner Device, Operator, Shift, and Capture

- **FR-SCAN-001 [US10]**: Device enrollment MUST use a short-lived controlled method,
  approval/rejection, assignment, health/update status, suspension, loss, and remote
  revocation; revoked or unsupported devices MUST NOT scan.
- **FR-SCAN-002 [US11]**: A shift MUST bind an authenticated operator to an approved
  device, tenant, organization, site, access point, direction, network state, offline
  bundle, and queue; handoff requires separate operator authentication.
- **FR-SCAN-003 [US5]**: Capture MUST support camera permission recovery, damaged or
  unreadable QR recovery, rapid duplicate suppression, bounded evaluating/slow states,
  minimum-data outcome display, and automatic sensitive-data clearing.

#### Policy Evaluation and Reason Codes

- **FR-POL-001 [US5]**: Evaluation MUST use current Pass, Credential, Identity,
  relationship, restriction, policy version, time, location, direction, device,
  operator, usage, and capacity/occupancy state applicable to the decision.
- **FR-POL-002 [US1, US5]**: Access policies MUST be versioned and support governed
  validation, simulation, approval, publication, comparison, and roll-forward recovery.
- **FR-POL-003 [US5, US12]**: Every nontrivial outcome MUST have a stable governed
  reason code and a safe operator message that does not reveal sensitive rules or data.

#### Access Decisions

- **FR-DEC-001 [US5]**: Each captured presentation MUST create a Scan Attempt
  independently before any Access Decision and MUST correlate attempt, evidence,
  policy version, result, reason, and timing.
- **FR-DEC-002 [US5, US12]**: Canonical decision outcomes MUST distinguish ALLOW,
  DENY, REVIEW, WARNING, and ERROR; OFFLINE MUST identify evaluation mode and MUST
  NOT disguise the underlying outcome.
- **FR-DEC-003 [US5]**: Exception, timeout, invalid configuration, unavailable
  dependency, unknown or unreadable QR, or insufficient evidence MUST NOT fall back
  to ALLOW or be mislabeled as a policy DENY.

#### Confirmation and Idempotency

- **FR-CONF-001 [US6]**: ALLOW MUST require explicit Entry, Exit, Did Not Enter, or
  Cancel confirmation where permitted before physical Movement is recorded.
- **FR-CONF-002 [US6]**: Confirmation MUST be idempotent and MUST protect against
  repeated submission, retry, double-tap, and concurrent processing.
- **FR-CONF-003 [US6]**: Confirmation timeout MUST release temporary reservations;
  material policy, revocation, device, operator, or context change before confirmation
  MUST trigger controlled reevaluation or block.

#### Movement, Occupancy, and Reconciliation

- **FR-MOV-001 [US6]**: Entry and Exit MUST be separate immutable Movement evidence;
  occupancy and attendance MUST derive only from confirmed Movements plus governed
  append-only corrections.
- **FR-MOV-002 [US8]**: Reconciliation MUST cover missing exit, exit without entry,
  late offline sync, duplicate acceptance, device clock, capacity/occupancy mismatch,
  timeout, and manual correction with reason and impact preview.
- **FR-MOV-003 [US8, US13]**: Corrections MUST append evidence and update derived
  views without overwriting original Scan Attempts, Decisions, Confirmations, or Movements.

#### Offline Validation and Synchronization

- **FR-OFF-001 [US7]**: Offline validation MUST be disabled by default and enabled
  only by explicit approved organization, access-point, pass-policy, device,
  time-window, cache/key, and risk controls.
- **FR-OFF-002 [US7]**: An offline bundle MUST be encrypted, signed, scoped,
  versioned, expiring, freshness-visible, and unusable outside its authority or expiry.
- **FR-OFF-003 [US7, US8]**: Offline decisions and confirmations MUST be durably
  queued across restart, visibly counted, synchronized on reconnect, preserve device
  event and server receipt time, and create conflict/reconciliation evidence without overwrite.

#### Restrictions, Reviews, Overrides, and Incidents

- **FR-RES-001 [US5, US12]**: Restriction evaluation MUST affect access according to
  approved policy while revealing only the minimum safe reason and next action.
- **FR-RES-002 [US12]**: Review, Warning acknowledgment, and Override MUST be distinct;
  overrides require permitted authority, reason, scope, consequence, effective time,
  approval where configured, audit, and expiry or remediation where temporary.
- **FR-RES-003 [US12]**: Operators MUST be able to capture a minimum necessary
  operational incident, link it to relevant evidence, escalate by severity, and
  return safely to scanning.

#### Notifications and Delivery

- **FR-NOT-001 [US2, US4, US9]**: Invitations, approvals, Pass delivery, changes,
  revocation, and configured operational events MUST create channel-specific delivery
  evidence with status and retry history.
- **FR-NOT-002 [US2, US4]**: Notification retries MUST be bounded and duplicate-safe;
  delivery failure MUST NOT duplicate lifecycle records or change access truth.
- **FR-NOT-003 [US14]**: Messaging or notification provider failure MUST remain
  isolated from authoritative Access Decisions and Movements.

#### Configuration Governance

- **FR-CFG-001 [US1]**: Tenant variation MUST use governed modules, templates,
  policies, feature flags, terminology, localization, branding, and versioned
  configuration rather than customer-specific code branches.
- **FR-CFG-002 [US1]**: Configuration inheritance and overrides MUST preserve
  security, privacy, accessibility, audit, tenant isolation, and semantic status floors.
- **FR-CFG-003 [US1]**: Draft, validation, simulation, approval, publication,
  comparison, archive, and rollback-as-new-version MUST be traceable and recoverable.

#### Reporting and Analytics

- **FR-REP-001 [US13]**: Reports MUST distinguish Scan Attempts, Access Decisions,
  confirmed Entries, confirmed Exits, Open Entries, corrections, occupancy,
  overrides, offline results, incidents, and device status.
- **FR-REP-002 [US13]**: Every dashboard/report MUST expose permitted scope, date
  range, filters, metric definition, freshness, confidence, and evidence drill-down.
- **FR-REP-003 [US13]**: Exports MUST be tenant-safe, permission/authority/
  entitlement checked, bounded or asynchronous where large, status-visible, masked,
  auditable, and recoverable after partial failure.

#### Audit and History

- **FR-AUD-001 [US1–US14]**: Every privileged change, approval, override, Access
  Decision, confirmation, configuration publication, export, support session,
  security action, and correction MUST create append-oriented audit evidence.
- **FR-AUD-002 [US1–US14]**: Audit evidence MUST record actor, effective authority,
  timestamp, tenant/scope, source surface, action/target, reason, correlation, and
  applicable before/after values.
- **FR-AUD-003 [US8, US13]**: Corrections MUST add evidence; no authorized workflow
  may silently rewrite or delete historical access evidence.

#### Privacy and Controlled Data Handling

- **FR-PRIV-001 [US2, US4, US5, US13]**: Collection and display MUST be limited to
  configured purpose and role; QR payloads, scanner outcomes, logs, telemetry,
  analytics, search, and exports MUST exclude unnecessary personal data.
- **FR-PRIV-002 [US3, US5, US12, US13]**: Sensitive fields and restriction reasons
  MUST be masked by default and revealed only with explicit scoped authority and audit.
- **FR-PRIV-003 [US13, US14]**: Sensitive export and offboarding MUST require scope
  preview, purpose, confirmation, step-up/approval where required, delivery controls,
  and complete audit; retention follows the approved open decision.

#### Subscription, Entitlement, and Safe Limitation

- **FR-SUB-001 [US1, US14]**: Packages, modules, usage, capacity, grace, limitation,
  and suspension MUST be versioned, server-enforced, visible, and separate from permission.
- **FR-SUB-002 [US2, US14]**: Entitlement/capacity failure MUST give an authorized
  next action and MUST NOT silently enable a module or infer permission.
- **FR-SUB-003 [US5, US14]**: Billing, analytics, or subscription-system failure MUST
  NOT corrupt an established access decision; planned limitation behavior MUST be
  risk-reviewed so gates do not fail unsafely.

#### Tenant-Scoped Support

- **FR-SUP-001 [US14]**: Support sessions MUST name one tenant, approved purpose,
  requester/approver, permitted actions, start, expiry, visible indicator, and reason.
- **FR-SUP-002 [US14]**: Support authority MUST NOT derive from platform role alone;
  step-up and explicit tenant-scoped grant are required for privileged tenant access.
- **FR-SUP-003 [US13, US14]**: Session creation, viewing, mutation, extension,
  revocation, expiry, export, and termination MUST be visible and auditable.

#### Internationalization

- **FR-I18N-001 [US1–US14]**: Arabic and English MUST have functional parity across
  all R1 critical flows, and users MUST be able to select the supported language at
  appropriate entry points.
- **FR-I18N-002 [US4, US5, US13]**: RTL/LTR MUST be structural and correctly handle
  mixed-direction names, phone numbers, identifiers, dates, time, numerals,
  truncation, tables, charts, forms, QR presentation, and scanner terminology.
- **FR-I18N-003 [US1–US14]**: Tenant terminology MAY alter approved presentation
  labels but MUST NOT alter canonical stored meaning or scanner outcome semantics.
  The canonical term `Tenant` is reserved for the SaaS isolation boundary;
  community occupants use `Resident`, `Owner`, or `Property Renter` in governed
  presentation terminology.

#### Accessibility

- **FR-ACC-001 [US1–US14]**: R1 web experiences MUST meet the approved WCAG 2.2 AA
  target across applicable critical journeys.
- **FR-ACC-002 [US1–US14]**: Interfaces MUST support keyboard, visible focus,
  logical focus order, screen readers, text scaling, contrast, reduced motion,
  non-color status, and meaningful labels/instructions.
- **FR-ACC-003 [US4–US7, US10–US12]**: Visitor and scanner critical actions MUST use
  large practical targets; scanner results MUST use text and icon/shape plus sound
  and haptics where supported, without making either sensory channel mandatory.

#### Operational Readiness and Support

- **FR-OPS-001 [US1]**: Go-live MUST require approved scope, configuration,
  security/privacy review, tenant-isolation evidence, UX/accessibility/Arabic
  validation, performance benchmarks, testing, monitoring, runbooks, training, UAT,
  recovery, support, and accountable approval.
- **FR-OPS-002 [US10–US14]**: R1 operations MUST cover tenant/site onboarding,
  device provisioning/replacement/loss, shift operations, incidents, service
  degradation, backup/restore, offboarding, and escalation playbooks.
- **FR-OPS-003 [US1, US13, US14]**: Release approval MUST satisfy the constitution's
  defect, regression, security, tenancy, accessibility, localization, performance,
  offline-when-enabled, recovery, monitoring, documentation, and audit gates.

### Business Rules and Invariants

1. Account is not Identity; an Identity may exist without an Account.
2. Role is not Permission or Authority; Entitlement is not Permission.
3. Pass is not QR Credential; one Pass may have credential history.
4. Scan Attempt is not Access Decision; Access Decision is not confirmed Movement.
5. Movement is not Occupancy; occupancy derives from confirmed Movement and
   controlled correction evidence.
6. Payment state is not access entitlement.
7. Scanner Device authorization is separate from Scanner Operator authorization.
8. Technical failure is ERROR and MUST NOT be translated into ALLOW or DENY.
9. ALLOW alone never records physical entry or exit.
10. Entry and Exit are directionally distinct and confirmation is idempotent.
11. Online evaluation is authoritative by default; offline is explicit and risk-based.
12. Historical and audit corrections append evidence rather than rewrite it.
13. Tenant variation occurs through governed configuration, never customer forks.
14. White-label settings cannot change status semantics, QR readability, safety, or
    accessibility.

### Key Business Entities

| Concept | Business meaning and boundary |
|---------|-------------------------------|
| Customer Account | Commercial relationship; not a tenant, Identity, permission, or access entitlement |
| Tenant | Top isolation boundary containing one or more organizations |
| Organization / Site / Zone / Access Point | Governed operational hierarchy and authority context |
| Account | Authentication-capable user record; separate from real-world Identity |
| Identity | Person or subject that may exist accountlessly and hold relationships |
| Relationship / Unit / Household | Time-bounded business connection establishing context, not automatic permission |
| Role / Permission / Authority / Entitlement | Separate answers to grouping, allowed action, scoped power, and purchased capability |
| Invitation / Approval | Request and governed decision preceding Pass issuance |
| Pass / QR Credential | Access grant and its separately controlled presentation mechanism |
| Scanner Device / Operator / Shift | Independently authorized equipment, person, and bounded operational session |
| Scan Attempt / Access Decision / Confirmation / Movement | Capture evidence, policy result, operator assertion, and confirmed physical event |
| Restriction / Review / Override / Incident | Risk evidence and governed exception/operational workflows |
| Offline Bundle / Queue / Sync Conflict | Scoped degraded-mode policy evidence, pending local events, and reconciliation evidence |
| Configuration Version | Draft-to-published governed behavior snapshot with append-only recovery history |
| Audit Event | Append-oriented evidence of actor, authority, action, target, context, reason, and change |

## UX and Screen-State Requirements

Every applicable screen, panel, list, dialog, pass, and scanner state MUST define the
following states instead of leaving them implicit:

| State | Required behavior |
|-------|-------------------|
| Default | Show current context, state, and one dominant primary action where a task is available |
| Loading / evaluating | Preserve context, announce progress accessibly, and use a bounded slow-response state |
| Empty / filtered empty | Distinguish no data, no matching data, no permission, no entitlement, and lifecycle blocker |
| Success | Confirm the result, effective scope/time, audit consequence, and safe next action |
| Validation error | Identify the affected field/rule and correction without clearing valid input |
| Permission / authority / entitlement restricted | Explain the missing condition or responsible role without exposing protected data |
| Read-only / archived / inactive | Identify why mutation is unavailable and whether recovery or reactivation is permitted |
| Offline / stale / unsynchronized | Remain visibly distinct; show freshness, queue state, scope, and permitted recovery |
| Network / system error | Remain ERROR rather than a policy result; preserve safe retry or escalation |
| Warning / destructive | Show scope, consequence, effective time, reason, approval/audit impact, and confirmation |
| Recovery / escalation | Name the next permitted action, responsible role, or missing condition; no dead end or bypass |

Additional binding interaction rules:

- Action precedes lengthy explanation and each task state SHOULD have one primary action.
- Tenant, organization, site, zone, access point, direction, environment, and support
  session MUST remain visible whenever relevant to a decision or mutation.
- Offline, stale, queued, revoked, restricted, degraded, demo/live, and support states
  MUST NOT be hidden by branding or visual simplification.
- Status uses text and icon/shape in addition to color. Scanner outcomes use sound
  and haptics where supported, but the task remains usable without either.
- High-risk/destructive changes show impact before confirmation and preserve history.
- Mobile Pass screens minimize complexity and data collection; Staff scanner screens prioritize
  field speed and minimum exposure; administrative pages prioritize context,
  validation, preview, authority, history, and auditability.
- White-label colors and tokens MUST be validated for QR readability, semantic
  status integrity, accessibility, and Arabic/RTL behavior before publication.

## Security and Privacy Acceptance Requirements

| Security scenario | Acceptance behavior |
|-------------------|---------------------|
| Tenant isolation / cross-tenant link | Access is denied without revealing existence; no data is returned or mutated; attempt is correlated and audited |
| Least privilege / escalation attempt | Permission, authority, entitlement, lifecycle, and step-up checks deny excess capability independently |
| MFA, step-up, session expiry/revocation | Privileged action requires current assurance; expiry/revocation stops action while preserving evidence and recovery |
| Device enrollment / lost or revoked device | Short-lived enrollment and scoped approval are required; revocation blocks scanning and remains auditable |
| Scanner Operator authorization | Device approval alone is insufficient; an authenticated, assigned operator and active shift are required |
| Input validation / rate limiting / secure errors | Invalid or excessive input is safely rejected with stable reason/error behavior and no internal or personal-data disclosure |
| QR replay, screenshot reuse, expiry, or revocation | Current policy is evaluated; replay/usage limits are atomic; old or revoked credential cannot be accepted |
| One-time/count-limited concurrent scans | At most the permitted count can be reserved/confirmed across gates; competing outcomes remain traceable |
| Idempotent confirmation | Retries create at most one Movement for the same confirmation intent |
| Offline-bundle expiry or unauthorized scope | Offline validation is blocked; ERROR/OFFLINE recovery is shown; no unrestricted local acceptance occurs |
| Offline sync conflict | Device event and server receipt times plus both conflicting facts are preserved for reconciliation |
| Sensitive export | Scope, purpose, fields, masking, impact, step-up/approval, delivery, and audit controls apply before release |
| Support-session access | Session is purpose-bound, tenant-scoped, time-limited, visible, privileged, revocable, and fully audited |
| Audit completeness | Required actor, effective authority, time, scope, source, reason, correlation, and before/after evidence is present |
| Personal-data minimization / masking | Only policy-required data appears; sensitive fields remain masked in UI, QR, logs, telemetry, analytics, and export by default |
| Secret exposure attempt | No plaintext secret or credential appears in content, errors, logs, exports, QR, or client-visible diagnostic output |
| Dependency/system failure | Failure is ERROR and cannot silently become ALLOW, DENY, Movement, or entitlement |

## Accessibility and Localization Requirements

- Arabic and English critical R1 journeys MUST have equal content completeness,
  functional behavior, validation, recovery, testing, and support documentation.
- RTL/LTR direction MUST change structure, reading/navigation order, alignment,
  directional icons, drawers, breadcrumbs, forms, tables, charts, and scanner layout.
- Mixed Arabic/Latin names, phone numbers, email, identifiers, QR codes, dates,
  times, numerals, and tenant terminology MUST remain understandable and uncorrupted.
- Date/time presentation MUST identify the applicable organization/site timezone
  where ambiguity affects invitation, validity, scan, audit, or report meaning.
- All critical flows MUST meet WCAG 2.2 AA acceptance, including keyboard operation,
  visible focus, logical focus order, screen-reader name/state/value, text scaling,
  contrast, reduced motion, non-color status, and understandable error association.
- Visitor and scanner primary controls MUST meet the approved approximately 44×44
  CSS-pixel minimum target and remain practical for gloves and field use.
- QR presentation MUST retain required quiet space, contrast, scaling, and clarity
  under approved branding in both languages and on representative small/old devices.

## Reporting and Analytics Requirements

- Operational views MUST expose Successful Scan Rate, Scan Decision Latency,
  Entry/Exit Accuracy, Occupancy Accuracy, Device Availability, Offline Validation
  Success, gate throughput, queue length, invitation status, delivery, incidents,
  overrides, reconciliation, and pilot outcomes as applicable.
- Each metric MUST have a governed definition, source event/evidence type, scope,
  filters, timezone, refresh timestamp, confidence, and permitted drill-down.
- Scan Attempts, Access Decisions, Confirmations, Movements, attendance, and occupancy
  MUST remain separately counted and labeled.
- Delayed offline data, incomplete reconciliation, degraded devices, or partial
  source availability MUST lower or qualify confidence rather than create false certainty.
- Exports MUST preserve definitions, scope, time range, generation status, masking,
  and audit evidence and MUST not expose fields hidden in the source view.
- Billing and subscription reports MAY show commercial status but MUST NOT imply
  access permission or confirmed Movement.

## Non-Functional and Operational Requirements *(mandatory)*

### Performance

Approved Phase 7 usability targets apply: pass status is understood within 5
seconds; QR is found within 3 seconds; a common host invitation is created in under
60 seconds; a repeat visitor is invited in under 30 seconds; and a trained operator
identifies the next scanner action within 2 seconds in representative usability tests.

The PRD proposes, but does not finally approve, P95 Access Decision latency at 2
seconds, P99 at 5 seconds, standard filtered lists within 3 seconds, and a 99.9%
availability profile. These MUST remain benchmarks for validation, not production
commitments, until the following decision is approved:

- **NFR-PERF-001**: The PRD proposal values are provisional pilot benchmarks, not
  contractual commitments. During planning, Product, Architecture, QA, and the Pilot
  Owner MUST define the complete measurable benchmark set for QR display readiness,
  decode/submission, Access Decision, confirmation, scanner return-to-ready,
  dashboards, search/filtering, exports, imports, synchronization throughput,
  concurrent scanners, and large-tenant datasets. The set MUST be approved before
  implementation freeze and revalidated before go-live.

Every approved target MUST state workload, dataset, tenant/site/gate/scanner mix,
percentile or completion measure, start/end boundary, degraded-mode expectation,
monitoring signal, and acceptance-test method.

### Reliability and Recovery

- **NFR-REL-001**: Retries MUST be bounded, idempotent, backed off where appropriate,
  and protected against duplicate invitations, Passes, Credentials, Decisions,
  Confirmations, Movements, notifications, exports, and configuration publications.
- **NFR-REL-002**: Single-use, count-limited, replay-sensitive, reservation,
  capacity, and occupancy decisions MUST be atomic under concurrent scanners.
- **NFR-REL-003**: Local offline queue evidence MUST survive approved application
  restart, temporary power/network loss, handoff, and retry without silent loss.
- **NFR-REL-004**: Messaging, payment, analytics, reporting, and notification
  failures MUST remain isolated from authoritative access truth.
- **NFR-REL-005**: Backup, restore, service recovery, and disaster-recovery exercises
  MUST prove no silent loss of access, audit, configuration, or Movement evidence.
- **NFR-REL-006**: R1 makes no contractual availability or recovery commitment from
  this specification. During planning, Product, Operations, Security, Architecture,
  and the Pilot Owner MUST define measurable availability, recovery-time,
  recovery-point, backup-retention, restore-verification, and degraded-mode objectives
  for pilot-critical services and scanner operations. These objectives MUST be
  approved before implementation freeze and proven before go-live.

### Scalability

- **NFR-SCALE-001**: Acceptance testing MUST include multiple isolated tenants,
  multiple organizations/sites/gates per tenant, multiple simultaneous scanners,
  and representative large Identity, Invitation, Pass, Movement, and Audit histories.
- **NFR-SCALE-002**: Lists and exports MUST use bounded results; user-facing bulk
  work MUST expose preview, asynchronous progress where required, partial success,
  per-item error reporting, retry, and controlled recovery.
- **NFR-SCALE-003**: Background work and cached results MUST remain tenant-safe,
  observable, bounded, duplicate-safe, and recoverable.

### Observability

- **NFR-OBS-001**: Every critical invitation-to-Movement flow MUST carry a correlation
  reference across user actions, delivery, Scan Attempt, Decision, Confirmation,
  Movement, notification, report, and audit.
- **NFR-OBS-002**: Critical services and workflows MUST expose structured privacy-
  minimized logs, metrics, traces, health/dependency status, and actionable alerts.
- **NFR-OBS-003**: Operations MUST monitor queue depth, device health/connectivity,
  offline-bundle freshness, notification delivery, latency, errors, data-store
  performance, security events, and synchronization/reconciliation status.
- **NFR-OBS-004**: Monitoring gaps, stale data, and alert suppression MUST be visible
  and MUST block go-live where they affect a critical safety or recovery path.

### Privacy Lifecycle

- **NFR-PRIV-001**: R1 MUST minimize collection and MUST NOT apply an undocumented
  deletion schedule. Before production personal data is processed, the accountable
  Privacy Owner, with Security and Product review, MUST approve purpose-specific
  retention, archival, deletion/anonymization, legal-hold, export-expiry,
  offline-queue cleanup, and audit-evidence schedules.
- **NFR-PRIV-002**: Until that decision is approved, R1 MUST minimize collection,
  prohibit undocumented deletion, keep retention configurable but unpublished, and
  block production reliance on an assumed schedule.

### Operational Readiness and Release Quality

- The delivery sequence is Specification → Plan → Tasks → Implementation →
  Verification → Documentation → Release Review.
- CI and release evidence MUST cover applicable build/quality checks, unit,
  integration, contract, UI, end-to-end, tenancy, authorization, security,
  accessibility, Arabic/English, offline, concurrency, recovery, regression, smoke,
  load, stress, scalability, migration/recovery, and post-deployment verification.
- Critical defects MUST be resolved. High-severity defects MUST be fixed or formally
  accepted with accountable risk evidence. Flaky required tests cannot be silently retried.
- Monitoring, alerts, secrets/configuration control, backup/restore, rollback or
  compensating recovery, runbooks, training, UAT, support, documentation, and audit
  evidence MUST be active before production approval.

## External-System Dependencies at the Business Level

| Dependency | Required product behavior |
|------------|---------------------------|
| Authentication / identity assurance provider | Authenticates governed users and supplies assurance/session state; outage fails privileged actions securely |
| Messaging and notification channels | Deliver secure invitation/pass/operational communications with status and bounded retry; failure cannot alter access truth |
| Approved time source and organization/site timezone data | Supports consistent validity, event ordering, offline evidence, and audit interpretation |
| Scanner camera and device capabilities | Capture QR and field feedback on approved pilot devices; capability/permission failure has explicit recovery |
| Customer roster/import source | Supplies authorized Identity/relationship data through validated, previewed, tenant-safe import with partial-result evidence |
| Export delivery destination | Receives approved masked exports through controlled, expiring, audited delivery |
| Commercial billing reference | Supplies billing/subscription status while remaining separate from permission, authority, and Access Decision |

No external dependency may become an implicit source of tenant authority or silently
override PassOS policy. Exact vendor, protocol, endpoint, infrastructure, and
deployment choices belong in planning.

## Edge Cases

| Edge case | Expected R1 behavior |
|-----------|----------------------|
| Visitor has no Account | Create/use an accountless Identity and secure link; do not force registration |
| Host relationship expires after invitation creation or authority is revoked before arrival | Re-evaluate current eligibility at protected transitions and scan; pause, revoke, deny, or route review per policy with safe recovery |
| Approval is required but approver is unavailable | Remain pending and show configured escalation/reschedule/expiry; never auto-approve |
| Approval occurs after visit window | Do not issue a usable Pass for the elapsed window; expire or require reschedule/reapproval |
| Old/small visitor device or language switch mid-flow | Preserve data/state; render responsive QR and structural RTL/LTR; expose print/save/support only where allowed |
| Notification delivery fails | Preserve invitation/Pass truth, append delivery failure, and allow bounded authorized retry |
| QR damaged, partially visible, unknown, or camera permission absent | Show capture/permission recovery and ERROR/unknown behavior; do not create false DENY or Movement |
| QR screenshot reused or rapidly scanned | Apply replay/usage policy and duplicate suppression while preserving independent evidence where needed |
| Two gates scan one single-use credential concurrently | Atomic policy permits no more than allowed usage; all competing attempts and results remain traceable |
| Correct Pass at wrong gate/direction/time or before start | Return governed DENY/REVIEW with stable reason and safe next action |
| Pass expires during evaluation | Decision uses governed evaluation-time semantics and records evidence; no silent extension |
| Pass revoked between scan and confirmation | Reevaluate/block confirmation according to policy; release reservation; create no unsafe Movement |
| Confirmation omitted or times out | Release reservation and create no Movement; route to retry/reconciliation as permitted |
| Operator confirms wrong direction | Preserve original confirmation; require scoped append-only correction/reconciliation |
| Entry lacks Exit or Exit has no open Entry | Create reconciliation evidence; never fabricate or overwrite a Movement |
| Device loses network during evaluation | Do not mix online and offline truth silently; use approved offline path or ERROR/retry/escalation |
| Offline bundle expires during shift | Stop offline validation, preserve queue, show blocker and approved recovery |
| Device reconnects with queued decisions | Synchronize idempotently, preserve both timestamps, expose progress, and create conflicts for reconciliation |
| Offline decision conflicts with server revocation | Preserve both facts; flag confidence/impact and require governed reconciliation |
| Scanner restarts with local queue | Restore queue and scope safely before new offline work; no silent loss or cross-operator reassignment |
| Operator session expires during scan | Stop protected action, preserve evidence, require controlled reauthentication |
| Device is remotely revoked mid-shift | Block new scans/confirmations, secure queued evidence, notify operator, and audit revocation |
| Tenant/organization is limited or suspended | Apply approved safe limitation, show scope/reason/recovery to authorized users, and avoid abrupt unsafe gate fallback |
| Subscription expires or billing provider fails | Apply configured entitlement/grace controls; never infer permission or corrupt an established Access Decision |
| User switches tenant/organization/site while editing | Freeze submission until context is revalidated; never carry selected objects across scope |
| Cross-tenant deep link | Deny without data/existence disclosure and audit the attempt |
| Restricted data enters search/export | Apply row/field scope and masking before indexing, preview, generation, and delivery |
| Import contains valid, invalid, and duplicate rows | Validate/preview, process only approved behavior, report per-row outcome, and support controlled rollback/compensation |
| Bulk operation partly succeeds | Show per-item result, preserve completed evidence, and allow safe retry of eligible failures only |
| Report is delayed or confidence degraded | Show freshness/confidence and cause; do not present provisional values as confirmed truth |
| Arabic content expands | Reflow without truncating critical meaning or breaking focus, action order, table interpretation, or QR readability |
| White-label colors fail accessibility/QR contrast | Reject publication or use approved safe fallback; never weaken semantic status or QR readability |

## Out of Scope for R1

The following are excluded or deferred unless formally promoted through change
control. Foundations MUST NOT be represented as delivered capability.

- General-purpose photo or file management.
- End-user or visitor User Web as a Release 1 dependency; complete Admin Mobile.
- Biometrics or mandatory National ID OCR.
- Proprietary gate hardware, automated barriers, or turnstiles.
- NFC, BLE, UWB, or native-wallet credentials.
- Full parking/vehicle automation or workforce/contractor modules.
- Event marketplace/ticketing or complete property-management functionality.
- Payroll, HRIS, CRM, or accounting replacement.
- AI risk scoring or advanced predictive analytics.
- Unlimited offline access.
- Cross-tenant Identity federation.
- On-premise deployment.
- Customer-specific code branches.
- Hardware relay/door-control dependency for the initial software-first pilot.
- Unapproved pricing, production SLA, retention schedule, cryptographic choice,
  vendor, integration contract, or technology/framework decision.

## Risks and Mitigations

| Risk | Impact | Required mitigation / gate |
|------|--------|----------------------------|
| Pilot becomes custom project | Platform fragmentation and support cost | Fixed scope/milestones; configuration-first review; reject customer forks |
| Domain concepts collapse | Unsafe decisions and false reporting | Canonical-invariant review plus traceability and contract/data/UX tests |
| Cross-tenant exposure | Critical privacy/security failure | Default-deny tenant scope and positive/negative isolation acceptance tests |
| Host or operator authority is stale | Unauthorized invitation or gate action | Re-evaluate current authority at protected transitions; revoke sessions/assignments promptly |
| QR replay or concurrent use | Duplicate access | Atomic usage policy, replay protection, concurrency tests, confirmation idempotency |
| Weak connectivity or clock variance | Wrong offline outcome or evidence order | Explicit risk policy, scoped expiring bundle, both timestamps, durable queue, reconciliation |
| Scanner field conditions reduce throughput | Queueing and operator error | Representative device/field/usability tests; approved performance decision before go-live |
| Reports misstate attendance/occupancy | Operational and commercial harm | Separate evidence types, metric definitions, freshness/confidence, reconciliation tests |
| Sensitive data appears at gate/export/log | Privacy and safety harm | Minimum-data contracts, masking, export preview, telemetry/log review, audit |
| Arabic/RTL or accessibility treated late | Critical users blocked | Binding UX/design contract and acceptance testing in both languages before release |
| Billing or notification outage affects gate truth | Unsafe or unavailable access | Isolate integrations; configured grace/limitation; fail secure; recovery drills |
| Missing performance/recovery/retention decisions | Untestable or misleading commitment | Resolve OD-001 through OD-003 before planning freeze and production approval |
| High-severity defects accepted casually | Unsafe pilot | Constitution deviation evidence, accountable approval, compensating controls, expiry/remediation |

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: At least 85% of representative Hosts complete a basic visitor
  invitation in PassOS Mobile without help; common invitations complete in under 60 seconds and
  repeat-visitor invitations in under 30 seconds under the approved usability method.
- **SC-002**: At least 90% of representative visitors activate or open their Pass in
  PassOS Mobile without support, understand its status within 5 seconds, and
  find/display the QR within 3 seconds; a conventional password Account is not required.
- **SC-003**: At least 95% of trained Guards correctly identify ALLOW, DENY, and
  REVIEW, and the R1 validation also proves distinct WARNING and ERROR recognition
  with no technical ERROR interpreted as ALLOW or DENY.
- **SC-004**: At least 95% of trained Guards correctly confirm Entry versus Exit,
  and at least 98% of pilot Movements are confirmed or governed through reconciliation.
- **SC-005**: Complete traceability exists for every tested critical path from
  Invitation through Approval, Pass, QR Credential, Scan Attempt, Access Decision,
  Confirmation, Movement, notification/report, and Audit evidence.
- **SC-006**: Acceptance and security testing produces zero unauthorized cross-tenant
  access and zero permitted privilege-escalation outcome.
- **SC-007**: Controlled concurrent single-use/count-limited tests produce no
  acceptance beyond the configured allowance and no duplicate Movement from retry.
- **SC-008**: 100% of required sensitive actions in the acceptance sample appear in
  audit evidence with actor, effective authority, time, scope, source, reason,
  correlation, and applicable before/after values.
- **SC-009**: Arabic users complete every critical R1 task without switching to
  English; critical web workflows meet WCAG 2.2 AA and critical Android/iPhone
  workflows meet the approved native accessibility acceptance.
- **SC-010**: At least 90% of trained Guards identify offline state and bundle
  validity correctly; every enabled offline scenario passes expiry, restart, queue,
  reconnect, conflict, and reconciliation acceptance.
- **SC-011**: Every tested report distinguishes Scan Attempts, Decisions,
  Confirmations, Entries, Exits, Open Entries, corrections, and occupancy and displays
  governed definition, scope, freshness, and confidence.
- **SC-012**: Selected manual visitor-coordination effort is reduced by at least 50%
  for the measured pilot workflow, using a pre-agreed baseline and method.
- **SC-013**: At least 80% of trained operator shifts during the measured pilot meet
  the defined coverage standard and produce an auditable shift record.
- **SC-014**: Release review records zero unresolved critical defects; every high
  defect is fixed or formally accepted; regression, tenancy, authorization, security,
  performance, accessibility, localization, enabled-offline, recovery, and UAT gates pass.

Metrics inherited from Phase 5 and Phase 7 are product acceptance targets, not a
contractual SLA. OD-001 and OD-002 must approve the remaining benchmark and service
commitment details before production approval.

## Assumptions and Open Decisions

| ID | Classification | Assumption or decision | Owner | Validation method | Required by | Status |
|----|----------------|------------------------|-------|-------------------|-------------|--------|
| A-001 | PRD assumption | The paid pilot has at least one staffed gate | Product / Pilot Owner | Pilot qualification and signed scope | Planning | Open validation |
| A-002 | PRD assumption | R1 operates without automated barrier integration | Product / Site Owner | Site workflow and safety review | Planning | Open validation |
| A-003 | PRD assumption | Pilot devices and phone-camera scanning are adequate for measured field conditions | Product / QA / Operations | Sunlight, low-light, weak-network, throughput, battery, glove, rotation, and device tests | UAT | Open validation |
| A-004 | PRD assumption | Pilot scale remains inside measured R1 capacity | Architecture / QA / Product | Approved load model and benchmark | Release review | Depends on OD-001 |
| A-005 | Scope assumption | Offline validation is conditional and ships active only where the pilot risk policy approves it | Security / Product / Site Owner | Threat/risk review and offline UAT | Go-live | Open validation |
| A-006 | Superseded scope assumption | User Mobile remains deferred | Product Owner | Superseded by the approved 2026-07-24 unified mobile decision | Planning | Superseded |
| A-007 | Approved scope decision | One PassOS Mobile application serves users and permission-authorized staff on Android and iPhone; User Web is not an R1 dependency | PassOS Owner | Android/iPhone acceptance, role-boundary tests, and UAT | Release review | Approved 2026-07-24 |
| OD-001 | Approved governance decision | Use PRD figures only as provisional pilot benchmarks; define and approve the complete performance/scale set during planning | Product + Architecture + QA + Pilot Owner | Prototype and production-representative benchmark | Implementation freeze | Approved 2026-07-19 |
| OD-002 | Approved governance decision | Make no contractual SLA in this spec; define, approve, and test measurable availability/recovery objectives during planning | Product + Operations + Security + Architecture + Pilot Owner | Recovery/DR design and exercise | Implementation freeze | Approved 2026-07-19 |
| OD-003 | Approved governance decision | Minimize collection and prohibit undocumented deletion; Privacy Owner approval is required before production personal-data processing | Privacy Owner + Security + Product | Approved purpose-specific lifecycle policy and applicable review | Before production data | Approved 2026-07-19 |

## Dependencies

- Approved pilot/customer scope, staffed-gate qualification, success measures, and
  fixed term/conversion or exit agreement.
- Current Decision Register, configuration catalog, canonical terminology, UX and
  Design System contracts, Screen Inventory, and approved R1 policy templates.
- Pilot site/access-point inventory, connectivity measurements, device inventory,
  Android/iPhone inventory, language/content approval, field-safety review, and
  representative test participants.
- macOS/Xcode/iPhone build and signing capability plus Android SDK/device build and
  signing capability for native qualification and store distribution.
- Approved security/privacy risk review including offline policy, QR data minimum,
  authority model, support access, export, incident, and retention decisions.
- Test data, production-representative load model, UAT environment, training,
  runbooks, monitoring/alerts, support/escalation, recovery evidence, and release review.

## Clarifications Requiring Product Decision

No clarification marker remains. On 2026-07-19, the requester approved the following
governance policies:

1. **OD-001 — Performance and scale**: Treat existing PRD figures as provisional
   pilot benchmarks. Define and approve the complete measurable set during planning
   before implementation freeze, then revalidate it before go-live.
2. **OD-002 — Availability and recovery**: Make no contractual SLA through this
   specification. Define, approve, and test measurable recovery objectives during
   planning before implementation freeze and go-live.
3. **OD-003 — Privacy lifecycle**: Minimize collection, prohibit undocumented
   deletion, and require Privacy Owner approval of purpose-specific schedules before
   production personal data is processed.

The derived targets and schedules MUST be recorded in the Decision Register and
reflected in the plan, acceptance tests, runbooks, and pilot agreement where applicable.

## Requirements Traceability *(mandatory)*

| Requirement group | Governing source / decision | User stories | Acceptance and downstream evidence |
|-------------------|-----------------------------|--------------|------------------------------------|
| FR-TEN | Phase 0 DEC-004, DEC-008; REQ-CORE-001/002, REQ-SEC-002; Constitution I | US1–US14 | Positive/negative tenant tests; scoped queries/jobs/events/cache/report/export/audit/file evidence |
| FR-AUTH / FR-AUTHZ | Phase 0 DEC-009/010/029; Phase 5 IAM/authorization requirements; Phase 14 | US1–US3, US5–US14 | MFA/session/device/operator/role/permission/authority/entitlement/step-up matrix |
| FR-ID | Phase 0 DEC-009; REQ-CORE-003; Phase 5 identity/relationship requirements | US1, US2, US4, US9 | Accountless visitor and relationship-expiry/revocation tests |
| FR-INV | Phase 5 invitation/approval requirements; Phase 7 §§14–16 | US2, US3 | Invitation, approval, expiry, unavailable approver, delivery/retry E2E |
| FR-PASS / FR-CRED | Phase 0 DEC-011/013; REQ-CORE-005/SEC-001; Phase 5 Pass/QR | US4, US5, US9 | Lifecycle separation, presentation, replay, rotation, revocation, usage tests |
| FR-SCAN | Phase 0 REQ-CORE-009/SEC-003; Phase 6 §18; Phase 7 §§24–30 | US5–US7, US10, US11 | Device/operator/shift/capture/field-state/security tests |
| FR-POL / FR-DEC | Phase 0 DEC-012/014; REQ-CORE-006/SEC-005; Phase 5 policy/decision | US5, US12 | Stable reason and ALLOW/DENY/REVIEW/WARNING/ERROR failure-path tests |
| FR-CONF / FR-MOV | Phase 0 DEC-012; REQ-CORE-006/REP-001; Phase 5 Movement | US6, US8, US13 | Idempotency, concurrency, directional Movement, occupancy, reconciliation tests |
| FR-OFF | Phase 0 DEC-016; REQ-OFF-001; Phase 7 §30; Phase 14 offline security | US7, US8 | Bundle scope/expiry/restart/queue/sync/conflict/reconciliation tests |
| FR-RES | Phase 5 restriction/review/override/incident; Phase 7 §§31–34 | US5, US8, US12 | Least-privilege review/override/incident and disclosure tests |
| FR-NOT | Phase 5 notifications; Phase 10 notification policy; Phase 7 §41 | US2, US4, US9, US14 | Delivery status, bounded retry, duplicate and isolation tests |
| FR-CFG | Phase 0 DEC-005/018; REQ-CFG-001; Phase 10 | US1 | Draft/validate/simulate/approve/publish/version/recovery/theme-floor tests |
| FR-REP | Phase 0 REQ-REP-001; Phase 15 | US13 | Metric reconciliation, freshness/confidence, scoped export tests |
| FR-AUD / FR-PRIV | Phase 0 DEC-013/015/020; REQ-SEC-001/004; Phase 14 | US1–US14 | Audit completeness, append-only correction, masking/minimization/export tests |
| FR-SUB / FR-SUP | Phase 0 DEC-029; Phase 3/5 commercial and support rules; Phase 7 §40 | US1, US2, US5, US13, US14 | Entitlement/permission separation, safe limitation, scoped support tests |
| FR-I18N / FR-ACC | Phase 0 DEC-017; REQ-I18N-001/ACC-001; Phases 7–8 | US1–US14 | Arabic/English parity, structural RTL, WCAG, scanner/visitor field tests |
| FR-OPS | Master Handoff quality gates; Phases 16–19; Constitution VII | US1, US10–US14 | Full release evidence, UAT, monitoring, recovery, runbooks, training, documentation |
| NFR-PERF / REL / SCALE / OBS | Phase 0 RG-020/OQ-011; Phase 5 §§NFR/Success; Phases 15–18 | US1, US5–US8, US13, US14 | OD-001/002 plus benchmark, load, recovery, observability, and release reports |
| NFR-PRIV | Phase 0 open privacy inputs; Phase 5 privacy; Phase 14 | US4, US5, US13, US14 | OD-003, data inventory, retention/deletion/export/queue/audit tests and policy |

## Document Change and Review Obligations

Approval or change of this specification MUST update or reference the Decision
Register, Change Log, Version History, dependency map, Traceability Matrix, related
phase documents, tests, documentation, and AI handoff. Upstream decisions affecting
domain meaning, R1 scope, security, UX, performance, recovery, or privacy MUST trigger
review of every downstream artifact. A proposal or deferred foundation MUST NOT be
reported as completed or locked functionality.
