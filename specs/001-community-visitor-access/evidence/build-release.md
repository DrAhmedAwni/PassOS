# Build and release evidence

**Status:** Pending immutable Git commit, protected CI run, registry images,
digests, signatures, scans, SBOM, and provenance.

The current source passed the following local gate on 2026-07-24 under Node
22.23.1, with a warning against the required Node 24.18.0:

- Prettier check and all-project lint/typecheck
- all 17 Nx project test targets, 38 contract, 45 integration, 63 security, and
  11 architecture tests
- all 17 builds, including Android and iOS Expo Hermes exports
- OpenAPI validation, generation, and zero-drift check with no warning
- clean 21-migration qualification and PostgreSQL Pass/offline/platform runtime
  persistence qualifications

This is useful development evidence but is not the T245 immutable release record.
The protected Node 24 CI run, release commit, SBOM, container digests, signatures,
scans, and provenance remain required.
