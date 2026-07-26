# Client Control Center Convergence Evidence

**Scope**: T299–T305; FR-TEN, FR-ID, FR-AUTHZ, FR-INV, FR-MOB, FR-REP,
FR-AUD, FR-PRIV, FR-I18N, FR-ACC, FR-OPS.

The implementation establishes separate Platform Owner and client boundaries.
Owner onboarding atomically creates the tenant, initial compound, site/building,
gate, and client administrator. The client portal exposes that property inventory
read-only and provides guided resident/user, staff, approved-device, activity,
subscription, and support workflows. Residents create visitor invitations from
the unified Android/iPhone application using server-derived host destinations;
client administrators receive an organization-scoped approval queue that invokes
governed Pass issuance without granting general manual issuance.

Automated qualification commands:

- `pnpm verify:migrations`
- `pnpm verify:client-portal`
- `pnpm nx test admin-web`
- `pnpm nx test mobile-app`
- `pnpm lint`
- `pnpm typecheck`
- `pnpm build`
- `pnpm openapi:lint && pnpm openapi:generate && pnpm openapi:check`

The PostgreSQL runtime qualification proves wildcard removal, property and custom
role mutation denial, resident/staff account and identity linkage, host
relationship creation, resident mobile destination scoping, privacy-safe aggregate
analytics, and audit evidence.
