# PassOS Project Brain — Phase 12 Database Design

Version: 1.0

## Purpose
Define the production database architecture for PassOS with multi-tenancy, auditability, scalability, and security.

## Database Principles
- PostgreSQL as primary relational database
- Multi-tenant aware
- UUID primary keys
- Soft delete where appropriate
- Immutable audit history
- Versioned configuration
- Referential integrity
- Least-privilege access

## Core Domains
- Tenant
- Organization
- Site
- Building
- Zone
- Access Point
- Identity
- Account
- Relationship
- Role
- Authority
- Permission
- Pass
- QR Credential
- Invitation
- Device
- Operator
- Movement
- Incident
- Restriction
- Notification
- Configuration
- Subscription
- Billing
- Audit

## Example Core Tables
- tenants
- organizations
- sites
- buildings
- zones
- access_points
- identities
- accounts
- relationships
- roles
- permissions
- authorities
- invitations
- passes
- qr_credentials
- scanner_devices
- operators
- movements
- incidents
- restrictions
- notifications
- subscriptions
- invoices
- audit_events
- configuration_versions

## Relationship Rules
- One Tenant → Many Organizations
- One Organization → Many Sites
- One Site → Many Access Points
- One Identity → Many Passes
- One Pass → Many QR Credentials (historical)
- One Device → Many Movements
- Every business entity → Many Audit Events

## Constraints
- UUID PKs
- Foreign keys enforced
- Unique business references
- Optimistic locking for versioned records
- Tenant isolation on all transactional tables

## Index Strategy
Indexes on:
- UUID
- Tenant ID
- Organization ID
- Identity ID
- Pass Status
- Credential Token Hash
- Device ID
- Movement Timestamp
- Audit Timestamp

## Audit
Every change records:
- Actor
- Timestamp
- Source Application
- Before/After Values
- Correlation ID

## Migrations
- Version controlled
- Forward-only
- Rollback tested
- Seed data separated

## Backup
- Daily full backups
- Point-in-time recovery
- Retention policy
- Restore verification

## Acceptance Criteria
- Referential integrity maintained
- Tenant isolation enforced
- Query performance optimized
- Audit complete
- Migration repeatable

## Phase Exit
Database Design baseline complete.

Next Phase: API Specification.
