# PassOS Project Brain — Phase 7 Complete UX Design and Workflow Specifications

**Document ID:** PASSOS-PB-07  
**Document Type:** UX Architecture, Task Flows, Interaction Rules, Screen States, Forms, Recovery, Edge Cases, and Usability Acceptance  
**Version:** 1.0  
**Status:** Active UX Baseline  
**Owner:** Ahmed / PassOS Product Brain  
**Created:** 2026-07-14  
**Last Updated Phase:** Phase 7 — UX  
**Depends On:** PASSOS-PB-00 through PASSOS-PB-06  
**Market Context:** Egypt-first, MENA-ready, globally configurable  
**Primary Release Focus:** PassOS Community Access  
**Confidentiality:** Internal Product, Design, Engineering, QA, Operations, Commercial, and AI Source of Truth  

---

# 0. Classification and UX Rules

## 0.1 Classification

| Classification | Meaning |
|---|---|
| **Locked Decision** | Binding UX behavior |
| **Research-Based** | UX direction supported by prior evidence or field constraints |
| **Assumption** | Working UX choice requiring usability validation |
| **Proposal** | Recommended interaction pattern pending testing |
| **Future Enhancement** | Deliberately deferred UX capability |
| **Superseded** | Historical UX direction replaced by this document |

## 0.2 UX Requirement Keywords

- **MUST**: Required for the defined release or safety condition.
- **MUST NOT**: Prohibited.
- **SHOULD**: Strongly recommended unless documented justification exists.
- **MAY**: Optional or configurable.
- **CONDITIONAL**: Required only when a module, entitlement, risk tier, or workflow is enabled.

## 0.3 UX Governance Rule

A material UX change requires review of:

- Canonical domain meaning
- User role
- authority and entitlement
- security
- privacy
- accessibility
- Arabic/English behavior
- scanner field conditions
- analytics
- support and operations
- training impact
- acceptance criteria

---

# 1. Purpose

This document translates the PRD and Information Architecture into complete UX behavior for all PassOS applications.

It defines:

- User goals
- task flows
- happy paths
- failure paths
- decision trees
- forms
- step sequences
- validation
- object detail behavior
- approval experiences
- scanner interaction states
- offline flows
- recovery
- escalation
- bulk operations
- empty states
- loading states
- errors
- confirmations
- destructive actions
- accessibility behavior
- localization behavior
- usability acceptance criteria

This document is the behavioral source of truth for screen design and implementation.

---

# 2. Scope

Phase 7 covers UX for:

- User Web
- User Mobile
- Admin Web
- Admin Mobile
- Scanner / Guard App
- PassOS Platform Console
- Cross-application handoffs
- Notifications
- Forms
- Tables
- Search
- Filters
- Setup
- Imports
- Approvals
- Policies
- Restrictions
- Incidents
- Reports
- Subscription and billing states
- Support sessions
- Privacy operations
- Offboarding

Phase 7 does not finalize:

- Visual style
- colors
- typography
- component tokens
- exact screen dimensions
- final illustrations
- final production copy
- final animations
- complete screen inventory
- technical API behavior

---

# 3. Status

**Locked Decision**

This document defines how users complete PassOS tasks.

No screen is complete unless it includes:

- Primary task
- success state
- loading state
- empty state
- validation state
- error state
- permission state
- entitlement state
- offline state where applicable
- recovery or escalation
- accessibility behavior
- audit-sensitive behavior

---

# 4. UX Principles

## UX-P-001 — Action Before Explanation

Users first see what happened and what they must do.

## UX-P-002 — One Primary Action

Each screen or state has one dominant action.

## UX-P-003 — Never Hide Operational Risk

Offline, stale, unsynced, suspended, revoked, or degraded states are visible.

## UX-P-004 — Explain Without Exposing

Users receive enough information to act without exposing sensitive or technical details.

## UX-P-005 — Progressive Disclosure

Simple tasks remain simple. Advanced rules appear only when needed.

## UX-P-006 — Recover Without Informal Bypass

Every failure offers a controlled recovery path.

## UX-P-007 — Confirmation Is Intentional

High-impact actions require clear confirmation and consequence.

## UX-P-008 — Preserve Context

Users always understand which tenant, organization, site, access point, pass, identity, or case they are affecting.

## UX-P-009 — Role-Specific Language

Visitors, guards, admins, supervisors, billing users, and platform operators receive different explanations.

## UX-P-010 — Arabic Is Native

Arabic copy, RTL, names, mixed numerals, and form order are designed—not patched later.

## UX-P-011 — Field Speed Over Administrative Completeness

Scanner tasks are optimized for speed and clarity.

## UX-P-012 — History Remains Visible

Material changes, overrides, approvals, and corrections remain traceable.

## UX-P-013 — Mobile Is Purposeful

Mobile experiences focus on frequent and urgent workflows.

## UX-P-014 — No Dead Ends

Every blocked task explains who can resolve it or what condition is missing.

## UX-P-015 — Safe Defaults

Default actions must be safe for privacy, security, and operations.

---

# 5. UX Success Metrics

## 5.1 Visitor UX

- 90%+ pass open without support
- pass status understood within 5 seconds
- QR found within 3 seconds
- successful language switch
- low pass-resend rate
- low support request rate

## 5.2 Host UX

- common invitation created in under 60 seconds
- repeat visitor invited in under 30 seconds
- revoke/reschedule completed without support
- host understands approval and pass status

## 5.3 Guard UX

- operator identifies decision within 1 second after response
- operator identifies next action within 2 seconds
- confirmation completed in one action
- duplicate and review states correctly understood
- field error recovery completed without leaving scanner flow

## 5.4 Admin UX

- new visitor policy configured with guided setup
- identity import errors understood without engineering support
- context errors minimized
- high-risk actions produce low accidental completion
- object history found within 3 interactions

## 5.5 Supervisor UX

- review and override completed with correct reason and authority
- incident acknowledged quickly
- missing exit reconciled without editing history

---

# 6. UX Actors and Mental Models

## 6.1 Visitor

Mental model:

> “I received permission to enter. Show me whether it is valid, where to go, and what to do if it fails.”

Visitor does not need to understand:

- Pass template
- credential profile
- authority grant
- policy version
- tenant
- entitlement

## 6.2 Host

Mental model:

> “I am inviting someone. Tell me what information is needed, whether approval is required, and whether the guest is ready.”

Host needs:

- fast invite
- clear status
- resend
- change
- cancel
- history

## 6.3 Guard

Mental model:

> “Scan, see the decision, take the correct action, confirm, and move to the next person.”

Guard does not need:

- full identity profile
- commercial state
- rule configuration
- technical token details

## 6.4 Supervisor

Mental model:

> “Handle exceptions, maintain control, and preserve evidence.”

Supervisor needs:

- reason
- evidence
- authority
- override limits
- incident and reconciliation

## 6.5 Admin

Mental model:

> “Configure how access works and maintain accurate operational data.”

Admin needs:

- context
- preview
- validation
- audit
- rollback
- bulk management

## 6.6 Platform Operator

Mental model:

> “Operate customers, tenants, subscriptions, support, releases, and platform risk safely.”

---

# 7. Global Interaction Model

## 7.1 Screen Anatomy

Standard administrative page:

1. Context bar
2. Breadcrumb
3. Page title and status
4. Primary action
5. Summary or KPI
6. Filters and search
7. Main content
8. Related activity
9. Help
10. Audit/history where permitted

## 7.2 Action Hierarchy

- **Primary**: one per task state
- **Secondary**: supportive actions
- **Tertiary**: low-priority actions
- **Dangerous**: visually separated
- **Destructive**: requires confirmation and consequence

## 7.3 Save Model

Configuration and complex forms use:

```text
Draft
→ Validate
→ Review
→ Approve
→ Publish
```

Simple profile edits may use direct save.

## 7.4 Unsaved Changes

When navigating away:

- Explain unsaved changes
- Offer stay, discard, or save draft
- Never silently discard
- Context switch follows the same rule

## 7.5 Autosave

Autosave MAY be used for:

- Draft notes
- long forms
- setup progress
- incident evidence drafts

Autosave MUST show status and MUST NOT publish or activate changes.

---

# 8. Status Language Framework

## 8.1 Status Classes

- Positive
- Pending
- Attention
- Restricted
- Failed
- Inactive
- Archived
- Unknown

## 8.2 Status Rules

- Use clear word + icon
- Do not rely on color
- Use one canonical status term
- Include explanation when status blocks action
- Show effective date
- Show next action where applicable

## 8.3 Examples

| Canonical Status | User-Friendly Visitor | Guard | Admin |
|---|---|---|---|
| Active | Ready to use | Valid | Active |
| Pending Approval | Waiting for approval | Review not complete | Pending Approval |
| Revoked | No longer valid | Deny — Revoked | Revoked |
| Expired | This pass expired | Deny — Expired | Expired |
| Suspended | Temporarily unavailable | Review/Deny | Suspended |
| Fully Used | Already used | Deny — Used | Fully Used |

---

# 9. Global Validation Behavior

## 9.1 Validation Timing

- Validate basic format during entry
- Validate cross-field rules on field exit or next
- Validate server rules before submit
- Validate security/authority at action time
- Revalidate critical state before final confirmation

## 9.2 Error Placement

- Inline for field error
- Summary for multi-field form
- Toast/banner for system state
- Full page only when task cannot continue
- Scanner uses dedicated operational state

## 9.3 Error Copy

Must state:

1. What needs correction
2. Why, when safe
3. How to fix
4. Whether prior data is preserved

Avoid generic messages without actionable explanation.

---

# 10. Global Loading Behavior

## 10.1 Loading Types

- Instant optimistic feedback for safe reversible actions
- Skeleton for lists/details
- progress indicator for uploads/imports
- explicit evaluating state for access decision
- queue state for asynchronous operations

## 10.2 Long Operations

Show:

- progress
- current step
- cancel if safe
- background continuation
- notification when complete

## 10.3 Decision Timeout

Scanner behavior:

```text
Evaluating
→ Slow Response Warning
→ Retry / Offline Option if Allowed / Supervisor
→ Error with Reference
```

Never show a spinner indefinitely.

---

# 11. Global Empty States

## 11.1 First-Use Empty

Includes:

- What the feature does
- why it matters
- primary setup action
- sample/help

## 11.2 Filtered Empty

Includes:

- No results for current filters
- clear filters
- modify search

## 11.3 Permission Empty

Includes:

- You do not have access
- contact role/owner
- no hint of sensitive object existence

## 11.4 Entitlement Empty

Visible only to commercial decision-makers:

- Module not included
- package/add-on
- request upgrade

## 11.5 Lifecycle Empty

Examples:

- Site closed
- organization suspended
- tenant archived

Explain the governing state.

---

# 12. Global Confirmation Patterns

## 12.1 Low-Risk Confirmation

Inline or immediate.

Examples:

- Resend pass
- mark notification read

## 12.2 Medium-Risk Confirmation

Modal or review step.

Examples:

- Cancel invitation
- suspend device
- end shift

## 12.3 High-Risk Confirmation

Requires:

- impact summary
- reason
- step-up
- optional second approval
- typed confirmation for very high impact
- audit notice

Examples:

- Revoke authority
- create deny restriction
- suspend organization
- publish access policy
- export movement history

---

# 13. User Web — Accountless Pass UX

## 13.1 Entry

User opens secure pass link.

System checks:

- Link validity
- credential/pass state
- required completion
- language
- organization branding
- notice version

## 13.2 Pass Page Layout

Order:

1. Status
2. QR
3. date/time
4. location/gate
5. visitor name
6. host
7. instructions
8. group/vehicle
9. help/recovery
10. privacy/legal

## 13.3 Active Pass

Primary action:

- Show QR fullscreen

Secondary:

- Directions
- Print/save
- Contact host
- Change language

## 13.4 Not Yet Valid

Show exact valid start, countdown if useful, and inactive state.

## 13.5 Expired

Replace QR with expiration and recovery.

## 13.6 Revoked

Show no longer valid and contact path, without sensitive reason.

## 13.7 Fully Used

Show already used and support path.

## 13.8 Invalid Link

Do not reveal whether a guessed pass exists.

## 13.9 Fullscreen QR

- Maximum safe size
- high contrast
- keep screen awake
- optional brightness boost
- validity status visible
- manual code if allowed
- no unrelated navigation

---

# 14. User Web — Invitation Completion UX

## 14.1 Flow

```text
Open Invitation
→ Welcome
→ Required Information
→ Optional Information
→ Notice
→ Review
→ Submit
→ Pass Ready / Pending
```

## 14.2 Required Information

Only fields required by policy.

## 14.3 Optional Information

Clearly labeled optional.

## 14.4 Notice

- Short summary
- full notice link
- consent only where legally needed
- no bundled marketing consent

## 14.5 Pending Approval

Show status and next action without exposing private approver data.

## 14.6 Payment Pending

Show amount, provider, status, retry, and support.

## 14.7 Failed Submission

Preserve entered data when safe.

---

# 15. Host Invitation UX

## 15.1 Quick Invite Flow

```text
Who
→ When
→ Where
→ Details
→ Review
→ Send
```

## 15.2 Who

Options:

- Recent visitor
- New visitor
- Group
- Contractor/vendor if enabled

## 15.3 When

- Today
- tomorrow
- choose date/time
- duration
- recurrence if entitled

## 15.4 Where

Default from host relationship; allow permitted site/gate selection.

## 15.5 Details

- Purpose
- notes
- instructions
- required documents
- approval context

## 15.6 Review

Show visitor, time, site/gate, approval, group, delivery, and cancellation rules.

## 15.7 Success

Show sent, pending, action required, delivery status, resend, copy link where authorized, and view invitation.

## 15.8 Limits

Explain used and remaining allowance and approval route.

---

# 16. Host Invitation Management

## 16.1 List

Tabs:

- Upcoming
- Pending
- Active Today
- Completed
- Cancelled
- Expired

## 16.2 Reschedule

Explain approval and credential impact before confirming.

## 16.3 Cancel

Cancellation must account for whether the visitor has entered.

## 16.4 Resend

Show masked destination and delivery channel.

## 16.5 Repeat Visitor

Reuse identity while revalidating current status.

---

# 17. User Mobile UX

## 17.1 First Launch

```text
Language
→ Sign In / Invitation Link
→ Account Verification
→ Link Identity
→ Organization Selection
→ Security Setup
→ Home
```

## 17.2 Home

- Current pass
- quick QR
- upcoming access
- visitors today
- alerts
- quick invite

## 17.3 Pass Wallet

- Active
- upcoming
- used
- expired

## 17.4 Rotating QR

- countdown
- online/offline status
- screenshot warning
- automatic refresh
- recovery

## 17.5 Identity Linking

Avoid exposing possible identity matches during claim.

## 17.6 Organization Switch

Show organization, relationship, status, and active pass.

---

# 18. Admin Web — Setup UX

## 18.1 Setup Dashboard

Checklist:

1. Organization profile
2. Owners/admins
3. Site
4. access points
5. identities/units
6. relationships
7. roles/authority
8. visitor policy
9. pass template
10. scanner devices
11. notifications
12. privacy
13. test
14. training
15. UAT
16. go-live

## 18.2 Readiness

Show category status, owner, blocker, and action.

## 18.3 Go-Live Blockers

Explicitly identify blocking conditions.

---

# 19. Admin Web — Identity UX

## 19.1 List

Show name, type, relationships, status, verification, context, source, and update time.

## 19.2 Detail Tabs

- Overview
- Relationships
- Passes
- Access Activity
- Restrictions
- Documents/Verification
- Account Links
- Timeline
- Audit

## 19.3 Sensitive Data

Mask by default.

## 19.4 Merge

```text
Select Possible Duplicates
→ Compare
→ Choose Survivor
→ Resolve Conflicts
→ Preview Impact
→ Approve
→ Merge
```

## 19.5 Split

Restricted expert workflow.

---

# 20. Admin Web — Relationship UX

## 20.1 Create

- Source
- type
- target
- scope
- validity
- evidence
- approval
- review date

## 20.2 Detail

Show direction, status, validity, evidence, authority impact, dependent passes, and history.

## 20.3 Expiry

Warn before expiry and show impacted future operations.

---

# 21. Admin Web — Roles and Authority UX

## 21.1 Role Builder

State clearly:

> Role defines possible actions. Authority defines where and when they apply.

## 21.2 Authority Grant

```text
Choose Principal
→ Choose Role/Permissions
→ Set Scope
→ Set Validity
→ Set Delegation
→ Review Risk
→ Approval
→ Activate
```

## 21.3 Scope Builder

Supports tenant, organization, site, zone, access point, time, module, direction, and resource.

## 21.4 High-Risk Warning

Show permissions, data exposure, expiry, and review date.

## 21.5 Access Review

Retain, change, revoke, and reason.

---

# 22. Admin Web — Access Policy UX

## 22.1 Builder

1. Scope
2. subjects
3. pass requirements
4. time
5. location/direction
6. restrictions
7. use/capacity
8. payment/document
9. device/operator
10. offline
11. outcomes
12. override
13. confirmation
14. publish

## 22.2 Plain-Language Summary

Example:

> Allow an active visitor pass at North Gate between 8:00 AM and 11:00 PM for one entry and one exit.

## 22.3 Simulation

Show decision, reason, matched/unmatched rules, and versions.

## 22.4 Publish

Show affected scope, risk changes, effective time, approvals, and rollback.

---

# 23. Admin Web — Pass UX

## 23.1 List

Pass reference, subject, type, status, validity, usage, scope, source, and credential state.

## 23.2 Detail

- Overview
- Credentials
- Usage
- Decisions
- Movements
- Notifications
- Timeline
- Audit

## 23.3 Revoke

Reason, timing, notification, impact, and confirmation.

## 23.4 Extend

Explain approval and credential reissue behavior.

---

# 24. Scanner Device UX

## 24.1 Enrollment

```text
Install App
→ Enter/Scan Enrollment Code
→ Device Check
→ Name Device
→ Request Approval
→ Await Approval
→ Assignment
→ Ready
```

## 24.2 Pending Approval

No scan capability.

## 24.3 Revoked

Blocking state and supervisor contact.

## 24.4 Critical Update

No bypass except documented emergency procedure.

---

# 25. Scanner Login and Shift UX

## 25.1 Login

Configured authentication method.

## 25.2 Start Shift

Confirm operator, device, site, access point, direction, network, bundle, and handoff.

## 25.3 Handoff

Outgoing and incoming operators review unresolved items and authenticate separately.

## 25.4 Force Close

Supervisor with reason and audit.

---

# 26. Scanner Ready State

## 26.1 Layout

- Large camera target
- access point
- direction
- operator
- network
- bundle freshness
- scan instruction

## 26.2 Camera Permission

Explain and guide to settings.

## 26.3 Auto-Scan

Detect once and prevent rapid duplicate read.

## 26.4 Manual Code

Permission and audit required.

---

# 27. Scanner Evaluation UX

## 27.1 Evaluating

Show active checking and network state.

## 27.2 Slow Response

Offer only policy-permitted recovery.

## 27.3 Error

No Allow fallback; show retry, supervisor, and reference.

---

# 28. Scanner Decision UX

## 28.1 Allow

Full-screen result, minimum identity, pass type, and confirm action.

## 28.2 Deny

Reason category, next action, no ordinary confirmation.

## 28.3 Review

Hold/escort instruction and supervisor action.

## 28.4 Warning

Require acknowledgment where configured.

## 28.5 Duplicate

Distinguish rapid repeat, already used, and concurrent conflict.

## 28.6 Auto-Clear

Clear sensitive data and return to Ready.

---

# 29. Scanner Confirmation UX

## 29.1 Actions

- Confirm Entry
- Confirm Exit
- Did Not Enter
- Cancel

## 29.2 Timeout

Release reservation and require rescan.

## 29.3 Hardware Confirmation

Show waiting, success, failure, and permitted manual path.

---

# 30. Scanner Offline UX

## 30.1 Offline State

Show bundle expiry, scope, and queue count.

## 30.2 Offline Decision

Every result carries offline indicator.

## 30.3 Bundle Freshness

- Fresh
- expiring
- stale but allowed
- expired/blocking

## 30.4 Sync

Automatic, visible, conflict-aware.

## 30.5 Conflict

Operational message for guard; full reconciliation for supervisor.

---

# 31. Supervisor Review UX

## 31.1 Queue

Waiting time, gate, subject, reason, operator, risk.

## 31.2 Detail

Original decision, relevant evidence, policy reason, device/operator, history.

## 31.3 Actions

- Allow once
- deny
- request information
- incident
- restriction
- escalate

## 31.4 Override

Requires reason, authority, duration, step-up, and approval where configured.

---

# 32. Incident UX

## 32.1 Report

Category, severity, location, related records, description, evidence, immediate action.

## 32.2 Guard Capture

Fast category, note, optional photo, submit, return to scanning.

## 32.3 Admin Detail

- Summary
- Timeline
- Related Records
- Evidence
- Communications
- Root Cause
- Actions
- Audit

## 32.4 Critical Incident

Acknowledgment, containment, owner, communication, escalation.

---

# 33. Restriction UX

## 33.1 Create

```text
Select Subject
→ Type
→ Scope
→ Effective Period
→ Reason
→ Evidence
→ Visibility
→ Review/Approval
→ Activate
```

## 33.2 Long-Term Restriction

Require stronger warning, basis, review date, and approval.

## 33.3 Guard View

Only operational outcome and instruction.

---

# 34. Reconciliation UX

## 34.1 Queue

Missing exit, exit without entry, offline duplicate, late sync, clock problem, capacity mismatch.

## 34.2 Detail

Timeline, original records, inconsistency, impact, suggestions.

## 34.3 Correction

Append corrective action; do not overwrite original.

---

# 35. Import UX

## 35.1 Flow

```text
Choose Type
→ Download Template
→ Upload
→ Validate
→ Map
→ Review Errors
→ Preview
→ Approve
→ Process
→ Results
```

## 35.2 Errors

Blocking, warning, duplicate, missing reference, invalid value, permission, policy conflict.

## 35.3 Partial Completion

Clear successful/failed counts and downloadable failures.

## 35.4 Rollback

Only when safe.

---

# 36. Bulk Operations UX

```text
Select
→ Action
→ Validate
→ Preview Impact
→ Confirm
→ Process
→ Result
```

Safeguards:

- Maximum size
- permission
- impact count
- excluded records
- reason
- audit
- asynchronous result

---

# 37. Configuration UX

## 37.1 Draft

Show current version, draft changes, inheritance, validation, approvals, and effective date.

## 37.2 Compare

Current versus proposed with risk and affected scope.

## 37.3 Publish

Simulation, approval, schedule, rollback, and acknowledgment.

## 37.4 Rollback

Republish prior version as a new controlled version.

---

# 38. Reporting UX

## 38.1 Principles

- Question-led
- metric definition visible
- time scope
- freshness
- confidence
- drill-down

## 38.2 Movement Integrity

Clearly separate attempts, decisions, movements, occupancy, and discrepancies.

## 38.3 Export

Show scope, columns, sensitivity, purpose, format, and audit.

---

# 39. Subscription and Billing UX

## 39.1 Customer View

Package, modules, usage, limits, renewal, invoices, payment, support.

## 39.2 Limit Warning

Show current, limit, forecast, and action.

## 39.3 Grace

Reason, dates, affected capabilities, owner, and resolution.

## 39.4 Suspension

Staged, explicit, and hidden from ordinary guard/visitor commercial language.

---

# 40. Platform Console UX

## 40.1 Provisioning

```text
Customer
→ Tenant Type
→ Region
→ Package
→ Environment
→ Owners
→ Security Profile
→ Provision
→ Verify
```

## 40.2 Support Session

```text
Tenant
→ Purpose
→ Scope
→ Duration
→ Approval
→ Step-Up
→ Session
→ Visible Banner
→ End
→ Audit Summary
```

## 40.3 Subscription Change

Show current/proposed, effective date, entitlement, operations, billing, approval.

## 40.4 Suspension

Show level, impact, notices, physical responsibility, and reactivation.

---

# 41. Notification UX

## 41.1 Structure

- What happened
- context
- action
- deadline
- deep link

## 41.2 Critical Alert

Requires acknowledgment and supported fallback channels.

## 41.3 Preferences

Separate mandatory security/operational notifications from optional activity and marketing.

---

# 42. Search UX

## 42.1 Admin Search

Grouped by people, passes, operations, sites/devices, governance.

## 42.2 Preview

Enough context to distinguish without privacy leakage.

## 42.3 No Result

Adjust query, filters, create/import where authorized.

## 42.4 Scanner Lookup

Restricted, exact, rate-limited, and audited.

---

# 43. Accessibility UX

## 43.1 Scanner

- Large touch targets
- non-color outcomes
- contrast
- sound/haptic
- large text
- reduced motion

## 43.2 Pass

- readable status
- QR alternative if allowed
- scalable text
- print
- directions

## 43.3 Admin

- keyboard
- headings
- labels
- error summary
- focus
- accessible dialogs

---

# 44. Arabic and RTL UX

## 44.1 Copy

Clear Modern Standard Arabic with Egyptian field testing.

## 44.2 Forms

Support mixed Arabic/Latin values, dates, numerals, phone, email, and names.

## 44.3 Scanner Examples

- مسموح
- مرفوض
- يحتاج مراجعة
- أكّد الدخول
- أكّد الخروج
- الجهاز غير متصل
- التصريح منتهي

Final content design follows later.

---

# 45. Error and Recovery Matrix

| Failure | Visitor | Host | Guard | Admin/Supervisor |
|---|---|---|---|---|
| Pass not received | Request resend/contact host | Resend/change channel | Lookup if allowed | Delivery log |
| Expired pass | Contact host | New/reschedule | Deny | Review policy |
| Wrong gate | Directions | Inform visitor | Deny/review | Configure route |
| No network | Pass remains visible | No change | Offline if allowed | Monitor |
| Device revoked | N/A | N/A | Blocked | Replace/approve |
| Operator unauthorized | N/A | N/A | Login blocked | Fix authority |
| Duplicate use | Support | View status | Deny/review | Investigate |
| Missing exit | N/A | View status | Exit scan | Reconcile |
| Approval pending | Wait | Track | Review incomplete | Approve/escalate |
| Payment pending | Retry | Track | Deny/review | Reconcile |
| Restriction | Generic support | Limited detail | Deny/review | Authorized detail |
| Policy error | Support | Failure status | No allow | Investigate |

---

# 46. Destructive Action Matrix

| Action | Confirmation | Reason | Step-Up | Approval |
|---|---:|---:|---:|---:|
| Cancel invitation | Yes | Optional | No | No |
| Revoke pass | Yes | Yes | Conditional | Conditional |
| Suspend identity | Yes | Yes | Conditional | Conditional |
| Revoke authority | Yes | Yes | Yes | Conditional |
| Create deny restriction | Yes | Yes | Yes | Often |
| Revoke device | Yes | Yes | Conditional | No |
| Publish policy | Yes | Yes | Conditional | Yes |
| Rollback configuration | Yes | Yes | Conditional | Yes |
| Export sensitive data | Yes | Purpose | Yes | Conditional |
| Suspend organization | Strong | Yes | Yes | Yes |
| Terminate tenant | Strong | Yes | Yes | Yes |

---

# 47. Usability Test Plan

## 47.1 Visitor

- Open pass
- identify status
- find gate
- show QR
- switch language
- recover failure

## 47.2 Host

- Invite
- repeat visitor
- reschedule
- cancel
- understand approval
- resend

## 47.3 Guard

- Start shift
- valid scan
- deny
- review
- offline
- entry
- exit
- incident
- handoff

## 47.4 Supervisor

- Review
- override
- revoke device
- reconcile
- incident

## 47.5 Admin

- Add site
- import residents
- relationship
- authority
- policy
- simulate
- publish
- export

## 47.6 Platform

- Provision
- support session
- entitlement change
- grace
- suspension
- offboarding

---

# 48. Usability Acceptance Criteria

## UAC-001

90% of representative visitors find and display QR without assistance.

## UAC-002

85% of hosts complete a basic invitation without help.

## UAC-003

95% of guards correctly identify Allow, Deny, and Review.

## UAC-004

95% of guards correctly confirm entry/exit.

## UAC-005

90% of trained guards identify offline state and bundle validity.

## UAC-006

90% of admins identify current organization/site before high-impact action.

## UAC-007

80% of trained admins explain role versus authority.

## UAC-008

No participant publishes high-risk policy without impact review.

## UAC-009

Critical flows pass accessibility checks.

## UAC-010

Arabic users complete R1 critical tasks without English.

---

# 49. UX Analytics

## 49.1 Track

- Task start/completion
- abandonment
- validation errors
- pass open
- QR fullscreen
- invitation duration
- resend
- scanner state duration
- decision-to-confirmation
- review time
- override
- import failure
- publish error
- support entry

## 49.2 Do Not Track

- Raw token
- full sensitive values
- unnecessary movement content
- unrestricted free text

## 49.3 Funnels

Visitor:

```text
Delivered
→ Opened
→ Completed
→ Pass Viewed
→ QR Displayed
→ Access Attempt
→ Movement
```

Host:

```text
Started
→ Visitor Added
→ Time Selected
→ Submitted
→ Approved
→ Delivered
```

Scanner:

```text
Scan
→ Decode
→ Decision
→ Confirmation
→ Movement
```

---

# 50. UX Business Rules

1. No admin screen may merge Pass and Credential.
2. Visitor receives operational status, not technical detail.
3. Guard receives action, not sensitive evidence.
4. High-risk changes require preview.
5. Unsaved work is not silently lost.
6. Offline is always visible.
7. Timeout never defaults to Allow.
8. Confirmation is explicit.
9. Corrections preserve original history.
10. Support session and environment are visible.
11. Disabled actions explain why.
12. Commercial prompts go only to authorized roles.
13. Arabic and English have equal completeness.
14. Sensitive data is masked.
15. Bulk actions preview impact.
16. Revocation communicates consequences.
17. Cancellation does not erase movements.
18. Recovery never bypasses authority.
19. Emergency is explicit and incident-linked.
20. Scanner clears sensitive data.
21. User Web does not require app installation.
22. App handoff does not block current task.
23. Every UX state maps to canonical domain state or controlled presentation state.
24. No dead-end error is permitted.
25. Every failure identifies an accountable next step.

---

# 51. Risks

| Risk | UX Control |
|---|---|
| Guard misreads decision | Full-screen multimodal state |
| Visitor cannot find QR | Status-first pass page |
| Host enters too much | Progressive invite |
| Admin acts in wrong context | Persistent context bar |
| Offline creates false confidence | Bundle age and mode |
| Override becomes routine | Friction, reason, reporting |
| Arabic unclear | Field testing |
| Mobile copies web | Purpose-specific scope |
| Policy builder complex | Plain-language summary and simulation |
| Support session hidden | Persistent visible banner |

---

# 52. Technical Notes

- UX states map to stable backend status and reason codes.
- Scanner requires deterministic state restoration.
- Pass links require secure deep links.
- Draft forms preserve data according to sensitivity.
- Offline UX requires encrypted local state.
- Configuration compare requires structured diff.
- Imports require job progress.
- Reports require freshness and confidence.
- Analytics must exclude sensitive payloads.
- Arabic expansion and mixed-direction content must be tested.

---

# 53. Testing Notes

Test:

- Every primary flow
- every status
- every error
- every empty state
- permission and entitlement states
- offline states
- sunlight and low light
- weak/no network
- low battery
- app restart
- rapid scans
- Arabic/English
- keyboard/screen reader
- focus and contrast

---

# 54. Future Considerations

**Future Enhancement**

- Voice-assisted guard mode
- AI form assistant
- natural-language policy builder
- conversational support
- document capture
- map-based gate navigation
- wallet passes
- kiosk registration
- personalized dashboards
- predictive queue warnings
- additional languages
- biometric factors where lawful

---

# 55. Phase 7 Exit Criteria

Phase 7 is complete because:

- UX principles and mental models are defined.
- Global states and interaction behavior are defined.
- User Web, User Mobile, Admin Web, Admin Mobile, Scanner, and Platform Console workflows are defined.
- Setup, identity, relationship, authority, policy, pass, device, scanner, supervisor, incident, restriction, reconciliation, import, bulk, configuration, reporting, commercial, support, and search UX are defined.
- Accessibility and Arabic behavior are defined.
- Error and recovery matrices are defined.
- Usability tests and acceptance criteria are defined.
- UX analytics and risks are defined.
- Phase 8 has sufficient behavioral input.

---

# 56. Phase 8 Input Contract

Phase 8 Design System MUST convert this UX behavior into:

- Brand foundations
- color tokens
- typography
- spacing
- grids
- breakpoints
- iconography
- elevation
- motion
- components
- states
- accessibility rules
- Arabic typography
- scanner field mode
- white-label token architecture
- data visualization standards
- design-token governance

The Design System MUST preserve:

- Multimodal scanner outcomes
- role-specific information density
- Arabic/RTL parity
- accessible contrast
- minimum touch targets
- status semantics
- dangerous action hierarchy
- environment/support/offline visibility
- canonical object and state distinction

---

# 57. Change Log

| Version | Date | Change | Author |
|---|---|---|---|
| 1.0 | 2026-07-14 | Created complete PassOS UX and workflow specification across all applications, states, failures, recovery, accessibility, localization, analytics, and usability criteria | PassOS Product Brain |

---

# 58. Version History

| Version | Status | Phase | Notes |
|---|---|---|---|
| 1.0 | Active UX Baseline | Phase 7 | Governs Design System, screen inventory, prototype, implementation, QA, training, and support |

---

# 59. Final UX Baseline

**Locked Decision**

PassOS UX must make real-world access faster without making access authority invisible or unsafe.

The visitor experience answers:

```text
Is my pass valid?
Where do I go?
When can I enter?
What do I show?
What do I do if it fails?
```

The host experience answers:

```text
Who am I inviting?
When and where?
Does this require approval?
Was the pass delivered?
Did the visitor enter or exit?
```

The guard experience remains:

```text
Scan
→ Understand Decision
→ Take Required Action
→ Confirm Movement
→ Continue
```

The admin experience preserves context, authority, validation, versioning, preview, and audit.

The supervisor experience handles reviews, overrides, incidents, and reconciliation without rewriting history.

The Platform Console operates tenants, entitlements, support, releases, commercial state, and platform risk through controlled privileged workflows.

No UX shortcut may collapse the canonical truth:

```text
Account ≠ Identity
Role ≠ Authority
Entitlement ≠ Permission
Pass ≠ Credential
Scan ≠ Decision
Decision ≠ Movement
Movement ≠ Occupancy
```

The UX baseline is now sufficiently defined for Phase 8 — Design System.
