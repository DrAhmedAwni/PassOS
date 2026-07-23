# PassOS Foundation Controls

**Status**: Implemented foundation baseline  
**Owner**: Architecture, Security, Data, and Platform  
**Review date**: 2026-07-23

## Tenant boundary

Tenant context is verified from active memberships. Requested tenant and organization
headers select context but never grant authority. Repository predicates, cache keys,
jobs, object keys, report/export filters, audit records, and outbox events carry the
verified tenant identifier. Missing or mismatched context fails closed with stable
codes.

PostgreSQL repositories use parameterized tenant predicates. Table identifiers are
constructor-validated and cannot be supplied by a request. Redis keys follow
`passos:{environment}:{tenant}:{namespace}:{key}` and cache failure becomes a miss;
it never creates permission or entitlement truth.

## Authorization

The central authorization decision independently evaluates principal, tenant,
organization, permission, scoped authority, entitlement, resource lifecycle,
relationship, purpose, and step-up assurance. All inputs must pass. Entitlement
evaluation remains separate from permission and authority evaluation. The API guard
denies when no immutable authorization context is attached.

OIDC validation is behind application ports. The adapter validates signature,
issuer, audience, expiry, subject, assurance methods, and session identifiers using
configured JWKS. Session revocation and logout are explicit adapter responsibilities.

## HTTP and contracts

The Nest/Fastify boundary is versioned under `/v1`, caps request bodies at 1 MiB,
uses bounded connection/request timeouts, propagates a correlation ID, negotiates
English or Arabic, and returns `{ success, data, meta, errors }`. Unexpected
exceptions return a safe `INTERNAL_ERROR`; exception details are not disclosed.
Cursor sizes and idempotency keys are bounded by shared contract functions.

## Migration and persistence

Migration `001-foundation` creates a checksum journal, lifecycle reference data,
append-oriented audit records, transactional outbox records, and file metadata.
Each run records build, actor, correlation, timestamps, checksum, and result.
Transactions commit or roll back as one unit. Audit and outbox writers use the same
database transaction and reject cross-tenant pairs.

Breaking migrations follow expand, compatible deployment, bounded tenant backfill,
switch, and contract. Corrective-forward recovery is preferred. Production
migrations require the OD-002 recovery approval and rehearsal evidence.

## Workers, files, and telemetry

BullMQ jobs contain tenant and idempotency keys, use deterministic job IDs, bounded
attempts, exponential backoff with jitter, and retained failed records for
dead-letter review. The outbox relay locks bounded batches with `SKIP LOCKED`.

Files receive opaque tenant-scoped keys, media/size validation, SHA-256 integrity,
quarantine and malware state, legal-hold-aware lifecycle, and server-authorized
downloads limited to five minutes. Object storage never grants tenant authority.

Logs are structured and recursively redact credentials, authorization headers,
tokens, QR presentations, email, phone, and national identifiers. Traces, metrics,
liveness, readiness, dependency status, and correlation use vendor-neutral
OpenTelemetry APIs. Telemetry is operational evidence, not the immutable audit log.

## Verification

Foundation suites cover tenant isolation, authorization decision tables, API
envelopes, audit completeness, telemetry redaction, public-contract persistence
exclusion, architecture boundaries, and deterministic fixtures. The local
PostgreSQL migration and `/v1` health endpoints are exercised during validation.
