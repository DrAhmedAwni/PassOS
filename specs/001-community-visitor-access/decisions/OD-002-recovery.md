# OD-002 — Availability and Recovery Qualification

**Status**: Recommended R1 planning baseline accepted by the requester  
**Accepted**: 2026-07-23  
**Decision class**: Non-contractual pilot recovery objective  
**Production revalidation**: Product, Operations, Architecture, Security, Data, Privacy, and Pilot Owner before go-live  
**Review date**: After the first clean-environment exercise and no later than 2026-10-23

The requester authorized these recommended values so Phase 2 can close. They are
engineering and exercise targets, not customer-facing SLA commitments. A
production release still requires measured clean-environment restore evidence and
named accountable approvers.

| Required decision | Recommended R1 baseline | Evidence/owner |
|---|---|---|
| Availability objective and exclusions | 99.9% monthly pilot SLO for online scan-decision and confirmation APIs. Exclude pre-announced maintenance up to 4 hours/month, customer network/device failure, and force majeure; exclusions must still be measured and reported | Product and Operations |
| PostgreSQL RPO/RTO | RPO ≤15 minutes and RTO ≤2 hours from incident declaration; encrypted continuous WAL/PITR plus daily recoverable backup; restore must verify tenant isolation, Movement/audit integrity, outbox consistency, and migration journal | Operations and Data |
| Object/config/key recovery objectives | Configuration and active security-key metadata: RPO ≤15 minutes/RTO ≤2 hours; object files: RPO ≤24 hours/RTO ≤4 hours. Key material uses an approved escrow/recovery procedure and never appears in ordinary backups or logs | Operations and Security |
| Backup frequency and retention | PostgreSQL PITR window 7 days, encrypted daily backup retained 35 days, and month-end backup retained 12 months; object versioning/lifecycle recovery retained 35 days. Privacy deletion and legal-hold rules govern restored data and may shorten non-required retention | Operations and Privacy |
| DR topology and failover authority | Multi-zone primary region; infrastructure-as-code recovery into an approved secondary region/account. Incident Commander recommends failover; Operations Lead and Security jointly authorize it after data-loss, integrity, and tenant-isolation assessment | Architecture and Operations |
| Restore/failover exercise frequency | Automated backup integrity check daily; representative restore test monthly; clean-environment restoration quarterly; secondary-region failover exercise twice yearly and before the first production pilot | Operations |
| Degraded scanner and offline boundaries | Online remains authoritative. Only pre-approved low-risk scopes with a valid encrypted, signed, device-scoped bundle may work offline. The R1 runtime limit is 15 minutes from issuance (a safety tightening from the original eight-hour planning ceiling); high-risk/revoked/stale/unverifiable cases fail closed. Offline activity preserves event time and synchronizes on reconnect | Security and Pilot Owner |
| Communication/escalation and abort thresholds | Page Operations/Security within 5 minutes of a critical alert; appoint Incident Commander within 15 minutes; notify Product/Pilot Owner within 30 minutes; provide hourly updates. Abort recovery or keep access closed on tenant-isolation uncertainty, audit/Movement integrity failure, unverified keys, or unexplained data loss | Operations |

## Recovery acceptance and change control

- Recovery must start from documented infrastructure, encrypted backups, controlled
  secrets/key recovery, and a clean environment rather than an intact application host.
- Redis is reconstructable and is not restored as authoritative state. Outbox and
  queue work must be replayed idempotently from PostgreSQL; unresolved jobs are
  quarantined with evidence.
- Restoration evidence records timestamps, operators, source backup, checksums,
  row/integrity reconciliation, effective RPO/RTO, gaps, decisions, and approval.
- Restored personal data immediately re-enters retention/deletion/legal-hold
  enforcement; restoration must not resurrect data beyond its approved lifecycle.
- Any relaxation of RPO/RTO, exercise frequency, integrity gates, or offline safety
  requires recorded Operations, Architecture, Security, and Product approval.
