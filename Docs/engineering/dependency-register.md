# Dependency Register

**Baseline date**: 2026-07-23

| Dependency | Pinned version | Purpose | Owner | License/security disposition | Update/removal strategy |
|---|---:|---|---|---|---|
| Node.js | 24.18.0 LTS | Runtime/build | Platform | Official LTS; vulnerability monitoring required | Patch monthly; major through ADR |
| pnpm | 11.16.0 | Deterministic workspace install | Platform | MIT; Corepack managed | Patch with lockfile review |
| Nx packages | 23.1.0 | Project graph, targets, boundaries, affected CI | Architecture | MIT; no cloud dependency required | Lockstep patches; removable via project targets |
| TypeScript | 5.9.3 | Strict static typing; compatible with OpenAPI/Nx toolchain | Architecture | Apache-2.0 | Patch after compiler regression suite |
| NestJS/Fastify | 11.1.28 / 5.6.2 | API runtime | API | MIT; exposed surface monitored | Adapter boundary supports replacement |
| React/React DOM | 19.2.8 | Web UI | Web | MIT | Patch after component/E2E review |
| Vite/plugin-react | 8.1.5 / 6.0.4 | Web build/dev server | Web | MIT | Build-target replacement possible |
| Expo SDK / React Native | 55 / 0.83.x | Unified Android/iPhone PassOS Mobile development and production builds | Mobile | MIT | Expo development builds/CNG/EAS; physical-device qualification remains mandatory |
| Vitest/Jest/RNTL/RN preset | 4.1.10 / 30.4.x / 14.0.1 / 0.86.0 | Unit/component/native test | QA | MIT | Test APIs isolated in projects |
| Playwright/Detox | 1.61.1 / 20.51.4 | Web/native E2E | QA | Apache-2.0 / MIT | Device/browser matrix reviewed quarterly |
| Testcontainers | 12.0.4 | Real dependency integration tests | QA/Data | MIT | Docker-based; replaceable test adapter |
| Redocly/openapi-typescript | 2.40.0 / 7.13.0 | Contract lint/type generation | API | MIT | Contract source remains OpenAPI 3.1 |
| pg / @types/pg | 8.22.0 / 8.20.0 | Parameterized PostgreSQL transactions and migrations | Data | MIT; authoritative-data access reviewed | Remains behind transaction/repository ports |
| BullMQ / ioredis | 5.81.0 / 5.11.1 | At-least-once background jobs and Redis transport/cache | Workers | MIT; Redis is non-authoritative | Broker/cache adapters support replacement |
| jose | 6.2.4 | Standards-based OIDC JWT/JWKS validation | Security | MIT; issuer/audience/expiry validation required | Provider-neutral identity adapter |
| AWS S3 client/presigner | 3.1093.0 | S3-compatible object adapter and authorized downloads | Files | Apache-2.0; tenant keys and bounded links required | Object-storage port supports replacement |
| OpenTelemetry API | 1.9.1 | Vendor-neutral traces and metrics | Observability | Apache-2.0; privacy-minimized attributes | Exporter selected through infrastructure ADR |
| Ajv | 8.20.0 | JSON Schema 2020-12 validation foundation | Configuration | MIT; schema inputs remain bounded | Replaceable behind configuration validation API |
| qrcode / @types/qrcode | 1.5.4 / 1.5.6 | Deterministic high-contrast QR rendering in the visitor web surface | Web/Security | MIT; receives only the opaque credential in-browser and performs no network access | Patch after scan/print/device regression; replaceable behind the public-pass renderer |

## React Native Nx compatibility

`@nx/react-native` 23.1.0 declares React Native support `>=0.83 <0.85`, while the
approved scanner baseline is React Native 0.86.0. The plugin is therefore not
installed. `apps/scanner-app/project.json` defines explicit Nx targets, preserving
the workspace graph without an unsupported peer combination. Reconsider the plugin
when it declares 0.86 support; do not downgrade the scanner silently.

## Governance

Every new runtime dependency requires purpose, owner, license, vulnerability/data
review, maintained release history, update policy, and removal strategy. Production
major upgrades are never automatic. Container images and packages are pinned here
at scaffold level and must move to immutable digests during release hardening.
