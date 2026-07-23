# ADR-012: Reporting, Observability, and Test Toolchain

**Status**: Accepted; telemetry backend remains provider decision

**Context**: R1 must distinguish operational evidence, expose freshness/confidence,
and prove every requirement through production-like tests.

**Decision**: Use Tenant-filtered PostgreSQL views/aggregates for R1 reporting;
OpenTelemetry-compatible instrumentation, structured logs, metrics, traces, health,
and alerts; Vitest/React Testing Library/axe/Playwright for TypeScript/web,
Jest/RNTL/Detox for Scanner, Testcontainers for integration, OpenAPI compatibility,
and k6 for performance/concurrency.

**Alternatives**: Warehouse in R1; vendor-specific telemetry in domain code; one test
framework forced across native/web; manual-only critical validation.

**Consequences**: Strong traceability and vendor portability; multiple test layers
and metric governance need ownership.

**Security impact**: Redaction, separation of security/audit telemetry, scoped reports.

**Tenant-isolation impact**: Tenant predicates and negative report/export tests.

**Operational impact**: Metric ownership, SLO dashboards after target approval, alert runbooks.

**Testing impact**: This ADR defines the baseline tool matrix and field/manual complements.

**Migration/reversal**: Exporter adapters allow telemetry backend change; warehouse later.

**Related requirements**: FR-REP, FR-AUD, NFR-OBS, FR-OPS, all traceability groups.
