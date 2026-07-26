# OD-003 — Privacy Classification and Lifecycle

**Status**: Recommended minimum-data planning baseline accepted by the requester  
**Accepted**: 2026-07-23  
**Decision class**: Conservative operational default; not a legal conclusion  
**Production revalidation**: Privacy Owner, Product, Security, and applicable regional/legal reviewer before processing production personal data  
**Review date**: Before production personal data, when the operating region or purpose changes, and no later than 2026-10-23

The requester authorized these recommended defaults so Phase 2 can close. They
remain subordinate to applicable law, contract, an approved legal hold, and a
qualified regional privacy review. If a required legal period differs, the Privacy
Owner must record the data class, jurisdiction, authority, new period, and effective
date before changing production configuration.

## Classification and minimization

| Required decision | Recommended R1 baseline | Evidence/owner |
|---|---|---|
| Purpose-specific data inventory/classification | Restricted: credentials, QR presentations/secrets, authentication factors, government identifiers, keys, security evidence. Confidential personal: name, contact details, invitation/pass, Movement, device/operator linkage. Internal: tenant configuration, capacity and operational metadata. Public: approved notices and public instructions | Privacy Owner |
| Collection and display minimization | Collect only configured invitation, identity-verification, access-decision, safety, audit, and support fields. QR contains an opaque random reference only. Scanner shows the minimum needed for the current decision; search, analytics, logs, telemetry, notifications, and exports exclude unnecessary personal fields | Product and Privacy |
| Masking and privileged reveal rules | Mask phone except last 4 digits; mask email local part; do not show government identifiers at the gate. Unmasked reveal requires explicit field permission, active relationship/scope, recorded purpose, step-up for restricted fields, short display duration, and immutable audit. Secrets and authentication factors are never revealable | Privacy and Security |

## Recommended lifecycle schedule

| Data class | Recommended retention and disposal |
|---|---|
| Abandoned invitation drafts | Delete after 30 days without activity |
| Rejected, cancelled, or expired invitations with no completed visit | Anonymize/delete direct visitor contact data after 90 days; retain a non-identifying operational outcome where needed |
| Completed invitation/pass and visitor contact/profile data | Retain 180 days after pass expiry or final visit, then anonymize/delete unless an approved incident, dispute, or legal hold applies |
| Access Decisions, confirmations, and Movement records | Retain 12 months, then anonymize personal references where operational aggregates remain useful |
| Security and immutable audit evidence | Retain 24 months; access is restricted and purpose-bound. Events under a hold remain until released |
| Support-session evidence | Retain 12 months after session closure; security-incident-linked evidence follows the incident schedule |
| Security/privacy incident case and evidence | Retain 24 months after closure, then review for deletion or an approved extension |
| Notification content and provider delivery metadata | Message body 30 days; delivery metadata 90 days; do not place QR secrets or unnecessary personal data in messages |
| Imports and quarantined uploads | Delete source/quarantine objects 7 days after terminal success/failure unless the user is actively correcting an import; absolute maximum 30 days |
| Generated exports | Download expires within 24 hours; object is deleted within 48 hours; export event and manifest without exported field values are retained in audit |
| Offline scanner bundle and local queue | The R1 runtime bundle expires after at most 15 minutes. Acknowledged local events are deleted within 24 hours; unacknowledged events remain encrypted for up to 7 days, then quarantine and block further offline use pending support |
| Cache, session, and idempotency data | Use the shortest functional TTL; authorization/cache entries ≤15 minutes, ordinary sessions ≤12 hours, privileged sessions ≤1 hour, and idempotency records ≤24 hours. Redis is non-authoritative |
| Application logs and traces | 30 days searchable plus 60 days restricted archive; redact tokens, QR data, contact details, identifiers, and payload bodies |
| Database backups and object versions | Follow OD-002, currently up to 35 days for ordinary recovery copies; expired data is not returned to active use and is re-deleted after restore |
| Tenant offboarding export and residual data | Provide an approved encrypted export window of 30 days; delete active tenant personal data within 30 days after that window, with backup expiry and holds reported separately |

## Workflows and overrides

| Required decision | Recommended R1 baseline | Evidence/owner |
|---|---|---|
| Correction, anonymization and deletion workflow | Verify requester authority; preview tenant/data scope; record purpose and affected classes; require step-up for bulk or restricted actions; execute idempotently; preserve non-personal proof of action; reapply deletion after restore | Privacy and Product |
| Legal-hold and investigation overrides | Only a named Privacy/Legal authority may create or release a purpose-bound, scoped hold with case reference and review date. A hold suspends disposal only for matching records, is invisible to unauthorized users, and is fully audited | Privacy Owner |
| Subject export/offboarding handling | Verify identity and authority, minimize fields, preview scope, require approval/step-up, generate encrypted short-lived output, audit access, and delete the export as scheduled. Response deadlines follow applicable law rather than an invented universal promise | Privacy and Product |
| Incident notification/escalation rules | Notify Security immediately and the Privacy Owner within 1 hour of suspected personal-data exposure; preserve scoped evidence; qualified Privacy/Legal owners determine affected people, regulators, customers, content, and statutory deadlines for each jurisdiction | Privacy and Security |

## Change control

- Production processing remains blocked until a named Privacy Owner and applicable
  regional/legal reviewer confirm or replace this baseline for the actual purpose
  and operating region.
- Retention is configured per purpose and data class. A single global retention
  period must not override a shorter approved schedule.
- Deletion is idempotent, observable, and auditable without retaining deleted field
  values. Failures retry safely and alert the Privacy Owner.
- Legal holds are narrow, time-reviewed, and never used as general indefinite
  retention.
- Any longer period or broader collection requires documented purpose, necessity,
  owner, authority, impact review, effective date, and expiry/review date.

## Implementation revalidation — 2026-07-23

The requester-approved minimum-data baseline was compared with the implemented R1
inventory and lifecycle controls:

- Tenant, identity/contact, relationship, invitation, approval, Pass/credential,
  scan/decision, confirmation/Movement, reconciliation, device/shift,
  restriction/review/incident, notification/file, report/export, commercial,
  support, configuration, audit/outbox, and offline records are represented in
  migrations 001–015.
- QR and public links store opaque keyed digests rather than raw presentation
  secrets. Automated evidence verifies raw credential/link material is absent
  from repositories and minimum public views.
- Privacy lifecycle code classifies records, rejects secret-like restricted
  fields, masks name/email/phone by default, enforces tenant-scoped
  step-up-protected export, supports correction, narrow reviewed legal holds, and
  idempotent deletion or anonymization with non-personal audit proof.
- Export expiry, support-session retention class, notification minimization,
  offline bundle/queue bounds, cache non-authority, log redaction, object
  quarantine, restore re-deletion, and tenant offboarding remain distinct
  schedules; no global period was introduced.
- The implemented synthetic seed contains no production data and uses
  `example.test` contacts. Automated cross-tenant privacy export and lifecycle
  tests pass.

No implemented field requires broader collection or longer retention than the
accepted baseline. Production personal-data processing remains blocked until the
named Privacy Owner and applicable regional/legal reviewer approve the actual
purpose, region, notices, subject workflow, provider contracts, and configured
schedule.
