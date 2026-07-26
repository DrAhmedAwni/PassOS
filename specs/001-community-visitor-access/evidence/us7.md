# US7 Evidence — Safe Offline Scanner

**Story**: US7  
**Phase**: 9  
**Recorded**: 2026-07-24  
**Status**: Expo and server automated acceptance passed; production enablement remains
blocked pending Android/iPhone physical-device qualification in T232/T277.

## Delivered controls

Offline is disabled by default and restricted to an approved low-risk tenant,
organization, site, access point, device, direction, operator, policy, and
configuration scope. Bundles are deterministic-JSON Ed25519 signed, SHA-256 hashed,
device scoped, versioned, revocable, and valid for no more than 15 minutes. The
projection contains only one-way credential lookup digests and minimum policy facts.
It is encrypted to the enrolled device's X25519 public key with ephemeral
X25519/HKDF-SHA-256/AES-256-GCM before delivery. Android and iPhone store the
decrypted working projection and append-only queue in SQLCipher, whose key is held
in the platform secure store.

Queued events are append ordered and preserve device wall/monotonic time. Sync batches
contain 1–100 contiguous events, are idempotent, preserve server receipt time, advance
only a contiguous acknowledgement watermark, and quarantine conflicts without
overwriting server facts. Decisions, confirmations, movements, usage, occupancy, and
incidents are materialized transactionally only after authoritative replay
validation. The application refuses safe reset while unsynchronized records exist.

## Automated evidence

- Contract: `tests/contract/us7-offline.contract.spec.ts`
- Bundle/signature/sync: `tests/integration/us7-offline-bundle.integration.spec.ts`
- Tamper, scope, expiry, revocation, high-risk, disabled, and clock controls:
  `tests/security/us7-offline-bundle.spec.ts`
- Expo cross-platform policy and signing:
  `apps/mobile-app/src/features/staff/__tests__/offline-policy.test.ts` and
  `apps/mobile-app/src/features/staff/__tests__/signed-bundle.test.ts`
- Encrypted bundle installation, fail-closed local evaluation, durable decision /
  confirmation / incident queuing, acknowledgement, conflict quarantine, and safe
  reset:
  `apps/mobile-app/src/features/staff/offline/`
- Clean-database runtime qualification:
  `corepack pnpm verify:pass-persistence` passed with encrypted projection,
  accepted offline decision, persisted offline movement, persisted incident,
  lifecycle, audit, and outbox evidence.
- Field protocol: `tests/field/us7-offline-field.md`
- Native crypto boundary: Expo SecureStore, Expo Crypto AES-GCM, device-bound X25519,
  Ed25519 signatures, and Expo SQLite SQLCipher are shared by Android and iPhone.
- Security decision: `specs/001-community-visitor-access/adrs/009-offline-scanner.md`
- Database: migration journal accepted through
  `021-device-bound-offline-projections`; schema includes immutable scoped bundles,
  encrypted projections, sync sessions, event payload evidence, receipts,
  conflicts, and offline operational records.
- Operations: `packages/observability/src/us7-offline.ts` and
  `Docs/runbooks/offline-scanning.md`
- Focused gate: API and mobile formatting, lint, typechecking, API tests (10),
  mobile tests (59), API build, OpenAPI validation/generation/drift, the 21-migration
  clean-database qualification, platform persistence qualification, and Pass/offline
  persistence qualification passed on 2026-07-24.

## Outstanding qualification

No claim is made that the written physical-device protocol has been executed. T232
must run it on representative low-end Android and iPhone devices under weak network,
prolonged disconnect, crash/restart, battery pressure, storage pressure, clock
variance, shift expiry, operator change, and handoff. Native AES/SQLCipher execution
has not yet been observed on a physical device. Offline production enablement stays
disabled until that evidence and the release security approval exist.
