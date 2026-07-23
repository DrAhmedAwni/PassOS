# US3 Evidence — Approve or Reject an Invitation

**Story**: US3  
**Phase**: 5  
**Recorded**: 2026-07-23  
**Status**: Passed

## Delivered controls

| Requirement | Evidence |
|---|---|
| Governed assignment | A request can be created only for a pending-approval Invitation and requires at least one assigned approver |
| Queue authorization | Tenant, Organization, Site, assigned approver, active session, permission, effective authority, entitlement, status, and expiry are evaluated before disclosure |
| Minimum disclosure | Queue projections contain a masked visitor reference and necessary visit fields; contact, restriction, and arbitrary Invitation details are excluded |
| Decision authorization | Decision time repeats the complete authorization and scope check and returns the non-enumerating `APPROVAL_NOT_AVAILABLE` denial |
| Outcomes | Approve authorizes the Invitation, reject rejects it, and permitted change requests return it to draft for host correction |
| Expiry safety | Approval at or after the request/visit deadline atomically expires the request and Invitation; no usable Pass or Credential is issued |
| Step-up | Elevated-risk requests require a satisfied step-up signal and record the step-up method in immutable evidence |
| Escalation | Policy-permitted escalation replaces the assigned approver, increments version/count, and preserves the governed lifecycle |
| Idempotency/concurrency | Decisions deduplicate by Tenant/idempotency key and require the exact ApprovalRequest version |
| Immutability | Domain decisions are frozen, the repository is append-only, and PostgreSQL rejects decision UPDATE or DELETE operations |
| Audit | Decision evidence records outcome, reason, actor, effective authority, Tenant-owned target, scope, correlation, time, and Invitation before/after state |
| Localization/accessibility | English/Arabic, structural RTL/LTR, keyboard focus, semantic live/error states, 44px controls, desktop/mobile checks, and automated WCAG A/AA scans |
| Observability | Privacy-safe approval outcome/duration metrics, traces, structured logs, and backlog/denial/escalation alerts |

## Automated evidence

- Contract: `tests/contract/us3-approval.contract.spec.ts`
- Integration: `tests/integration/us3-approval.integration.spec.ts`
- Security: `tests/security/us3-approval-authorization.spec.ts`
- Web E2E: `tests/e2e-web/us3-approval.spec.ts`
- Accessibility: `tests/accessibility/us3-approval.spec.ts`
- Database: migration journal contains `004-approvals:succeeded`
- Database immutability: `approval_decisions_append_only` is installed for UPDATE and DELETE
- Repository validation: `corepack pnpm validate:phase5` passed formatting, lint,
  typechecking, unit/contract/integration/security/architecture tests, desktop/mobile
  web E2E, accessibility, all builds, and generated OpenAPI consistency

## Acceptance result

An assigned and currently authorized approver can review only the minimum necessary
visit data and record approve, reject, or a policy-permitted change request. Revoked,
unrelated, cross-Tenant, cross-Organization, cross-Site, expired, stale-version, and
insufficient-step-up attempts cannot authorize the Invitation. Each successful
decision produces one immutable decision and correlated Invitation lifecycle evidence.

The repository Phase 5 validation command is `corepack pnpm validate:phase5`.
