# PassOS Release 1 Threat Model

## Scope and Method

This threat model covers the public pass experience, web applications, scanner application, API, workers, PostgreSQL, Redis, object storage, identity provider, notification providers, and operational access. It uses trust-boundary and STRIDE analysis, with tenant isolation, credential safety, and auditable authority treated as release-critical properties.

The model is reviewed at architecture approval, before pilot production, after any credential/offline design change, and after a material incident.

**Implementation review 2026-07-23:** TM-01 through TM-20 have mapped automated
or implemented evidence in `tests/security/threat-model/r1-threats.spec.ts`.
Provider, physical-device, penetration-test, recovery, and production-owner
acceptance remain open release gates; this review does not claim those results.

## Protected Assets

- Tenant-scoped identity, invitation, pass, movement, restriction, incident, and audit data.
- Credential secrets, signing/encryption keys, device credentials, and offline bundles.
- Authorization context: actor, effective authority, relationship, scope, purpose, and step-up state.
- Integrity of scan decisions, confirmations, immutable Movement evidence, and reconciliation corrections.
- Configuration and policy versions controlling access decisions.
- Operational availability at gates, including safe behavior during dependency failure.

## Trust Boundaries

1. Unauthenticated visitor browser to public API.
2. Workforce browser to OIDC provider and authenticated API.
3. Scanner device/operator session to device-authenticated API.
4. Online services to PostgreSQL, Redis, object storage, and queues.
5. Scanner local encrypted store to signed offline bundle and later synchronization.
6. PassOS to notification, identity, storage, and subscription providers.
7. Platform operations/support personnel to a named tenant and approved support purpose.

## Threats and Required Controls

| ID | Threat | Boundary/asset | Required prevention or mitigation | Verification evidence |
|---|---|---|---|---|
| TM-01 | Cross-tenant object reference or query leakage | API/database | Tenant context on every transactional record; server-derived scope; repository/query guards; composite tenant keys; deny ambiguous context | Negative API, repository, export, and support-session tests; SC-006 |
| TM-02 | Privilege escalation through role, relationship, or stale authority | Authorization | Central policy decision using permission, relationship, scope, purpose, time, and step-up; authority revocation checked at action time | Policy decision-table tests and revoked-authority integration tests |
| TM-03 | Platform support role used as implicit tenant authority | Support boundary | Named tenant, approved purpose, explicit grant, time limit, step-up, visible session marker, immutable audit | Support abuse-path tests and audit sampling |
| TM-04 | QR guessing, scraping, or leakage | Public/scanner boundary | High-entropy opaque credentials, short-lived public link tokens, rate limits, minimum-data displays, no token logging | Entropy review, log inspection, enumeration and rate-limit tests |
| TM-05 | Credential replay or concurrent overuse | Scan transaction | Atomic database transaction, credential lock/version check, usage reservation, idempotency key, bounded confirmation expiry | Concurrent single-use/count-limit tests; SC-007 |
| TM-06 | Duplicate or forged confirmation creates false movement | Confirmation | Decision-bound confirmation, device/operator proof, unique client ID, idempotent write, immutable evidence, state preconditions | Duplicate/reorder/timeout integration tests |
| TM-07 | Offline bundle tampering, copying, or stale use | Scanner local boundary | Signed and encrypted device-scoped bundles; expiry; sequence/version; revocation ceiling; rollback detection; explicit offline UI | Tamper, expiry, copied-device, rollback, and clock-skew tests |
| TM-08 | Offline queue deletion or repeated sync | Scanner/sync | Encrypted durable append queue; stable event IDs; acknowledgement watermark; server deduplication; reconciliation cases | Crash/restart, partial-sync, duplicate batch, and conflict tests |
| TM-09 | Compromised scanner device | Device boundary | Controlled enrollment, hardware-backed key where supported, short-lived proof, remote revocation, local minimization, no general workforce token | Device revocation and extracted-storage tests; operational runbook exercise |
| TM-10 | Configuration/policy manipulation | Admin/API | Schema validation, simulation, separation of draft/approval/publication, immutable version history, step-up for sensitive publication | Invalid-config, dual-control where configured, rollback, and audit tests |
| TM-11 | Audit deletion or event omission | Database/workers | Append-only application path, transactionally written audit/outbox evidence, restricted retention jobs, completeness monitors | Mutation-denial tests, event-to-audit reconciliation, SC-008 |
| TM-12 | Sensitive data exposed in logs, traces, exports, notifications, or QR | All | Field classification, structured redaction, no presentation token logging, scoped exports, minimum notification payload, signed download authorization | Automated secret/PII log tests, export authorization tests, privacy review gate |
| TM-13 | File upload malware or content confusion | Object storage | Allowlist type/size, isolated quarantine, malware scanning, server-assigned keys, content-disposition, short-lived download authorization | Malicious/polyglot upload and unauthorized download tests |
| TM-14 | Queue retry duplicates external effects | Workers/providers | Transactional outbox, deterministic deduplication keys, bounded retries, dead-letter review, provider status reconciliation | Retry/timeout/provider ambiguity tests |
| TM-15 | Redis loss changes authoritative decisions | Redis | Redis limited to cache, rate limits, locks with database-safe fallback, and queue transport; PostgreSQL remains authority | Redis flush/outage resilience tests |
| TM-16 | Denial of service at public links or scan endpoint | Edge/API | Rate limits by credential/device/network signals, bounded payloads, timeouts, load shedding, cached non-authoritative reads, capacity tests | Abuse and load tests under OD-001 gate |
| TM-17 | OIDC/session theft or weak authentication | Web/API | Authorization code + PKCE, secure cookies/token storage, issuer/audience validation, MFA and step-up, revocation/logout propagation | OIDC integration and session-revocation tests |
| TM-18 | Supply-chain or build compromise | CI/CD | Lockfiles, provenance/SBOM, dependency and secret scanning, protected releases, signed images, separated deploy identity | CI evidence and deployment admission checks |
| TM-19 | Destructive operator or migration action | Operations/database | Least privilege, reviewed migrations, backups, restore rehearsal, expand/migrate/contract, break-glass logging | Migration rehearsal and recovery evidence |
| TM-20 | Availability failure causes unsafe allow | Decision path | Fail closed for unavailable/invalid authority unless an approved offline policy applies; stable deny/review reason codes | Dependency-failure and chaos tests |

## Abuse Cases

- A user changes `X-Tenant-Id` to read or export another tenant's data.
- A guard replays a screenshot after the pass is revoked or already consumed.
- Two gates scan the same single-use credential concurrently.
- A stolen scanner is kept offline to evade revocation.
- A support operator opens an unrelated tenant without explicit delegated authority.
- An administrator publishes a malformed policy that would default to allow.
- A notification timeout causes repeated visitor messages or multiple active credential deliveries.
- A malicious report filter attempts to bypass row-level authorization or formula-inject an export.

## Security Release Gates

- No unresolved critical security defect and every high-risk defect has an approved disposition.
- Zero unauthorized cross-tenant reads, writes, exports, file access, audit access, or support access in the acceptance suite.
- Concurrent replay and count-limit tests demonstrate no over-admission.
- Offline tamper, expiry, rollback, copied-device, sync duplication, and revocation tests pass before offline mode is enabled.
- Audit sampling proves required actor, authority, scope, purpose, decision, and correlation evidence.
- OD-003 privacy approval records classification, minimization, retention, export, deletion/anonymization, and incident-handling rules before production data is accepted.

## Residual Risk and Ownership

Security Engineering owns threat-model approval. Product and Compliance own risk acceptance affecting product behavior or privacy. Operations owns runbook and recovery controls. Any accepted residual risk records owner, expiry/review date, affected tenants/environments, compensating controls, and evidence link.
