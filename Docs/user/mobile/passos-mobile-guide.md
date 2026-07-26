# PassOS Mobile guide

Install PassOS Mobile from the approved Android or Apple distribution link.
Invitation links open the app and continue after install or sign-in. Never share
an invitation link, pass link, QR code, or screenshot.

## Pass holders and hosts

- **Pass wallet:** shows active, pending, not-yet-valid, expired, used, revoked,
  and unavailable states. A QR is visible only while the pass is active and all
  required instructions are acknowledged.
- **Invitations:** an authorized host can enter the visitor, visit time, access
  point, and purpose, review them, and submit. Some invitations wait for approval.
- **Pass changes:** preview consequences before revoke, reschedule, reissue, or
  replacement-device activation. If notification delivery fails, the access
  change may still be complete; retry only the notification.
- Use fullscreen QR at the gate. PassOS raises brightness temporarily and
  restores it when the view closes. Screen capture is blocked where supported.

## Staff mode

Staff mode is visible only to assigned, authorized staff on an approved phone
during an authenticated active shift. Camera permission is requested only when
Staff mode needs to scan. Follow the written ALLOW, DENY, REVIEW, WARNING, or
ERROR action; color is never the only signal. Confirm Entry or Exit only after
reviewing its consequence.

Offline scanning works only with a current signed bundle for low-risk configured
flows. If PassOS reports an expired bundle, unauthorized device/operator, clock
rollback, or high-risk online-only rule, reconnect and escalate—do not bypass it.

## Recovery and support

For expired/revoked links, contact the host. For an already activated invitation,
open the existing Pass wallet. If a phone is replaced or lost, use the governed
replacement flow so the old device is revoked first. Give support only the safe
reason code, time, platform/app version, and correlation ID; never send the QR,
link token, password, or session token.
