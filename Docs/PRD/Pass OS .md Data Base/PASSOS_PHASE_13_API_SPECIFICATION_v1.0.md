# PassOS Project Brain — Phase 13 API Specification

Version: 1.0

## Purpose
Define the production API contracts for all PassOS applications and integrations.

## API Principles
- REST-first
- JSON payloads
- Versioned APIs (/v1)
- Idempotent where applicable
- Secure by default
- Tenant-aware
- Backward compatible

## Authentication
- OAuth2 / OpenID Connect
- JWT Access Tokens
- Refresh Tokens
- API Keys (server-to-server)
- Optional SSO
- Device Authentication for scanners

## Authorization
- RBAC
- Scoped Authority
- Policy Evaluation
- Tenant Isolation

## Core API Groups
- Authentication
- Accounts
- Organizations
- Sites
- Access Points
- Identities
- Relationships
- Roles
- Authorities
- Invitations
- Passes
- QR Credentials
- Scanner Devices
- Movements
- Incidents
- Restrictions
- Notifications
- Reports
- Configuration
- Billing
- Subscriptions
- Audit

## Example Endpoints
GET    /v1/organizations
POST   /v1/organizations
GET    /v1/passes/{id}
POST   /v1/invitations
POST   /v1/scans/validate
POST   /v1/scans/confirm
GET    /v1/reports/attendance

## Webhooks
- invitation.created
- pass.issued
- pass.revoked
- scan.allowed
- scan.denied
- movement.entry
- movement.exit
- incident.created
- subscription.updated

## Event Contracts
- PassIssued
- PassRevoked
- InvitationApproved
- EntryConfirmed
- ExitConfirmed
- DeviceApproved
- DeviceRevoked
- PolicyPublished

## Standard Response
{
  "success": true,
  "data": {},
  "meta": {},
  "errors": []
}

## Error Model
- 400 Bad Request
- 401 Unauthorized
- 403 Forbidden
- 404 Not Found
- 409 Conflict
- 422 Validation Error
- 429 Rate Limited
- 500 Internal Error

Each error includes:
- code
- message
- correlationId

## Pagination
- page
- pageSize
- total
- nextCursor (cursor mode where needed)

## Filtering
- search
- status
- date range
- tenant
- organization
- site

## Rate Limiting
- Public APIs
- Authenticated APIs
- Scanner APIs
- Admin APIs
- Partner APIs

## SDK Guidance
Official SDK targets:
- TypeScript
- Kotlin
- Swift
- .NET
- Python

## Versioning
- URI versioning
- Deprecation notices
- Sunset policy
- Compatibility window

## Acceptance Criteria
- Consistent resource naming
- Secure authentication
- Stable contracts
- Idempotent mutations where appropriate
- Complete API documentation
- OpenAPI generation ready

## Phase Exit
API Specification baseline complete.

Next Phase: Phase 14 — Security Architecture.
