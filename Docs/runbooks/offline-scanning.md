# Offline scanner operations

Offline scanning is disabled by default and is permitted only for an approved low-risk
tenant, organization, site, access point, device, direction, operator shift, policy,
and configuration scope. The R1 runtime issues a bundle for no more than 15 minutes;
the database's historical eight-hour ceiling is only a hard upper safety bound.

## Alert response

- `OFFLINE_BUNDLE_EXPIRY_NEAR`: restore connectivity and download the current bundle.
  The scanner must stop offline evaluation at expiry.
- `OFFLINE_QUEUE_CAPACITY_HIGH` or `OFFLINE_SYNC_BACKLOG`: keep the device powered,
  restore a trusted network, and run ordered synchronization. Do not clear local data.
- `OFFLINE_RECONCILIATION_REQUIRED`: preserve the receipt and conflict reference and
  route the case to the reconciliation queue. Never overwrite the online record.
- `OFFLINE_CLOCK_INTEGRITY_FAILURE`: stop offline use, quarantine queued events, record
  the wall and monotonic clocks, and require an administrator check.
- `OFFLINE_REVOKED_BUNDLE_CONTACT`: disable the device, revoke its enrollment and
  bundles, preserve evidence, rotate the device key, and open a security incident.

## Recovery and evidence

Synchronization sends at most 100 contiguous events and retains both device occurrence
time and server receipt time. Acknowledgements advance only a contiguous watermark;
conflicts remain quarantined until a reconciliation case is resolved. Never copy the
SQLite database or Keystore material to another device. Capture bundle ID/version,
device ID, shift, queue health, correlation IDs, receipts, conflicts, and operator
actions without credential presentations or visitor personal data.
