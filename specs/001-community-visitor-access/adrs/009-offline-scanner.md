# ADR-009: Offline Scanner Bundle and Local State

**Status**: Accepted for R1 implementation; production enablement remains conditional

**Security approval record**: 2026-07-23. The project authority accepted the
recommended security profile below for implementation. Offline remains disabled by
default. Production enablement still requires the Phase 17 physical-device, recovery,
key-custody, and named Security/Pilot Owner revalidation evidence.

**Context**: Offline validation is risk-tiered and cannot become a Tenant replica or
unrestricted local acceptance.

**Decision**: Use a device-bound signed/versioned minimum-data bundle, encrypted
SQLite local store, Android Keystore-protected keys, local replay/usage cache, and an
encrypted append-oriented sync queue preserving device time and server receipt time.

## Approved R1 offline profile

| Control | Approved profile |
|---|---|
| Signature | Ed25519 over deterministic UTF-8 JSON; verification keys are versioned and pinned through governed configuration |
| Content integrity | SHA-256 content hash plus signature; any mismatch, unsupported schema, or key-profile state fails closed |
| Local encryption | AES-256-GCM per record with unique 96-bit nonce and authenticated scope metadata |
| Key storage | Non-exportable per-device AES key generated and held by Android Keystore; hardware-backed/StrongBox is preferred and its availability is reported, never silently claimed |
| Storage | SQLite stores only encrypted bundle/event payloads plus minimum non-sensitive queue metadata; AsyncStorage and plaintext SQLite are prohibited |
| Scope binding | Exact Tenant, Organization, Site, Access Point, Device, direction, policy version, credential class, and risk tier |
| Lifetime | Maximum eight hours from issuance, matching OD-002; policy may shorten it and the scanner displays issue, age, and expiry |
| Revocation ceiling | Offline authority ends at bundle expiry or earlier explicit local revocation/update signal; high-risk, revoked, unknown, or stale cases remain online-only |
| Clock profile | UTC wall time plus monotonic sequence/evidence; more than two minutes future skew, wall-clock rollback beyond 30 seconds, monotonic regression, or unavailable trusted timing fails closed |
| Queue | Append-only, encrypted, device/Tenant scoped, monotonically sequenced, checksummed, and durable across restart; acknowledgement advances only a contiguous watermark |
| Synchronization | Ordered bounded batches, idempotent local IDs, server receipt time, duplicate receipts, conflict preservation, and reconciliation reference |
| Device posture | Revoked, integrity-failed, critical-update-blocked, copied-device, or key-invalid state blocks new offline decisions while preserving queued evidence |
| Data minimization | Credential lookup digests/status, permitted directions/actions, minimum restriction effect, governed reason taxonomy, and policy metadata only; no name, contact, document, address, or raw QR |
| Secure clear | Decrypted material remains memory-bounded, is not logged, and is cleared on expiry, revocation, logout/handoff, quarantine, or storage integrity failure |
| Reversal | Organization/access-point/device feature controls disable offline immediately for future bundles; queued evidence remains recoverable and auditable |

**Alternatives**: Plain SQLite/AsyncStorage; full Tenant replica; unrestricted bundle;
online-only for all pilots.

**Consequences**: Controlled continuity with reconciliation complexity. High-risk
flows remain online-only.

**Security impact**: Bundle signature/encryption profile, key lifecycle, root/jailbreak
policy, app integrity, secure clear, and revocation require approval.

**Tenant-isolation impact**: Bundle and every local event bind Tenant, Organization,
Site, Access Point, Device, policy version, and expiry.

**Operational impact**: Bundle freshness, queue depth, clock anomalies, sync conflicts.

**Testing impact**: Expiry, restart, tamper, theft, revocation, conflict, weak network.

**Migration/reversal**: Offline feature flag can remain disabled; bundle versions migrate.

**Related requirements**: FR-OFF, FR-SCAN, FR-RES, FR-AUD; US7–US8.
