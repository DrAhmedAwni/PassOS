# PassOS Release 1 Deployment and Operations

## Runtime Topology

Production uses containerized workloads on Kubernetes:

- Web assets for User Web, Admin Web, and Platform Console served through an edge/CDN layer.
- NestJS API deployment with horizontal replicas and no local authoritative state.
- Worker deployments separated by workload class: notifications, files, exports, reconciliation/offline sync, and maintenance.
- PostgreSQL as the authoritative managed database with encrypted storage and point-in-time recovery capability.
- Redis for non-authoritative cache/rate limiting and BullMQ transport.
- S3-compatible object storage for quarantined uploads, approved files, and generated exports.
- External OIDC, notification, malware-scanning, and optional subscription providers behind adapters.

Environments are `local`, `test`, `staging`, and `production`. Each has distinct identities, networks, databases, object stores, encryption/signing keys, notification routes, and device enrollment roots. Tenant data is never copied from production to lower environments without an approved sanitized process.

## Build and Promotion

1. A protected commit produces versioned web bundles and OCI images once.
2. CI records tests, SBOM, vulnerability results, image digest, migration set, and OpenAPI compatibility.
3. Images are signed and promoted by digest; environments do not rebuild source.
4. Configuration and secrets are supplied at deployment, schema-validated, and never embedded in images.
5. Staging qualification uses the same manifests/chart and topology class as production.
6. Production promotion requires release, security, operations, OD-001, OD-002, and OD-003 evidence appropriate to the enabled feature set.

## Database Change Strategy

- Migrations are ordered, immutable after release, and tested from every supported production baseline.
- Use expand → migrate/backfill → switch readers/writers → contract for incompatible changes.
- Deployments remain compatible with both sides of an in-progress expansion.
- Large backfills are resumable, observable, tenant-bounded, and rate limited.
- Destructive contract migrations require verified backup/restore evidence and a separate approval window.
- Rollback normally means application roll-back while the expanded schema remains; irreversible data transforms require a tested roll-forward plan.

## Deployment Sequence

1. Confirm change window, artifact digests, approvals, capacity, backups, and provider status.
2. Apply additive infrastructure and database changes.
3. Deploy workers that can consume old and new event shapes.
4. Deploy API canary; run health, authorization, tenant isolation, and scan smoke tests.
5. Gradually shift traffic while observing errors, latency, database contention, queues, and decision reason distribution.
6. Deploy web applications and scanner minimum-version policy only after compatible API capacity exists.
7. Enable internal feature flags or tenant modules in approved pilot scope.
8. Complete post-deployment audit, synthetic transactions, notification, export, offline-bundle, and restore-readiness checks.

## Rollback and Feature Control

- Application rollback uses the prior signed image digest when schema compatibility permits.
- Risky capabilities are disabled through governed server-side feature/module configuration, never by bypassing authorization or audit.
- Offline validation remains disabled by default and is enabled only for approved tenant/site/access-point/device scopes after its security tests pass.
- Credential format, policy, or signing changes support an overlap window and explicit version rejection rules.
- If rollback could corrupt evidence, stop traffic for the affected action and use the tested roll-forward or reconciliation procedure.

## Availability and Safe Failure

- Readiness requires database connectivity and valid configuration; liveness does not restart healthy processes merely because an external provider is degraded.
- Identity, notification, subscription, analytics, storage, Redis, and queue failures have explicit degraded behavior.
- Scan evaluation fails closed when authoritative state is unavailable unless a valid approved offline bundle applies.
- Provider calls have bounded timeouts, retries with jitter where safe, circuit breaking, and idempotency/deduplication.
- Queue backlog, dead-letter state, stale outbox records, expired offline bundles, and confirmation reservations have alerts and runbooks.

## Backup and Disaster Recovery

`[NEEDS CLARIFICATION: OD-002 must approve production RPO, RTO, backup frequency, retention, recovery region, and acceptable provider dependencies before launch.]`

The design supports encrypted database backups plus point-in-time recovery, object versioning/replication as approved, infrastructure/configuration as code, protected signing/encryption key recovery procedures, and regularly rehearsed clean-environment restoration. Recovery proves tenant isolation, Movement/audit integrity, outbox consistency, file reachability, and key/version compatibility before reopening traffic.

## Observability

OpenTelemetry traces, structured logs, and metrics use correlation, tenant, site, access point, device, shift, decision, and job identifiers where permitted. Credential presentations, secrets, unrestricted personal data, and sensitive restriction reasons are redacted.

Release dashboards cover:

- API availability, latency, error and authorization-denial rates.
- Scan outcome/reason distribution and confirmation expiry.
- PostgreSQL saturation, locks, replication/backup health, and migration progress.
- Redis and queue availability, backlog, retries, dead letters, and outbox age.
- Offline bundle age, sync backlog/conflicts, and revoked-device contact.
- Notification/provider outcomes, file scan status, exports, audit pipeline health, and support sessions.

## Operational Runbooks

Before production, Operations owns tested runbooks for tenant/site onboarding, device enrollment/revocation, shift recovery, credential compromise, offline bundle revocation, queue/provider outage, database saturation, reconciliation backlog, audit gap, file malware alert, support-session abuse, backup restore, key rotation, and privacy/security incident response.

## Pilot Rollout

Start with internal synthetic use, then a single approved pilot organization/site, then bounded expansion by tenant and access point. Each stage has entry/exit criteria, trained operators, support coverage, telemetry review, feedback capture, and a rollback/disable decision owner. Expansion is prohibited while critical defects, cross-tenant findings, unexplained decision anomalies, or failed recovery evidence remain open.
