# PassOS Release 1 Implementation Traceability

This matrix connects the approved requirement groups to architecture, contract surface, implementation slices, verification, and release evidence. Individual requirements retain their authoritative text in `spec.md`; this document is the downstream implementation index.

## Requirement-to-Delivery Matrix

| Requirements | Owning modules/data | API/experience surface | Delivery slices | Required verification and evidence |
|---|---|---|---|---|
| FR-TEN-001–003 | Tenancy; tenant keys on all transactional modules | Tenant context on protected `/v1` routes; admin/platform tenant selection | 0, 1, 10, 11 | Cross-tenant negative suite across CRUD, jobs, cache, files, reports, exports, audit, support, offline sync; SC-006 |
| FR-AUTH-001–003 | IAM, Session, DeviceIdentity, OperatorShift | `/auth/*`, scanner enrollment/shifts | 1, 6, 10 | OIDC/MFA/step-up, expiry/revocation/logout, device/operator separation |
| FR-MOB-001–008 | Mobile session/mode/link/security boundaries; Invitation, Pass, Scanner Operations | PassOS Mobile for Android/iPhone; resident invitation creation, Pass, and permission-controlled Staff modes | 19–22, 25 | Native scaffold/build, resident host/destination scope, invitation submission, mode isolation, guest activation, Pass wallet, camera/offline, deep-link, localization/accessibility, device matrix, and mobile UAT |
| FR-AUTHZ-001–003 | Authorization, AuthorityGrant, relationship/entitlement inputs | Every protected endpoint and privileged UI action | 1–11 | Decision-table and revoked/expired/out-of-scope authority tests; privilege-escalation suite |
| FR-ID-001–003 | Identity, Account, Relationship, Unit/Household | `/identities*`; invitation identity capture | 2, 3 | Accountless visitor, dedup/merge, relationship expiry/revocation/revalidation |
| FR-INV-001–003 | Invitation, Approval | `/mobile/host-context`, `/invitations*`, `/approvals*`; resident mobile creation and mobile recipient activation | 3, 20, 25 | Server-derived assigned destination, submit, approve/reject/request-change, delivery recovery, mobile activation, expiry/unavailable approver E2E |
| FR-PASS-001–003 | Pass lifecycle | `/passes*`; Admin Web lifecycle controls and mobile holder status/presentation | 4, 8, 20 | State-machine, reschedule/extend/revoke/reissue, replacement activation, historical evidence |
| FR-CRED-001–003 | Credential, presentation policy | `/passes/{id}/credentials`, `/public/pass-links/*`, `/scans/validate` | 4, 7, 8 | Opaque token entropy, minimum display, rotation, replay/usage/concurrency; SC-007 |
| FR-SCAN-001–003 | ScannerDevice, Enrollment, OperatorShift, ScanAttempt | `/scanner-devices*`, `/operator-shifts*`, permission-controlled Staff mode in PassOS Mobile | 6, 7, 21 | Enrollment/revocation, shift lifecycle, camera/error/field-condition device tests |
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
| FR-SUB-001–003 | Subscription, Entitlement, UsageMeter | `/platform/commercial/tenants/{tenantId}/*`; Platform Owner portal | 2, 10 | Permission/entitlement separation, capacity, provider sync/grace/limitation, impact preview, readiness, and dependency-safe access truth |
| FR-SUP-001–003 | SupportSession, AuthorityGrant, AuditEvent | `/platform/support-sessions*`; `/tenant/support-sessions*`; owner and client portals | 10 | Named tenant/purpose/actor, client-admin approval, exact scope/actions, step-up, expiry, extension reapproval/replacement, visible indicator, revocation, and audit |
| FR-REP-001–003 / platform portfolio | Versioned aggregate metric definitions | `/platform/analytics/overview`; Platform Owner portfolio dashboard | 10 | Client/time filters, QR-pass and scan trends, confirmed Movement separation, per-client comparison, and explicit exclusion of personal and credential data |
| FR-REP-001–003 / owner intelligence | BillingProfile, BillingInvoice, AnalyticsSchedule, AnalyticsExportRun, PlatformMetricDaily | `/platform/intelligence/*`; Platform Owner health, onboarding, security, finance, and scheduled-report dashboards | 10 | Provider-independent pricing, authoritative usage calculation, privacy-safe security/health counts, daily preaggregation, queued/scheduled CSV/JSON exports, PostgreSQL runtime qualification |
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

## Unified Mobile Requirement Reconciliation

| Requirement | Code and configuration | Automated verification | Operations/evidence | Owner |
|---|---|---|---|---|
| FR-MOB-001 | `apps/mobile-app/app.json`, `eas.json`, Expo SDK 55 CNG configuration | Expo Doctor/export/config and `mobile-surface.spec.ts` | `evidence/mobile-builds.md` | Mobile Engineering |
| FR-MOB-002 | `App.tsx`, `features/invitations/CreateInvitationCard.tsx`, `platform/api/mobile-api.ts`, `/v1/mobile/host-context` | mobile API resident-destination and invitation tests, `mobile-app.contract.spec.ts`, `us5-staff-scan.spec.ts` | Mobile release runbook and `evidence/client-control-convergence.md` | Security / Mobile |
| FR-MOB-003 | Staff mode bootstrap plus verified device/operator/shift context | Mode-isolation, enrollment, shift, and protected API suites | Mobile operations runbook | Operations / Security |
| FR-MOB-004 | `features/pass-wallet/`, Staff-mode boundary, `platform/secure-storage/` | Pass lifecycle/credential, dual-role isolation, and secure-store suites | Mobile user guide and incident recovery | Product / Security |
| FR-MOB-005 | `features/invitations/`, `platform/linking/`, bounded guest storage | Guest activation, expiry, and accountless-session suites | Mobile user guide | Product / Mobile |
| FR-MOB-006 | `features/staff/scanning/`, `confirmation/`, `enrollment/`, `shifts/`, `exceptions/` | Staff scan, operations, mode-isolation, and E2E-model suites | Mobile operations runbook | Operations / Security |
| FR-MOB-007 | `features/staff/offline/`, Expo SQLite SQLCipher plugin, device-bound X25519/HKDF/AES-GCM projection, Ed25519 verification, transactional replay for decisions/confirmations/incidents | Offline fail-closed, signing/policy suites and clean-database encrypted projection/replay qualification | Offline incident/upgrade procedures | Security / Operations |
| FR-MOB-008 | Arabic/English presentation, structural RTL, safe area and accessibility policy | `tests/localization/mobile/`, `tests/accessibility/mobile/` | Device matrix and mobile UAT protocol | Design / QA |

## Open Governance Gates

| Decision | Must be recorded before | Required downstream update |
|---|---|---|
| OD-001 approved numeric scale/performance model | Implementation freeze for capacity-sensitive work | `plan.md`, load tests, dashboards, capacity/runbooks, pilot agreement if applicable |
| OD-002 approved availability, RPO, RTO, backup and recovery model | Production architecture freeze | `deployment.md`, restore tests, alerts/runbooks, release checklist |
| OD-003 approved purpose-specific data lifecycle | Processing production personal data | Data inventory/model, retention jobs, exports/offboarding, incident process, privacy tests |

## Evidence Record Format

Every release-gate evidence item records requirement or criterion IDs, test/build version, immutable artifact digest, environment and dataset, execution date, result, evidence location, accountable reviewer, defects/exceptions, and approval/expiry where applicable.

## R1 Reconciliation Status

The original FR groups have implemented code and automated evidence through T219.
FR-MOB-001–008 supersede the former User Web/Android-only surface direction and
are implemented incrementally through T254–T281; T254–T258 establish the governed
cross-platform foundation. Cross-cutting automated qualification is recorded by
T224–T238 and must be rerun after the mobile workstream. The accountable
module owner is the owner named by the corresponding domain in the matrix;
Security owns isolation/authorization gates, QA owns automated acceptance,
Operations owns deployment/recovery/field evidence, Privacy owns OD-003, and
Product/Pilot Owner own representative UAT and outcome criteria.

| Scope | Automated status | Manual/external exception |
|---|---|---|
| FR-TEN through FR-SUP | Implemented; Phase 17 full regression passed | Provider qualification and production owner approval remain |
| FR-MOB | Expo SDK 55 Android/iPhone app, one application identifier, Pass/Invitation/Staff workflows, encrypted offline queue, mode isolation, links, localization and accessibility tests pass | Signed EAS builds, physical-device tests, and representative mobile UAT remain T276–T277/T281 |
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
