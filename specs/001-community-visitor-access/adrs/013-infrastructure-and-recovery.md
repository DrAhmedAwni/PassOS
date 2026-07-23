# ADR-013: Infrastructure, Environments, and Recovery

**Status**: Architecture accepted; cloud/region and numerical objectives require approval

**Context**: Approved deployment uses containers, Kubernetes, isolated environments,
PostgreSQL, Redis, object storage, secrets management, and disaster recovery.

**Decision**: Use IaC and Helm for immutable container deployments. Isolate production
and DR accounts/clusters from non-production; isolate databases, secrets, storage,
configuration, and monitoring by environment. Tenants remain application/data
boundaries rather than namespaces. Implement PITR-capable backup, restore exercises,
configuration/object/secrets recovery, failover and communication runbooks.

**Alternatives**: One shared cluster/account; per-Tenant cluster; manual infrastructure;
single-node production.

**Consequences**: Strong environment control and portable deployment; platform
operations investment is required.

**Security impact**: Network policy, secret rotation, WAF/gateway, image signing/scanning.

**Tenant-isolation impact**: App/data controls remain mandatory despite infra isolation.

**Operational impact**: Cloud/region, capacity, RTO/RPO, backup retention, and DR
frequency require OD-002/provider approval.

**Testing impact**: Deployment, rollback, restore, failover, environment-drift exercises.

**Migration/reversal**: Portable containers/Helm and storage/identity adapters reduce lock-in.

**Related requirements**: FR-OPS, NFR-REL, NFR-SCALE, NFR-OBS.
