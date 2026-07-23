# Credential compromise response

## Trigger

Use this runbook for a photographed or forwarded QR, a lost device displaying a pass, repeated
duplicate presentations, impossible-location alerts, or any suspected disclosure of a credential
presentation.

## Immediate containment

1. Keep access closed unless a separate, approved identity-verification process authorizes it.
2. Record the tenant, site, decision ID, correlation ID, time, and safe reason code. Never record
   the raw QR presentation.
3. Notify the on-duty security supervisor and privacy/security incident channel.
4. Revoke the affected credential using the governed pass-management action. Preserve the pass
   unless policy requires pass revocation.
5. Issue a replacement credential only after identity and authority checks. Replacement must revoke
   the previous credential atomically.

## Investigation

- Query immutable Scan Attempts, Access Decisions, audit evidence, and outbox delivery status by
  credential ID, decision ID, or correlation ID.
- Compare sites, access points, device IDs, operators, directions, timestamps, reason codes, and
  policy/configuration versions.
- Confirm whether any later access confirmation produced a Movement; a scan alone is not proof of
  entry or exit.
- Preserve relevant audit evidence under the incident retention policy. Do not export QR payloads,
  lookup keys, or device proofs.

## Recovery and closure

1. Confirm the old credential returns DENY and the replacement works only within its governed scope.
2. Review device approval and operator shifts; revoke either if compromise extends beyond one
   credential.
3. Monitor duplicate-presentation, DENY, and ERROR telemetry until the incident owner declares the
   risk contained.
4. Record who approved containment, the affected resources, evidence references, outcome, and any
   policy improvement. Link the incident without adding visitor secrets.

Escalate immediately if revocation fails, audit evidence is missing, multiple tenants appear
affected, or access may have been granted after known compromise.
