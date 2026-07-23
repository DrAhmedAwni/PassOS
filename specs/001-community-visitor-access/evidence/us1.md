# US1 Evidence — Configure a Pilot Organization

**Story**: US1  
**Phase**: 3  
**Recorded**: 2026-07-23  
**Status**: Passed

## Delivered controls

| Requirement | Evidence |
|---|---|
| Tenant and location model | Tenant, Organization, Site, Zone, AccessPoint, Unit, Household models with lifecycle, version, Tenant ownership, and validated factories |
| Configuration and policy model | Versioned schemas, configuration scopes/versions, immutable published payloads, policies, policy versions, localized reason codes |
| Tenant isolation | Tenant-filtered catalogs/repositories, composite database foreign keys and unique constraints, negative tenant-switch tests |
| Configuration inheritance | Deterministic platform → Tenant → Organization → Site → Access Point resolution with source attribution |
| Security floors | MFA and audit floors cannot be weakened by a narrower scope; violations produce stable blockers |
| Governed publication | Draft → validated → review → approved → published lifecycle with actor/authority/correlation evidence |
| Safe recovery | Published versions reject mutation; rollback creates a separately identified published version |
| Concurrency | Draft update requires an exact expected version and rejects stale writes |
| Readiness | Explicit organization checklist produces stable, actionable blockers and blocks incomplete go-live |
| API boundary | `/v1` Tenant, Organization, Site, Access Point, readiness, configuration, simulation, and publication routes |
| Admin experience | Guided context banner, setup progress, diff/simulation, publication and blocker states in English and Arabic with structural RTL |
| Accessibility | Keyboard focus, semantic regions/status, 44px controls, and automated WCAG A/AA checks |
| Observability | Safe analytics events, audit evidence, traces, counters, histograms, and alert definitions for publication/readiness |

## Automated evidence

- Contract: `tests/contract/us1-configuration.contract.spec.ts`
- Integration: `tests/integration/us1-configuration.integration.spec.ts`
- Security: `tests/security/us1-configuration-isolation.spec.ts`
- Web E2E: `tests/e2e-web/us1-organization-setup.spec.ts`
- Accessibility: `tests/accessibility/us1-organization-setup.spec.ts`
- Database: migration journal contains `002-tenancy-locations-configuration:succeeded`
- Runtime smoke: a Node 24 container provisioned a synthetic Tenant and Organization,
  created configuration, and published it as version 5 through the public `/v1` routes

## Acceptance result

The synthetic Cedar pilot path can be configured and published without crossing
Tenant boundaries. Missing readiness requirements remain visible blockers.
Configuration cannot lower constitutional security floors, published state is
immutable, and rollback preserves history by creating a new version.

The repository Phase 3 validation command is `corepack pnpm validate:phase3`.
