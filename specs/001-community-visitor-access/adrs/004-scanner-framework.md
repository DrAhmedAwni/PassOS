# ADR-004: Scanner Framework

**Status**: Accepted with mandatory field-spike gate

**Context**: R1 is Android-first and needs reliable camera scanning, native device
identity, encrypted offline state, background sync, haptics, sound, Arabic, and RTL.

**Decision**: Use React Native 0.86 New Architecture with Hermes. Treat the Scanner
as a native operational state machine; share only safe TypeScript domain/contracts.

**Alternatives**: Flutter; responsive web/PWA.

**Consequences**: Shared TypeScript capability and native integration; critical
native dependencies require maintained-release and device validation.

**Security impact**: Native secure storage, app integrity, remote revocation, and
minimum local data are mandatory.

**Tenant-isolation impact**: Device assignment and bundle scope bind every local record.

**Operational impact**: Android build/signing/managed-device release pipeline required.

**Testing impact**: Detox, device lab, sunlight/low-light/network/battery/glove tests.

**Migration/reversal**: If the spike fails approved gates, Flutter is reconsidered
before Slice 6; API and offline contracts remain framework-neutral.

**Related requirements**: FR-SCAN, FR-OFF, FR-ACC, FR-I18N; US5–US7, US10–US12.
