# ADR-001: Repository and Build System

**Status**: Accepted

**Context**: R1 includes three React apps, a React Native Scanner, NestJS API/workers,
shared contracts, design tokens, localization, authorization, and testing.

**Decision**: Use one pnpm workspace with Nx integrated-monorepo project boundaries,
affected builds, caching, and dependency-tag enforcement.

**Alternatives**: Separate repositories; pnpm-only workspaces; Turborepo.

**Consequences**: Shared governance and faster affected CI; Nx/pnpm expertise and
version alignment are required.

**Security impact**: Central dependency, license, secret-scan, and policy enforcement.

**Tenant-isolation impact**: Canonical tenant types and test utilities cannot drift.

**Operational impact**: One release graph with independently deployable artifacts.

**Testing impact**: Affected tests plus full scheduled regression.

**Migration/reversal**: Package boundaries allow later repository extraction.

**Related requirements**: FR-TEN, FR-CFG, FR-OPS; Constitution II and VII.
