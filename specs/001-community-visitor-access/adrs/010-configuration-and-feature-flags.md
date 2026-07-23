# ADR-010: Configuration Schemas and Feature Flags

**Status**: Accepted

**Context**: One shared core must support Tenant variation without weakening platform floors.

**Decision**: Use JSON Schema 2020-12 plus versioned metadata and typed accessors;
store validated JSONB payloads. Resolve platform → Tenant → Organization → Site →
Access Point, with source visibility. Use this engine for features and entitlements.
Published versions are immutable; rollback publishes a new version.

**Alternatives**: Unvalidated JSON; relational property tables; third-party feature
flag SaaS; customer code forks.

**Consequences**: Flexible governed configuration; schema registry and migrations required.

**Security impact**: Minimum floors, approval, simulation, validation, fail-secure fallback.

**Tenant-isolation impact**: Each version and cache key has explicit scope.

**Operational impact**: Publication, invalidation, scheduled activation, rollback evidence.

**Testing impact**: Inheritance, schema migration, invalid config, branding/a11y floors.

**Migration/reversal**: Version converters and immutable prior versions.

**Related requirements**: FR-CFG, FR-SUB, FR-I18N, FR-ACC.
