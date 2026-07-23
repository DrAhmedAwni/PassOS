# PassOS R1 Architecture Decision Records

## Implementation status

Phases 1–16 implemented the R1 domain/application/API/UI/worker slices, migrations
001–015, tests, telemetry, runbooks, and evidence. Phase 17 added privacy lifecycle,
production Helm/release automation, security threat inventory, English/Arabic and
WCAG checks, dashboards/alerts/synthetics, and integrated documentation on
2026-07-23. React Native 0.86 uses explicit Nx targets because
the Nx 23.1 React Native plugin currently declares support only below 0.85; this is
recorded in `docs/engineering/dependency-register.md` and does not alter ADR-004.

| ADR | Decision | Status | Required topics covered |
|-----|----------|--------|-------------------------|
| [001](001-repository-and-build.md) | Nx/pnpm integrated monorepo | Accepted | Repository strategy, monorepo build system |
| [002](002-deployment-architecture.md) | Modular monolith plus workers | Accepted | Modular monolith vs selective services vs microservices |
| [003](003-web-runtime.md) | Node/Nest/Fastify and React/Vite | Accepted | Web build tooling, runtime |
| [004](004-scanner-framework.md) | React Native Android-first | Accepted with field-spike gate | React Native vs Flutter |
| [005](005-authentication-authorization.md) | OIDC adapter and PassOS authorization | Provider approval required | Authentication provider, authorization implementation |
| [006](006-persistence-and-migrations.md) | PostgreSQL, TypeORM ports, explicit SQL | Accepted | ORM/database access, migration tooling, Redis usage |
| [007](007-events-and-workers.md) | Transactional outbox plus BullMQ | Accepted | Event bus, durable queue, outbox strategy |
| [008](008-credential-and-scan.md) | Opaque QR and transactional scan/confirmation | Security profile approval required | QR representation, hashing/lookup, concurrency |
| [009](009-offline-scanner.md) | Signed scoped bundle and encrypted SQLite | Security/field approval required | Bundle format, local storage, device key storage |
| [010](010-configuration-and-feature-flags.md) | JSON Schema configuration engine | Accepted | Configuration schema, feature flags |
| [011](011-files-and-notifications.md) | Provider-neutral object/messaging adapters | Provider approval required | Object storage, notification providers |
| [012](012-reporting-observability-testing.md) | PostgreSQL reporting and vendor-neutral telemetry | Accepted | Reporting queries, observability stack, test frameworks |
| [013](013-infrastructure-and-recovery.md) | Portable Kubernetes environments and DR | Provider/target approval required | Infrastructure provider, Kubernetes strategy, RPO/RTO |
| [014](014-performance-privacy-governance.md) | Approval-gated benchmarks and privacy schedules | Accepted governance | Performance targets, privacy/legal decisions |

All ADRs apply the PassOS source hierarchy. A superseding decision requires a new ADR
that links the replaced record; accepted records are never edited to hide history.
