# ADR-007: Domain Events, Outbox, and Workers

**Status**: Accepted

**Context**: Notifications, imports, exports, reports, file scans, configuration,
retention, synchronization, and reconciliation need durable asynchronous execution.

**Decision**: Raise in-process domain events, persist external work in the same
PostgreSQL transaction through an outbox, and dispatch idempotent BullMQ jobs through
Redis to worker processes. Consumers assume at-least-once delivery.

**Alternatives**: In-process only; managed broker immediately; queue without outbox.

**Consequences**: No database/queue dual-write gap; outbox relay and cleanup add work.

**Security impact**: Minimum-data versioned envelopes, redaction, authenticated workers.

**Tenant-isolation impact**: Every event/job includes verified Tenant context.

**Operational impact**: Queue depth, retries, dead letters, lag, outbox age monitoring.

**Testing impact**: Crash/replay/idempotency/order/provider-failure tests.

**Migration/reversal**: Broker port permits managed-bus extraction without domain changes.

**Related requirements**: FR-NOT, FR-REP, FR-OFF, FR-CFG, FR-AUD, NFR-OBS.
