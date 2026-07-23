# R1 governance register

## Version history and change log

| Version | Date | Change |
|---|---|---|
| 0.1 | 2026-07-19 | Specification, plan, ADR and task baseline |
| 0.2 | 2026-07-23 | Implementation phases 1–16 completed through US14 |
| 0.3 | 2026-07-23 | Phase 17 automated privacy/security/i18n/accessibility/deployment qualification added |

## Decision register

- ADR-001–003, 006–007, 010, 012 and 014 are implemented architecture decisions.
- ADR-004 remains accepted with a physical-device field gate.
- ADR-005, 011 and 013 remain provider/target approval gates.
- ADR-008 requires the production cryptographic/security profile approval.
- ADR-009 is implemented disabled-by-default and requires Security plus physical
  field approval before tenant enablement.
- OD-001–003 remain accepted planning baselines with production revalidation
  explicitly pending their named owners.

## Open release dependencies

Qualified OIDC, storage, notification, cloud/region, observability, and malware
scanner; production secrets/key recovery; performance/recovery environment;
physical scanners; representative UAT participants; pilot organization/network/
training; named release approvers; registry/signing identity; staging/production
clusters and change record.

No open dependency is silently replaced by a local stub or an assistant approval.
