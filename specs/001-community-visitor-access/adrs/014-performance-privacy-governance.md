# ADR-014: Performance and Privacy Approval Gates

**Status**: Accepted governance decision

**Context**: The PRD contains provisional performance figures but no approved
production capacity/SLA, RPO/RTO, or purpose-specific retention schedule.

**Decision**: Build benchmark and lifecycle mechanisms now, but do not invent binding
values. OD-001 approves workload/latency/capacity targets before implementation
freeze; OD-002 approves availability/recovery targets; OD-003 requires Privacy Owner
approval before production personal data. Missing approval blocks the dependent gate.

**Alternatives**: Treat proposals as commitments; choose industry defaults silently;
defer mechanisms entirely.

**Consequences**: Honest commitments and measurable design; accountable decisions are
required on schedule.

**Security impact**: Prevents unsafe retention and under-tested capacity/recovery.

**Tenant-isolation impact**: Workloads and lifecycle tests include multiple Tenants.

**Operational impact**: Owners, due gates, benchmark reports, restore and deletion evidence.

**Testing impact**: P50/P95/P99, concurrency, recovery, retention/legal-hold workflows.

**Migration/reversal**: Targets and schedules are versioned decisions/configuration.

**Related requirements**: NFR-PERF, NFR-REL, NFR-PRIV, SC-014, OD-001–OD-003.
