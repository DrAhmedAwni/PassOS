# US4 Evidence — Issue, Deliver, and Present a Pass

**Story**: US4  
**Phase**: 6  
**Recorded**: 2026-07-23  
**Status**: Passed

## Delivered controls

| Requirement | Evidence |
|---|---|
| Pass/Credential separation | Pass and QrCredential have distinct IDs, state machines, repositories, tables, validity, usage, version, and audit lineage |
| Authorized issuance | Only an authorized, unexpired Invitation can issue one idempotent Pass with a separate Credential and public link |
| Opaque secrets | Credential and public-link tokens are independent 256-bit CSPRNG values encoded as 43-character unpadded base64url |
| Lookup protection | Only HMAC-SHA-256 lookup digests and key-profile IDs are retained; raw credential/link material is absent from domain records, database schemas, outbox payloads, logs, traces, and API management responses |
| Key rotation | Versioned active/verify-only/retired profiles support controlled key change; replacement revokes the old credential/link and preserves bidirectional credential lineage |
| Lifecycle safety | Not-yet-valid, active, expired, revoked, and fully-used Pass states are evaluated separately from Credential state; unusable states cannot expose a QR |
| Public-link safety | Canonical token validation, generic misses, bounded rate limiting, expiry, `no-store`, `no-cache`, `no-referrer`, and `nosniff` response controls |
| Minimum disclosure | Public projection contains only opaque Pass reference, safe lifecycle, validity, Site/Access Point, locale, and QR usability; visitor Identity/contact and Invitation details are excluded |
| Acknowledgment | Versioned, locale-specific acknowledgment evidence is duplicate-safe and linked to the Pass |
| Delivery reliability | Bilingual versioned templates, secret-vault reference, minimum-data outbox event, duplicate-safe intent, provider adapter, exponential backoff, three-attempt bound, and dead-letter state |
| QR rendering | Actual deterministic QR encoding uses black/white high contrast, four-module quiet zone, high error correction, responsive ≥240px small-device presentation, 45mm print profile, fullscreen, print, and save |
| Localization/accessibility | English/Arabic state parity, structural RTL/LTR, language switching without lifecycle loss, keyboard access, semantic live/error states, and automated WCAG A/AA scans |
| Telemetry | Privacy-safe issuance duration/outcomes, credential lifecycle, public-link abuse, delivery outcomes, traces, structured logs, redaction, and alert definitions |
| Security approval | ADR-008 records the approved entropy, encoding, digest, purpose separation, key custody/rotation, compromise response, caching/logging, and manual-code exclusion profile |

## Automated evidence

- Contract: `tests/contract/us4-pass-credential.contract.spec.ts`
- Integration: `tests/integration/us4-pass-credential.integration.spec.ts`
- Security: `tests/security/us4-public-pass.spec.ts`
- Web E2E: `tests/e2e-web/us4-public-pass.spec.ts`
- Accessibility: `tests/accessibility/us4-public-pass.spec.ts`
- Database: migration journal contains `005-passes-credentials:succeeded`
- Database schema: Pass, QrCredential, public-link, acknowledgment, NotificationIntent,
  and NotificationAttempt tables plus Tenant/scope/lifecycle/digest indexes and
  constraints
- Security decision: `specs/001-community-visitor-access/adrs/008-credential-and-scan.md`
- Dependency governance: `qrcode` 1.5.4 and its type package are pinned in the
  dependency register and lockfile
- Repository validation: `corepack pnpm validate:phase6` passed formatting, lint,
  typechecking, unit/contract/integration/security/architecture tests, desktop/mobile
  E2E, accessibility, all builds, and generated OpenAPI consistency

## Acceptance result

An authorized Invitation issues one Pass and one independent active QR Credential.
Accountless delivery uses an independent public-link secret and minimum-data,
duplicate-safe outbox intent. The visitor can retain lifecycle state while switching
between English and Arabic and can present, fullscreen, print, or save a genuine QR
on small devices. Expired, revoked, fully-used, invalid, unavailable, pending, and
not-yet-valid states render no usable QR and provide one controlled recovery action.

The repository Phase 6 validation command is `corepack pnpm validate:phase6`.
