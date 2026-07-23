# US7 Evidence — Safe Offline Scanner

**Story**: US7  
**Phase**: 9  
**Recorded**: 2026-07-23  
**Status**: Automated acceptance passed; production enablement remains blocked pending
physical-device qualification in T232.

## Delivered controls

Offline is disabled by default and restricted to an approved low-risk tenant,
organization, site, access point, device, direction, operator, policy, and
configuration scope. Bundles are deterministic-JSON Ed25519 signed, SHA-256 hashed,
device scoped, versioned, revocable, and valid for no more than eight hours. Android
persists only AES-256-GCM ciphertext in SQLite with a non-exportable per-device
Keystore key and authenticated scope.

Queued events are append ordered and preserve device wall/monotonic time. Sync batches
contain 1–100 contiguous events, are idempotent, preserve server receipt time, advance
only a contiguous acknowledgement watermark, and quarantine conflicts without
overwriting server facts.

## Automated evidence

- Contract: `tests/contract/us7-offline.contract.spec.ts`
- Bundle/signature/sync: `tests/integration/us7-offline-bundle.integration.spec.ts`
- Tamper, scope, expiry, revocation, high-risk, disabled, and clock controls:
  `tests/security/us7-offline-bundle.spec.ts`
- Encrypted restart, visible OFFLINE state, queue, acknowledgement, and quarantine:
  `tests/e2e-scanner/us7-offline.spec.ts`
- Field protocol: `tests/field/us7-offline-field.md`
- Native crypto boundary:
  `apps/scanner-app/android/app/src/main/java/com/passos/offline/PassOSSecureOfflineStore.kt`
- Security decision: `specs/001-community-visitor-access/adrs/009-offline-scanner.md`
- Database: migration journal accepted `008-offline-scanner`; schema adds immutable,
  scoped offline bundle, sync session, receipt, and conflict records.
- Operations: `packages/observability/src/us7-offline.ts` and
  `Docs/runbooks/offline-scanning.md`
- Repository gate: `corepack pnpm validate:phase9` passed formatting, lint,
  typechecking, all unit/contract/integration/security/architecture tests, scanner and
  web E2E, accessibility, all builds, and generated OpenAPI consistency.

## Outstanding qualification

No claim is made that the written physical-device protocol has been executed. T232
must run it on the approved old/low-end Android matrix under weak network, prolonged
disconnect, crash/restart, battery pressure, storage pressure, clock variance, shift
expiry, and operator change. Offline production enablement stays disabled until that
evidence and the release security approval exist.
