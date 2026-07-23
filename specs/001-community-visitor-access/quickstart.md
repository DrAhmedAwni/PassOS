# PassOS Release 1 Developer Quickstart

This is the executable developer workflow for the R1 implementation repository.

## Prerequisites

- Node.js 24 LTS and Corepack-enabled pnpm.
- Docker Desktop or another Docker-compatible runtime.
- Android Studio, Android SDK/emulator, and Java toolchain supported by the selected React Native 0.86 patch.
- Optional local Kubernetes only for deployment rehearsal; normal development uses Docker Compose dependencies.

Do not install globally pinned build tools when the repository provides them. Use package scripts so CI and local execution share versions.

## Repository Bootstrap

```powershell
corepack enable
pnpm install --frozen-lockfile
Copy-Item .env.example .env.local
docker compose up -d postgres redis object-storage mail-catcher
pnpm db:migrate
pnpm db:seed:dev
pnpm dev
```

Expected local applications:

- User Web: host, approver, and authenticated visitor-management workflows.
- Admin Web: tenant/organization configuration, operations, reporting, and audit.
- Platform Console: subscription and explicitly authorized support workflows.
- API and workers.
- Scanner Android app launched separately through the repository scanner script.

The actual ports remain repository configuration, not a security boundary.

## Scanner Development

```powershell
pnpm scanner:android
```

Use the development enrollment flow to bind an emulator or test device to the seeded tenant/site/access point. Test accounts, enrollment secrets, and credential presentations are synthetic and local-only. Offline scenarios use the scanner debug panel or integration harness to disconnect network, advance the controlled clock, restart the app, and replay synchronization.

## Common Checks

```powershell
pnpm format:check
pnpm lint
pnpm typecheck
pnpm test
pnpm test:component
pnpm test:contract
pnpm test:e2e:web
pnpm test:e2e:scanner
pnpm openapi:lint
pnpm verify:quickstart
```

Before opening a change, run the affected Nx targets. Changes to tenancy, authorization, credential/scan, confirmation/Movement, offline, audit, configuration, migrations, or shared contracts require their full critical suites even if affected-project analysis is narrower.

## Local Identity and Authorization

Development uses the OIDC adapter with a local test issuer or approved development realm. Seeded personas include platform operator, tenant administrator, organization administrator, host/resident, approver, auditor, guard/operator, and accountless visitor. Scanner device identity and operator identity are always separate.

Never bypass the authorization service in development fixtures. Tests must construct explicit tenant, authority, relationship, purpose, scope, and step-up context.

## API Contract

The baseline contract is `contracts/openapi.yaml`. Generated clients/types are build products, not handwritten sources. All external routes are versioned under `/v1`, return the approved envelope, propagate correlation IDs, and use stable governed error/reason codes.

```powershell
pnpm openapi:lint
pnpm openapi:generate
pnpm test:contract
```

## Database and Events

PostgreSQL is authoritative. Redis may be flushed at any time without changing business truth. Domain mutations, audit evidence, and outbox records that must agree are committed transactionally.

```powershell
pnpm db:migrate
pnpm workers:dev
```

New migrations are added as the next ordered file under
`apps/api/src/migrations/` and registered in `run-migrations.ts`. Production
changes follow expand/migrate/contract and the deployment plan; destructive
rollback migrations are not provided.

## Seeded Acceptance Path

Run the deterministic database seed and automated acceptance chain:

```powershell
pnpm verify:quickstart
```

This migrates the database, idempotently provisions two isolated synthetic
tenants with organizations, sites, gates, eight personas, relationships and host
allowances, verifies exact rows and no identity collision, then executes the
critical integration/security/resilience path.

1. Open Admin Web and publish the seeded site/access-point policy.
2. Open User Web as a host and create an accountless visitor invitation.
3. Approve it with the seeded approver and open the visitor pass link.
4. Enroll a scanner and start an operator shift.
5. Scan the opaque QR, inspect ALLOW/DENY/REVIEW/WARNING presentation, and explicitly confirm Entry or Exit.
6. Inspect Movement, reconciliation, notification, report, and audit evidence.
7. Re-run with two tenants and intentionally mismatched context to confirm denial.
8. If offline mode is enabled in the seed, download a bundle, disconnect, scan/confirm, restart, reconnect, and verify deduplicated synchronization.

## Safety Rules

- Do not log QR presentations, link tokens, secrets, raw provider payloads, or unrestricted personal data.
- Do not use production data, credentials, signing keys, provider accounts, or tenant exports locally.
- Do not add a direct cross-module database dependency; use the owning module's public contract.
- Do not implement entitlement checks as permission grants or support roles as tenant authority.
- Do not invent numeric SLA, RPO/RTO, retention, or privacy commitments; update the relevant approved decision and all downstream evidence.

## Troubleshooting

- If Redis is unavailable, authoritative reads and writes must remain correct; queue-dependent work may pause visibly.
- If OIDC is unavailable, authenticated sessions fail safely; scanner device proof remains a distinct path.
- If notification delivery fails, the pass and access truth remain available through authorized product views.
- If the scan API is unavailable, the scanner may validate only when a current, valid, approved offline bundle exists; otherwise it must fail closed with a governed reason.
