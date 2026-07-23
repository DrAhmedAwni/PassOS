# PassOS Project Brain — Phase 15 Reporting & Analytics

Version: 1.0

## Purpose
Define the reporting, analytics, KPI, and business intelligence architecture for PassOS.

## Principles
- Single source of truth
- Near real-time operational reporting
- Historical trend analysis
- Tenant isolation
- Role-based visibility
- Auditability
- Exportable and API-accessible

## Dashboard Categories

### Executive
- Active organizations
- Active passes
- Daily movements
- Occupancy
- Security incidents
- Revenue
- Subscription growth
- SLA compliance

### Operations
- Live entries/exits
- Scanner health
- Offline devices
- Queue length
- Gate throughput
- Capacity alerts

### Security
- Denied scans
- Override actions
- Restricted identities
- Device revocations
- Failed authentication
- Threat indicators

### Organization Admin
- Visitors today
- Resident activity
- Pending approvals
- Pass lifecycle
- Site utilization
- Invitation conversion

### Billing
- MRR
- ARR
- Active subscriptions
- Renewals
- Failed payments
- Module adoption

## Core KPIs
- Successful Scan Rate
- Scan Decision Latency
- Entry/Exit Accuracy
- Occupancy Accuracy
- Invitation Acceptance Rate
- Approval SLA
- Device Availability
- Offline Validation Success
- Average Check-in Time
- Support Resolution Time

## Reports
- Visitor Register
- Resident Activity
- Staff Attendance
- Access Movements
- Occupancy
- Incident Log
- Device Health
- Audit Trail
- Subscription Usage
- Billing Summary

## Filters
- Tenant
- Organization
- Site
- Gate
- Date Range
- Identity Type
- Pass Type
- Device
- Operator

## Exports
- CSV
- Excel
- PDF
- Scheduled email
- API retrieval

## BI Architecture
- Operational database
- Reporting views
- Aggregated metrics
- Historical warehouse (future)
- Dashboard layer

## Analytics Events
- Invitation Created
- Pass Issued
- Pass Viewed
- QR Displayed
- Scan Started
- Scan Allowed
- Scan Denied
- Entry Confirmed
- Exit Confirmed
- Incident Created
- Policy Published

## Data Governance
- Metric definitions documented
- Refresh timestamps displayed
- Confidence indicators
- Role-based access
- Sensitive fields masked

## Acceptance Criteria
- Consistent KPI definitions
- Fast dashboard loading
- Secure exports
- Historical trending
- Drill-down capability
- Tenant isolation maintained

## Phase Exit
Reporting & Analytics baseline complete.

Next Phase: Phase 16 — Testing Strategy.
