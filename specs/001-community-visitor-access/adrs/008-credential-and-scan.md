# ADR-008: QR Credential, Scan, and Confirmation

**Status**: Accepted — R1 online credential profile Security-approved

**Security approval record**: 2026-07-23. The project authority accepted the
recommended Security profile for implementation, with production key custody and
rotation rehearsal remaining release-readiness evidence. This ADR is the repository's
credential-and-scan decision; earlier references to an uncreated ADR-012 resolve here.

**Context**: Pass, QR Credential, Scan Attempt, Access Decision, Confirmation, and
Movement are separate and single-use/concurrent access must be safe.

**Decision**: Use opaque high-entropy online credential references with keyed lookup
digests. Scan validation atomically records the attempt, evaluates scoped evidence,
reserves constrained use/capacity, records an explainable Decision, and issues a
short-lived confirmation opportunity. Confirmation is a distinct idempotent
transaction that appends Movement only after revalidation.

**Alternatives**: Personal-data QR; self-contained default token; Redis-only
reservation; Movement on ALLOW.

**Consequences**: Strong revocation/privacy/concurrency; online lookup is default.

## Approved R1 Online Profile

| Control | Approved profile |
|---|---|
| Presentation entropy | 256 random bits from the platform CSPRNG; UUIDs and `Math.random()` are prohibited |
| Encoding | RFC 4648 base64url without padding, exactly 43 ASCII characters for a 32-byte token; reject non-canonical input |
| Stored lookup | HMAC-SHA-256 over a purpose-separated and Tenant-separated input; store only the 43-character digest and key-profile ID |
| Key material | Independent 256-bit HMAC keys held outside application data in the approved secrets/KMS boundary; keys never enter logs, analytics, database rows, or client bundles |
| Purpose separation | Credential and public-link inputs use distinct context labels so one token class cannot resolve as the other |
| Public link | Independent 256-bit token and digest; short lifecycle, no-store/no-referrer response controls, generic misses, and rate limiting |
| QR content | Opaque credential presentation only; no Pass ID, Identity, contact, Tenant, location, validity, or policy data |
| Key lifecycle | `active` → `verify-only` → `retired`; only the active key issues tokens, verify-only keys resolve unexpired records, and retired keys cannot resolve |
| Scheduled rotation | Rotate the active generation key at least every 90 days and on each material security release |
| Emergency rotation | On suspected compromise, stop issuance immediately, promote a new active key, reissue affected active credentials/links, revoke prior material, then retire and destroy the old key after evidence review |
| Grace/removal | Retain a verify-only key only through the maximum expiry of records it issued plus approved clock tolerance; then destroy it and retain only non-secret audit metadata |
| Logging/caching | Raw credentials and link tokens are prohibited in logs, traces, metrics, URLs captured by analytics, caches, provider references, and database/outbox payloads |
| Comparison and lookup | Use indexed digest lookup inside Tenant/key-profile scope; downstream credential and Pass lifecycle checks still fail closed |
| Manual code | Not approved in this profile; a later manual-code design requires separate entropy, throttling, and Security review |

The profile exceeds NIST SP 800-63B's current minimum random-value security strength,
uses the URL-safe encoding defined by RFC 4648, and follows OWASP guidance to use a
CSPRNG and formal key generation, storage, rotation, and compromise processes.

Authoritative references:

- https://pages.nist.gov/800-63-4/sp800-63b.html#random-values
- https://www.rfc-editor.org/rfc/rfc4648.html#section-5
- https://cheatsheetseries.owasp.org/cheatsheets/Cryptographic_Storage_Cheat_Sheet.html

**Tenant-isolation impact**: Lookup is always Tenant/Organization scoped and opaque.

**Operational impact**: Reservation-expiry cleanup and decision/reason monitoring.

**Testing impact**: Replay, wrong scope, revocation race, concurrent gates,
idempotency, timeout, fail-secure errors.

**Migration/reversal**: Credential versions permit new profiles and rotation.

**Related requirements**: FR-CRED, FR-POL, FR-DEC, FR-CONF, FR-MOV.
