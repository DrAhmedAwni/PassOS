# ADR-003: Web and Backend Runtime

**Status**: Accepted

**Context**: Approved direction requires React web applications and NestJS TypeScript
backend with current supported production versions.

**Decision**: Node.js 24 LTS; strict TypeScript; NestJS 11 with Fastify; React 19.2
SPAs built with Vite and routed client-side; OpenAPI-generated API clients.

**Alternatives**: Express; Next.js/server components; vanilla browser architecture.

**Consequences**: Current supported stack and low API overhead; Fastify-specific
plugin compatibility and SPA security controls must be tested.

**Security impact**: CSP, secure headers, CSRF/CORS/session review, dependency patching.

**Tenant-isolation impact**: Clients carry context but server remains authoritative.

**Operational impact**: Static web artifacts plus containerized API.

**Testing impact**: Browser, contract, adapter, accessibility, and compatibility tests.

**Migration/reversal**: Nest platform adapter and API contracts permit HTTP adapter
or rendering-strategy changes.

**Related requirements**: FR-AUTH, FR-TEN, FR-I18N, FR-ACC, FR-OPS.
