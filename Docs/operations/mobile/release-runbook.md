# PassOS Mobile release and operations runbook

PassOS Mobile is one Expo development-build application for Android and iPhone.
Pass Wallet and Invitations are available to eligible mobile users; Staff mode
appears only after the server revalidates account, permission, authority,
entitlement, device, operator, assignment, and shift.

## Distribution and signing custody

- Build only through the protected `mobile-build` environment and the pinned EAS
  CLI. Production profiles use store distribution and auto-incremented versions.
- Keep the Expo token, Android upload/app-signing credentials, Apple distribution
  certificate, provisioning profiles, and App Store Connect credentials in the
  approved secret/signing service. They must not enter the repository, logs, or
  support tickets.
- Record the EAS build ID, source commit, runtime/app version, artifact digest,
  signing identity, store track, approver, and rollout percentage.
- Separate build authority from store-release approval. Rotate credentials after
  suspected exposure, custodian departure, or the approved rotation interval.

## Runtime and identity configuration

Every EAS profile is bound to its matching EAS environment (`development`,
`preview`, or `production`). Define these non-secret variables before building:

- `EXPO_PUBLIC_PASSOS_API_URL`: the HTTPS public API origin.
- `EXPO_PUBLIC_PASSOS_APP_HOST`: the verified HTTPS app-link domain. Its
  `apple-app-site-association` and `assetlinks.json` records must authorize the
  PassOS bundle and package identifiers.
- `EXPO_PUBLIC_PASSOS_OIDC_ISSUER` and
  `EXPO_PUBLIC_PASSOS_OIDC_CLIENT_ID`: the workforce OIDC native client. Register
  `passos://auth/callback`, require authorization code with PKCE, and do not issue
  a client secret to the mobile app.

For local development, place the same values in an ignored `.env.local`. HTTPS is
required except for explicitly allowed emulator/localhost API origins in a
development build. Missing or malformed API/link values stop startup with an
Arabic/English configuration message. Missing workforce OIDC values leave guest
Pass access available but disable work-account sign-in.

## Privacy and store declarations

Declare camera use for staff QR scanning, notifications for pass/status changes,
and protected local storage for sessions, passes, encrypted offline bundles, and
queued operational evidence. Do not declare microphone, contacts, advertising
tracking, or location access unless an approved feature and privacy review adds
them. Reconcile Google Play Data safety and Apple privacy manifests against the
data inventory before every production submission.

## Rollout, minimum version, and rollback

1. Qualify both platforms with Doctor, export, unit/contract tests, EAS builds,
   simulator/device installs, and the physical-device matrix.
2. Release to internal testers, then a bounded pilot, then progressive store
   rollout. Monitor activation, crash-free sessions, scan decisions, queue age,
   synchronization conflicts, and minimum-version blocks.
3. The API controls minimum supported app/runtime versions. Block only versions
   with an approved security or compatibility reason and provide a localized
   update action.
4. Stop rollout for a regression. Prefer a compatible Expo update only when the
   native runtime and rollback policy permit it; otherwise restore the previous
   store build. Never roll back database truth or replay access decisions.

## Incident and support

- Lost/stolen staff phone: suspend/revoke the device, end operator shifts,
  preserve server evidence, invalidate sessions, and inspect unsynchronized
  queue status. Do not remotely assert deletion without platform evidence.
- Suspected credential exposure: revoke/reissue the Pass and notify the host and
  visitor through approved channels. Do not request QR screenshots.
- Offline anomaly or clock rollback: fail closed, preserve the encrypted queue,
  reconnect, and escalate; do not bypass with local time changes.
- Notification failure does not reverse the access change. Show status and retry
  only delivery.
- Support may collect app/runtime version, platform version, safe reason code,
  correlation ID, and timestamps. It must not collect raw QR/link/session tokens.

## Upgrade rehearsal

For every Expo SDK, React Native, native module, Android SDK, Xcode, or SQLCipher
upgrade: update the dependency register, run clean prebuild for both platforms,
compare generated permissions/entitlements/privacy manifests, migrate a copy of
the encrypted offline database, test upgrade and rollback compatibility, execute
the full device matrix, and approve a new runtime/minimum-version plan.
