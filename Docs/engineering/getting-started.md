# Engineering Foundation

## Prerequisites

Use Node.js 24.18.0 and Corepack-managed pnpm 11.16.0. Docker is required for local
dependencies. Java 17, Android Studio, SDK/API 35, an emulator, and `adb` are required
before native scanner generation and device testing.

```powershell
pwsh tools/dev/doctor.ps1
pwsh tools/dev/bootstrap.ps1 -StartDependencies
```

The bootstrap installs the frozen lockfile, creates `.env.local` when absent,
optionally starts local dependencies, generates OpenAPI types, and runs Phase 1
validation.

## Structure and boundaries

- `apps/`: API, workers, three React web apps, and Android-first scanner.
- `packages/domain`: dependency-free canonical domain code.
- `packages/application`: use cases and ports.
- `packages/*`: contracts, clients, authorization, configuration, UI, localization,
  analytics, observability, and testing.
- `infra/`: local dependencies, containers, Helm, environments, and supply-chain
  controls.

Nx tags plus `tests/architecture/module-boundaries.spec.ts` enforce direction.
Deep imports are prohibited; use each package public `src/index.ts`.

## Validation

```powershell
pnpm validate:phase1
docker compose --env-file .env.example config --quiet
```

Phase 1 validates scaffold/build boundaries only. Database migrations, seeds, domain
behavior, authentication, and production providers intentionally begin in later
tasks. Never replace a missing later-phase control with an insecure placeholder.

## Scaffold validation record

The Phase 1 checkpoint was executed on 2026-07-23:

- deterministic pnpm install and peer-dependency validation passed;
- format, lint, strict typecheck, and all 18 Nx project builds passed;
- architecture-boundary tests passed (3 tests);
- contract, component, integration, web/scanner E2E, and security entry points
  accept the intentionally empty Phase 1 suites;
- OpenAPI lint and generated-client drift checks passed with advisory warnings
  retained for later contract hardening;
- all six container definitions built successfully;
- the Helm skeleton linted with zero failures; and
- PostgreSQL, Redis, object storage, mail catcher, and OIDC discovery were healthy
  and reachable through the local Compose stack.

## Current local limitation

The workstation used for initial scaffold validation has Node 22 and no Java/Android
SDK. Node 22 satisfies the installed toolchains for validation, but the approved
runtime remains Node 24.18.0. Native scanner build validation must run on the
documented Node 24/Java 17/Android toolchain before its implementation phase.
