# ADR-005: Authentication and Authorization

**Status**: Architecture accepted; identity-provider procurement pending approval

**Context**: Authentication, MFA, session assurance, Device identity, Permission,
Authority, Entitlement, and Tenant isolation are distinct responsibilities.

**Decision**: Use an OAuth2/OIDC provider adapter for authentication and MFA. PassOS
owns Account linking, Tenant membership, Device identity, server-side authorization,
step-up rules, support grants, and audit. Implement a central authorization service
and enforcement guard evaluating all canonical dimensions.

**Alternatives**: Custom credential service; provider-owned PassOS authorization;
role-only RBAC; external policy engine in R1.

**Consequences**: Provider portability and canonical control; procurement and mapping
tests are required before acceptance.

**Security impact**: Fail-closed token validation, rotation, revocation, MFA, step-up,
least privilege, and session evidence.

**Tenant-isolation impact**: Tenant context is resolved and verified server-side.

**Operational impact**: Provider outage and key-rotation runbooks required.

**Testing impact**: Full authorization matrix, token/session/device/provider failures.

**Migration/reversal**: Provider adapter and stable internal Account ID permit change.

**Related requirements**: FR-AUTH, FR-AUTHZ, FR-TEN, FR-SUP.
