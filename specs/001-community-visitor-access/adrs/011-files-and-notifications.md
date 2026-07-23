# ADR-011: Files, Object Storage, and Notifications

**Status**: Architecture accepted; providers require approval

**Context**: Imports, exports, incident evidence, branding, documents, and messages
must be durable, scoped, validated, and decoupled from access truth.

**Decision**: Use provider-neutral S3-compatible storage and messaging adapters.
PostgreSQL stores metadata/intent; outbox workers perform upload scan, delivery,
retry, fallback where configured, status, and cleanup. Links are short-lived and
server-authorized; raw permanent URLs are never exposed.

**Alternatives**: Local-only files; provider SDKs in domain modules; synchronous
message send inside Pass transaction.

**Consequences**: Provider portability and reliable business transactions; adapters
and lifecycle jobs add implementation scope.

**Security impact**: Tenant keys, encryption, malware/type/size checks, EXIF removal,
sensitive-content limits, delivery protection.

**Tenant-isolation impact**: Object keys, metadata, templates, jobs, and delivery are scoped.

**Operational impact**: Provider outage, dead-letter, abandoned upload, lifecycle monitoring.

**Testing impact**: Malicious upload, unauthorized download, retries, duplicate delivery.

**Migration/reversal**: Provider ports and stored checksums support migration.

**Related requirements**: FR-NOT, FR-PRIV, FR-REP, FR-RES, FR-SUP.
