# US11 physical-device shift protocol

Run on every qualified Android model with a real enrolled device and two independently authenticated
operators. Record device/app/OS versions and correlation IDs.

1. Start online and offline shifts only after readiness checks; verify wrong device, access point,
   direction, missing bundle, unsupported update, and expired assignment each block with one safe
   recovery action.
2. Expire the operator session during QR capture and confirmation; verify privileged action stops,
   captured evidence remains, and reauthentication resumes safely.
3. Handoff with the same operator (deny), then a separately authenticated receiving operator
   (accept); verify a new Shift ID and unchanged queue/incident references.
4. Attempt normal end with unresolved queue/incident evidence (deny), then perform an authorized
   supervised force-close and verify the summary retains every reference.
5. Repeat in Arabic RTL, with screen reader, gloves, sunlight, weak connectivity, restart, and
   battery pressure; verify 48px targets and no silent evidence loss.

Execution evidence is collected during the Phase 17 physical-device qualification matrix; this file
defines the reproducible acceptance protocol and does not claim it has already run.
