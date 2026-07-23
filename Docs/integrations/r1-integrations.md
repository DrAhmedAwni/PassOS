# R1 integration contracts

- OIDC: authorization code with PKCE, exact issuer/audience, MFA/step-up claims,
  key rotation, logout/revocation propagation, and stable internal account IDs.
- Object storage: S3-compatible adapter, server-assigned tenant keys, encryption,
  quarantine/malware scan, checksums, lifecycle, and short-lived downloads.
- Notifications: outbox intent, deterministic deduplication, bounded retry,
  provider reconciliation, minimum payload, and visible delivery status.
- PostgreSQL: versioned forward migrations, checksum journal, transactional audit
  and outbox, tenant-bounded queries, PITR and restore verification.
- Redis: cache/rate/queue acceleration only; loss must not change access truth.
- Observability: OpenTelemetry metrics/traces with redaction, tenant-safe labels,
  OD-linked dashboards/alerts, and synthetic fail-safe checks.
- Subscription provider: adapter with last-known state and bounded grace; failure
  can restrict new paid capability but cannot alter gate truth.

Provider products, regions, residency, contractual controls, and production
credentials remain a procurement/owner approval gate.
