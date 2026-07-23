# PassOS Project Brain — Phase 9 Complete Screen Inventory

**Document ID:** PASSOS-PB-09
**Version:** 1.0
**Status:** Active
**Last Updated Phase:** Phase 9 — Complete Screen Inventory

## Purpose

This document defines the production screen inventory for every PassOS application. Each screen maps to the PRD, UX, Design System, permissions, analytics, and QA.

---

# 1. Applications

- User Web
- User Mobile
- Admin Web
- Admin Mobile
- Scanner / Guard App
- Platform Console

---

# 2. Screen Inventory Summary

| Application | Approx. Screens |
|---|---:|
| User Web | 70 |
| User Mobile | 65 |
| Admin Web | 185 |
| Admin Mobile | 95 |
| Scanner / Guard | 45 |
| Platform Console | 90 |
| Shared Dialogs / States | 120 |

**Estimated unique production screens and major states:** 670+

---

# 3. User Web

## Authentication
- Welcome
- Invitation Landing
- Pass Link Validation
- Login
- Register
- Forgot Password
- MFA Verification
- Account Locked
- Session Expired

## Pass Experience
- Active Pass
- Upcoming Pass
- Pending Approval
- Expired Pass
- Revoked Pass
- Used Pass
- Invalid Link
- Full Screen QR
- Pass History
- Pass Details

## Visitor Completion
- Identity Form
- Vehicle Details
- Documents Upload
- Consent
- Review
- Success
- Failure

## Self Service
- Profile
- Language
- Notifications
- Privacy
- Support
- FAQ

---

# 4. User Mobile

- Splash
- Onboarding
- Login
- MFA
- Home
- Wallet
- Active QR
- Fullscreen QR
- Invitations
- Visitor Requests
- Notifications
- Calendar
- Profile
- Organization Switcher
- Settings
- Support
- Offline Mode
- Sync Status
- Error States

---

# 5. Admin Web

## Dashboard
- Executive Dashboard
- Operations Dashboard
- Visitor Dashboard
- Scanner Dashboard

## Organization
- Organization List
- Create Organization
- Edit Organization
- Branding
- Localization

## Sites
- Sites
- Buildings
- Zones
- Gates
- Access Points
- Maps

## Identity
- People
- Residents
- Owners
- Tenants
- Employees
- Vendors
- Contractors
- Merge
- Split
- Timeline

## Invitations
- List
- Calendar
- Create
- Bulk Create
- Approval Queue
- History

## Passes
- Templates
- Pass List
- Issue
- Revoke
- Extend
- Audit

## Policies
- Policy List
- Builder
- Simulator
- Compare Versions
- Publish

## Roles & Permissions
- Roles
- Authority
- Scope Builder
- Delegation
- Reviews

## Devices
- Scanner Devices
- Enrollment
- Health
- Updates
- Revocation

## Incidents
- Queue
- Detail
- Evidence
- Resolution

## Reports
- Attendance
- Visitors
- Capacity
- Occupancy
- Audit
- Security
- Billing
- Exports

## Settings
- Notifications
- Integrations
- API Keys
- Billing
- Subscription
- Audit Settings

---

# 6. Admin Mobile

- Dashboard
- Approvals
- Incidents
- Devices
- Notifications
- Reports
- Quick Invite
- Scanner Monitoring
- Organization Switch
- Profile
- Settings

---

# 7. Scanner Application

- Splash
- Device Enrollment
- Pending Approval
- Login
- Start Shift
- Select Gate
- Scanner Ready
- Camera Permission
- Manual Entry
- Evaluating
- Allow
- Deny
- Review
- Warning
- Duplicate
- Offline
- Confirm Entry
- Confirm Exit
- Incident Capture
- Shift Summary
- End Shift
- Device Revoked
- Update Required

---

# 8. Platform Console

- Global Dashboard
- Customers
- Tenants
- Packages
- Provision Tenant
- Subscription Changes
- Support Session
- Environment Status
- Release Management
- Audit
- Platform Alerts
- Feature Flags
- Billing
- Usage Analytics

---

# 9. Shared States

Every production screen must define:

- Default
- Loading
- Empty
- Filtered Empty
- Validation Error
- Permission Denied
- Entitlement Restricted
- Offline
- Network Error
- Success
- Warning
- Archived
- Read Only

---

# 10. Metadata Required Per Screen

Each implementation screen must include:

- Screen ID
- Route
- Purpose
- Primary Persona
- Entry Points
- Required Permissions
- Required Entitlements
- Inputs
- Outputs
- Primary Action
- Secondary Actions
- Business Rules
- Analytics Events
- Accessibility Notes
- Arabic/RTL Notes
- Acceptance Criteria
- Related APIs

---

# 11. Acceptance Criteria

- Every screen traceable to PRD.
- Every workflow covered.
- Every error state designed.
- Every role has complete navigation.
- No orphan screens.
- Shared components reused.
- Arabic and English parity.
- Accessibility compliant.

---

# 12. Phase 9 Exit

Phase 9 establishes the master implementation inventory for all PassOS applications and provides the blueprint for high-fidelity UI design and frontend development.

**Next Phase:** Phase 10 — Configuration Engine.
