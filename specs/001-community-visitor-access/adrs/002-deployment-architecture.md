# ADR-002: R1 Deployment Architecture

**Status**: Accepted

**Context**: Core access workflows require transactions and the pilot cannot absorb
unnecessary distributed-systems operations.

**Decision**: Deploy one modular-monolith API and separately scalable worker
processes. Enforce bounded modules and ports that permit later extraction.

**Alternatives**: Full microservices; selectively extracted services now; one
undifferentiated application.

**Consequences**: Strong consistency and simpler operations; module-boundary tests
and ownership are mandatory to avoid a big ball of mud.

**Security impact**: Central policy enforcement with explicit module privileges.

**Tenant-isolation impact**: One consistent tenant-context pipeline across modules.

**Operational impact**: Fewer deployables; workers scale independently.

**Testing impact**: Module contract tests plus whole-process integration tests.

**Migration/reversal**: Outbox, API, and port contracts are extraction seams.

**Related requirements**: All FR groups; DEC-023; PRD R1 architecture.
