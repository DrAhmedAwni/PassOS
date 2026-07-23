# Configuration and Secrets

`packages/configuration/src/environment.schema.ts` is the typed Phase 1 boundary.
Applications must validate configuration before accepting traffic.

- Copy `.env.example` to ignored `.env.local` for local work.
- Values in `.env.example` are synthetic and local-only.
- Production secrets belong in the approved secrets manager and are injected at
  runtime; they are never committed or embedded in images.
- Each environment owns separate OIDC clients, keys, databases, Redis, storage, and
  notification routes.
- Tenant configuration is not represented by environment variables; it is governed,
  versioned product data implemented in later phases.
- A tenant header requests context but never grants authority.

The Phase 1 schema intentionally includes only connectivity/bootstrap variables.
New variables require schema, documentation, owner, classification, and safe-failure
behavior.
