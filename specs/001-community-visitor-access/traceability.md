# PassOS Release 1 Implementation Traceability

This matrix connects the approved requirement groups to architecture, contract surface, implementation slices, verification, and release evidence. Individual requirements retain their authoritative text in `spec.md`; this document is the downstream implementation index.

## Requirement-to-Delivery Matrix

| Requirements | Owning modules/data | API/experience surface | Delivery slices | Required verification and evidence |
|---|---|---|---|---|
| FR-TEN-001–003 | Tenancy; tenant keys on all transactional modules | Tenant context on protected `/v1` routes; admin/platform tenant selection | 0, 1, 10, 11 | Cross-tenant negative suite across CRUD, jobs, cache, files, reports, exports, audit, support, offline sync; SC-006 |
| FR-AUTH-001–003 | IAM, Session, DeviceIdentity, OperatorShift | `/auth/*`, scanner enrollment/shifts | 1, 6, 10 | OIDC/MFA/step-up, expiry/revocation/logout, device/operator separation |
| FR-AUTHZ-001–003 | Authorization, AuthorityGrant, relationship/entitlement inputs | Every protected endpoint and privileged UI action | 1–11 | Decision-table and revoked/expired/out-of-scope authority tests; privilege-escalation suite |
| FR-ID-001–003 | Identity, Account, Relationship, Unit/Household | `/identities*`; invitation identity capture | 2, 3 | Accountless visitor, dedup/merge, relationship expiry/revocation/revalidation |
| FR-INV-001–003 | Invitation, Approval | `/invitations*`, `/approvals*`; host/approver web | 3 | Wizard, submit, approve/reject/request-change, expiry/unavailable approver E2E |
| FR-PASS-001–003 | Pass lifecycle | `/passes*`; visitor and host pass views | 4, 8 | State-machine, reschedule/extend/revoke/reissue, historical evidence |
| FR-CRED-001–003 | Credential, presentation policy | `/passes/{id}/credentials`, `/public/pass-links/*`, `/scans/validate` | 4, 7, 8 | Opaque token entropy, minimum display, rotation, replay/usage/concurrency; SC-007 |
| FR-SCAN-001–003 | ScannerDevice, Enrollment, OperatorShift, ScanAttempt | `/scanner-devices*`, `/operator-shifts*`, scanner app | 6, 7 | Enrollment/revocation, shift lifecycle, camera/error/field-condition device tests |
| FR-POL-001–003 | Policy, ConfigurationVersion, Restriction inputs | `/configuration-versions*`, `/scans/validate` | 2, 7, 9 | Version selection, simulation/publication, stable governed reason codes |
| FR-DEC-001–003 | ScanAttempt, AccessDecision | `/scans/validate`; scanner result state | 7 | ALLOW/DENY/REVIEW/WARNING/ERROR paths; dependency/timeout/invalid-config fail-safe tests |
| FR-CONF-001–003 | Confirmation, usage reservation | `/scans/{decisionId}/confirmations` | 7 | Entry/Exit/Did Not Enter/Cancel, idempotency, replay, stale/timeout reservation tests |
| FR-MOV-001–003 | Movement, occupancy projection, ReconciliationCase | `/movements`, `/reconciliation-cases*` | 7, 9 | Immutable directional evidence, conflicts/corrections, report reconciliation; SC-004/005 |
| FR-OFF-001–003 | OfflineBundle, OfflineEvent, SyncBatch | `/offline-bundles/current`, `/offline-sync-batches`; scanner offline state | 9 | Disabled-by-default policy, signature/encryption/expiry/copy/rollback/restart/sync/conflict tests; SC-010 |
| FR-RES-001–003 | Restriction, Review, Override, Incident | `/restrictions`, `/reviews/*`, `/decisions/*/overrides`, `/incidents` | 8 | Disclosure minimization, warning acknowledgement, explicit authority/reason, incident evidence |
| FR-NOT-001–003 | Notification, provider adapters, outbox | `/notifications*`; user/admin delivery status | 4, 8 | Bounded retry, deduplication, provider degradation, status visibility |
| FR-CFG-001–003 | Configuration schema/version/publication | `/configuration-versions*`; admin configuration UI | 2 | Inheritance, validation, simulation, approval/publication, rollback/recovery |
| FR-REP-001–003 | Reporting read models, ExportJob | `/reports/*`, `/report-exports`; reporting UI | 10 | Metric definition/scope/freshness/confidence, authority/entitlement, safe export |
| FR-AUD-001–003 | AuditEvent, correction evidence, outbox | `/audit-events`; auditor UI | 0–11 | Sensitive-action correlation, append-only enforcement, before/after evidence; SC-008 |
| FR-PRIV-001–003 | Classification/redaction/retention policies across modules | Public/scanner/admin displays, exports, files, telemetry | 0–11 | OD-003 approval; minimization, masking, log/trace, export/offboarding tests |
| FR-SUB-001–003 | Subscription, Entitlement, UsageMeter | `/subscriptions`, `/entitlements`, `/usage-meters` | 2, 10 | Permission/entitlement separation, grace/limitation, dependency-safe access truth |
| FR-SUP-001–003 | SupportSession, AuthorityGrant, AuditEvent | `/support-sessions*`; platform console | 10 | Named tenant/purpose, explicit authority, step-up, expiry, visible/auditable actions |
| FR-I18N-001–003 | Shared i18n/content/terminology packages | All web/scanner/public experiences | 0–11 | English/Arabic task parity, structural RTL/LTR, mixed text and terminology tests; SC-009 |
| FR-ACC-001–003 | Shared design system and interaction patterns | All critical experiences | 0–11 | WCAG 2.2 AA scope, keyboard/focus/screen reader, non-color/non-text cues |
| FR-OPS-001–003 | Readiness, observability, release evidence, runbooks | Readiness API, dashboards, CI/CD and operational workflows | 0, 2, 10, 11 | Go-live checklist, training, monitoring, recovery, UAT, release review; SC-014 |

## Success Criteria Evidence

| Criterion | Evidence owner | Planned evidence |
|---|---|---|
| SC-001–002 | Product Research / QA | Timed host and visitor usability study using representative participants |
| SC-003–004 | Operations / QA | Guard comprehension and confirmation study plus Movement/reconciliation metrics |
| SC-005 | Architecture / QA | Correlated critical-path evidence IDs from invitation to audit/report |
| SC-006–008 | Security / QA | Tenant/authorization suite, concurrency suite, and audit completeness sampling |
| SC-009–010 | Design / QA / Operations | Arabic/RTL/accessibility acceptance and physical-device offline field exercises |
| SC-011 | Product Analytics / QA | Report definition and source-record reconciliation suite |
| SC-012–013 | Product / Pilot Owner | Approved before/after operating baseline and shift coverage measurement |
| SC-014 | Release Owner | Signed release record containing all quality gates and defect dispositions |

## Open Governance Gates

| Decision | Must be recorded before | Required downstream update |
|---|---|---|
| OD-001 approved numeric scale/performance model | Implementation freeze for capacity-sensitive work | `plan.md`, load tests, dashboards, capacity/runbooks, pilot agreement if applicable |
| OD-002 approved availability, RPO, RTO, backup and recovery model | Production architecture freeze | `deployment.md`, restore tests, alerts/runbooks, release checklist |
| OD-003 approved purpose-specific data lifecycle | Processing production personal data | Data inventory/model, retention jobs, exports/offboarding, incident process, privacy tests |

## Evidence Record Format

Every release-gate evidence item records requirement or criterion IDs, test/build version, immutable artifact digest, environment and dataset, execution date, result, evidence location, accountable reviewer, defects/exceptions, and approval/expiry where applicable.

## R1 Reconciliation Status

All FR groups above have implemented code and automated evidence through T219.
Cross-cutting automated qualification is recorded by T224–T238. The accountable
module owner is the owner named by the corresponding domain in the matrix;
Security owns isolation/authorization gates, QA owns automated acceptance,
Operations owns deployment/recovery/field evidence, Privacy owns OD-003, and
Product/Pilot Owner own representative UAT and outcome criteria.

| Scope | Automated status | Manual/external exception |
|---|---|---|
| FR-TEN through FR-SUP | Implemented; Phase 17 full regression passed | Provider qualification and production owner approval remain |
| FR-I18N | English/Arabic structural and critical-flow tests passed | Representative Arabic UAT remains |
| FR-ACC | Axe, keyboard, focus, scaling, reduced-motion, non-color and touch checks passed | Representative assistive-technology review remains |
| FR-OPS | CI/release workflow, Helm, dashboards, alerts, synthetics and runbooks implemented | Production environment, restore, field, UAT and deployment evidence remain |
| SC-001–004 | Automated journey/decision/confirmation evidence supports the flows | Timed representative Host/Visitor/Guard study remains T240 |
| SC-005–011 | Automated correlation, tenant/security, concurrency, audit, locale, offline and report evidence passed | Physical offline/device matrix remains T232 |
| SC-012–013 | Measurement model and reporting are implemented | Pilot before/after baseline and staffed-shift observation remain T240/T248 |
| SC-014 | Automated build qualification is green | Named approvals and immutable release/deployment evidence remain T245/T250–T253 |

There is no constitutional deviation granting release without these open
qualifications. Offline remains disabled by default, and production deployment is
blocked until the open evidence is completed.
