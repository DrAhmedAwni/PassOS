# ADR-006: Persistence, Redis, and Migrations

**Status**: Accepted

**Context**: R1 needs relational integrity plus explicit control of scan concurrency,
reporting, tenant predicates, migrations, and offline-only local storage.

**Decision**: PostgreSQL 18 is authoritative. Use TypeORM behind repository ports for
routine modules and reviewed parameterized SQL for safety/performance hotspots. Use
forward migrations with expand/contract and corrective-forward recovery. Redis is
non-authoritative and limited to cache, rate limit, idempotency, queue, and temporary
reservation state.

**Alternatives**: Prisma; pure query builder; Active Record domain; Redis authority.

**Consequences**: Balanced productivity/control; dual persistence styles require
shared transaction and review conventions.

**Security impact**: Parameter binding, tenant predicates, least-privilege DB roles,
encrypted transport/backups, and migration review.

**Tenant-isolation impact**: Tenant ID and composite constraints on every owned record.

**Operational impact**: PITR, index/query monitoring, lock/downtime analysis.

**Testing impact**: Testcontainers, migration compatibility, concurrency, restore tests.

**Migration/reversal**: Expand/contract; no assumption of automatic down migration.

**Related requirements**: FR-TEN, FR-DEC, FR-CONF, FR-MOV, FR-AUD; NFR-REL/SCALE.
