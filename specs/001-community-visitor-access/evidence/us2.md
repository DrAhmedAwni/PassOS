# US2 Evidence — Create an Accountless Visitor Invitation

**Story**: US2  
**Phase**: 4  
**Recorded**: 2026-07-23  
**Status**: Passed

## Delivered controls

| Requirement | Evidence |
|---|---|
| Accountless visitor | Identity is separate from Account; visitor contact is purpose-bound and confidential |
| Host eligibility | Submission revalidates active Tenant/Organization, verified relationship, permission, scoped authority, entitlement, site scope, restriction state, and allowance |
| Disclosure safety | Eligibility failures use the stable generic `HOST_NOT_ELIGIBLE` result without revealing restriction or policy details |
| Tenant isolation | Identity search, relationship lookup, invitation repository, allowance, and delivery retry require matching Tenant scope |
| Invitation lifecycle | Draft, pending-approval, authorized, rejected, cancelled, and expired states remain separate from future Pass/Credential state |
| Approval routing | Submit produces `pending-approval` with the organization approver route or `authorized` under the evaluated policy |
| Idempotency | Create, submit, allowance consumption, and delivery retry deduplicate by Tenant plus operation key |
| Concurrency | Submit requires the exact invitation version; database records use version fields and Tenant-composite constraints |
| Delivery isolation | Provider-disabled/failure state appends delivery evidence without rolling back or duplicating the authoritative invitation |
| Audit | Draft, submit, and retry evidence records actor, effective authority, Tenant-owned target, correlation, time, and before/after state |
| Privacy | Wizard and telemetry omit raw contact data; review uses masked contact and minimum necessary visit details |
| Localization/accessibility | English/Arabic, structural RTL/LTR, keyboard focus, semantic states, 44px controls, and automated WCAG A/AA checks |
| Observability | Privacy-safe lifecycle/delivery metrics, submit traces, structured logs, and alert definitions |

## Automated evidence

- Contract: `tests/contract/us2-invitation.contract.spec.ts`
- Integration: `tests/integration/us2-invitation.integration.spec.ts`
- Security: `tests/security/us2-invitation-isolation.spec.ts`
- Web E2E: `tests/e2e-web/us2-invitation.spec.ts`
- Accessibility: `tests/accessibility/us2-invitation.spec.ts`
- Database: migration journal contains `003-identity-invitations:succeeded`
- Runtime smoke: a Node 24 API container created a synthetic host Identity,
  established its scoped Relationship/allowance, created an accountless visitor
  Invitation, authorized it, recorded provider-disabled delivery, and appended a
  duplicate-safe retry while preserving one Invitation

## Acceptance result

The complete Who → When → Where → Details → Review → Send path is represented and
independently testable. Relationship, entitlement, restriction, scope, and allowance
are checked again at submission. Delivery failure leaves the Invitation authoritative
and visible, while retry adds history instead of duplicating business state.

The repository Phase 4 validation command is `corepack pnpm validate:phase4`.
