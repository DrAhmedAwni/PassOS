# Migration qualification evidence

Migration 001 through 015 are registered in deterministic order, checksum
protected, and executed transactionally with rollback on failure. R1 has no prior
released database version, so its only supported baseline is a clean PostgreSQL
database; upgrades from unreleased development schemas are intentionally not a
supported production contract.

`corepack pnpm verify:migrations` created a uniquely named clean database, applied
all 15 migrations in 933 ms, verified the journal through
`015-commercial-support`, and completed an idempotent rerun in 14 ms without
adding journal rows. It then:

- changed a recorded checksum and proved the runner rejected it with
  `MIGRATION_CHECKSUM_MISMATCH`;
- verified zero invalid/unready indexes and zero remaining blocked locks;
- found tenant scope on 74 table definitions;
- forced and inspected representative query plans using
  `invitations_tenant_host_status_time`, `access_decisions_scope_time`, and
  `audit_events_tenant_time`;
- verified ordered transaction, rollback, checksum, index, and tenant invariants
  with two passing tests; and
- removed the isolated qualification database after the exercise.

There are no data backfills in R1 migrations 001–015, so resumable
tenant-bounded-backfill verification is not applicable. Future backfills must add
their own cursor/checkpoint, tenant bound, resume, lock, and corrective
roll-forward exercise before registration.

The local development database also accepted migration 015. Production recovery
RPO/RTO and production-shaped lock duration remain separate OD-002/T231 release
qualifications and are not claimed by this migration rehearsal.
