# Scanner operations

## Before opening an access point

1. Confirm the device shows the expected site, access point, and entry/exit direction.
2. Sign in as yourself and start the assigned shift. Never share operator credentials.
3. Check camera focus, sound, haptics, network status, battery, and device time.
4. Perform one test scan using an approved test credential. Do not use visitor credentials for tests.

## Reading decisions

Every result uses color plus a distinct icon, shape, sound, and haptic pattern.

| Result | Operator action |
| --- | --- |
| ALLOW | Verify the displayed access point, then use **Confirm access** only after access occurs. |
| DENY | Do not grant access. Give only the safe on-screen explanation; scan the next pass. |
| REVIEW | Keep access closed and request the designated supervisor review. |
| WARNING | Read the warning, follow the configured instruction, and acknowledge it explicitly. |
| ERROR | Keep access closed. Retry at most twice, then use the approved manual escalation path. |

A scan decision never records a Movement. Entry or exit is recorded only by the separate
confirmation workflow after the physical event.

## Slow, unreadable, and offline conditions

- The app labels a request **slow** after about two seconds. Do not rescan while it is evaluating.
- A decision request times out at five seconds and fails securely.
- For glare, tilt the device or QR; do not photograph, copy, or transcribe the presentation.
- For low light, use approved lighting and avoid increasing screen exposure to bystanders.
- After two network retries, stop retrying and contact the supervisor or service desk.
- Never bypass an ERROR, reuse another operator's device, or interpret a stale screen as permission.

## Privacy and incident handling

The QR presentation is an opaque secret. It must not appear in notes, screenshots, chat, tickets,
logs, or telemetry. If a presentation may have been exposed, follow the credential-compromise
runbook immediately and retain only decision IDs, correlation IDs, and safe reason codes.

At shift close, end the shift, return the device to its controlled storage location, and report
unexplained ERROR spikes, duplicate-presentation warnings, device damage, or location mismatch.

