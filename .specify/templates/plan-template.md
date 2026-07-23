# Implementation Plan: [FEATURE]

**Branch**: `[###-feature-name]` | **Date**: [DATE] | **Spec**: [link]

**Input**: Feature specification from `/specs/[###-feature-name]/spec.md`

**Note**: This template is filled in by the `/speckit-plan` command; its definition describes the execution workflow.

## Summary

[Extract from feature spec: primary requirement + technical approach from research]

## Technical Context

<!--
  ACTION REQUIRED: Replace the content in this section with the technical details
  for the project. The structure here is presented in advisory capacity to guide
  the iteration process.
-->

**Language/Version**: [e.g., Python 3.11, Swift 5.9, Rust 1.75 or NEEDS CLARIFICATION]

**Primary Dependencies**: [e.g., FastAPI, UIKit, LLVM or NEEDS CLARIFICATION]

**Storage**: [if applicable, e.g., PostgreSQL, CoreData, files or N/A]

**Testing**: [e.g., pytest, XCTest, cargo test or NEEDS CLARIFICATION]

**Target Platform**: [e.g., Linux server, iOS 15+, WASM or NEEDS CLARIFICATION]

**Project Type**: [e.g., library/cli/web-service/mobile-app/compiler/desktop-app or NEEDS CLARIFICATION]

**Performance Goals**: [domain-specific, e.g., 1000 req/s, 10k lines/sec, 60 fps or NEEDS CLARIFICATION]

**Constraints**: [domain-specific, e.g., <200ms p95, <100MB memory, offline-capable or NEEDS CLARIFICATION]

**Scale/Scope**: [domain-specific, e.g., 10k users, 1M LOC, 50 screens or NEEDS CLARIFICATION]

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

Record PASS, FAIL, or APPROVED DEVIATION with evidence for every item. A FAIL blocks
implementation. A deviation requires justification, alternatives, risk assessment,
compensating controls, accountable approval, and an expiry or remediation plan.

- **Source and traceability**: Linked, classified requirement and governing PassOS
  phase documents; locked decisions and downstream dependencies identified.
- **Canonical domain integrity**: Account/Identity, Role/Permission/Authority,
  Entitlement/Permission, Pass/QR Credential, Scan Attempt/Access Decision,
  Access Decision/Movement, and payment/entitlement separations preserved.
- **Tenant isolation and configuration**: Every data and execution boundary is
  tenant-scoped; variation uses governed, versioned configuration rather than forks.
- **Architecture and data**: Business rules reside in testable services; APIs,
  migrations, compatibility, idempotency, audit history, recovery, and error
  contracts are addressed without inventing unapproved technology.
- **Security, privacy, and audit**: Fail-secure behavior, authorization, minimum-data
  QR credentials, secrets, sensitive-data handling, and audit evidence are designed.
- **UX contract**: Applicable Phase 7/8 states, canonical scanner semantics, visible
  context, no-dead-end recovery, Arabic/RTL, accessibility, and all six environments
  are addressed.
- **Performance and reliability**: Workload, latency, throughput, concurrency,
  timeout/retry/degraded behavior, observability, and test method are measurable.
  Missing numeric targets are registered as approval-required open decisions.
- **Testing**: Requirement-to-test traceability covers applicable unit, integration,
  contract, UI, end-to-end, security, tenancy, accessibility, localization, offline,
  recovery, concurrency, regression, and performance risks.
- **Delivery readiness**: Documentation, runbooks, versioning, migration/recovery,
  CI/CD, monitoring, release evidence, and downstream document updates are planned.

## Project Structure

### Documentation (this feature)

```text
specs/[###-feature]/
├── plan.md              # This file (/speckit-plan command output)
├── research.md          # Phase 0 output (/speckit-plan command)
├── data-model.md        # Phase 1 output (/speckit-plan command)
├── quickstart.md        # Phase 1 output (/speckit-plan command)
├── contracts/           # Phase 1 output (/speckit-plan command)
└── tasks.md             # Phase 2 output (/speckit-tasks command - NOT created by /speckit-plan)
```

### Source Code (repository root)
<!--
  ACTION REQUIRED: Replace the placeholder tree below with the concrete layout
  for this feature. Delete unused options and expand the chosen structure with
  real paths (e.g., apps/admin, packages/something). The delivered plan must
  not include Option labels.
-->

```text
# [REMOVE IF UNUSED] Option 1: Single project (DEFAULT)
src/
├── models/
├── services/
├── cli/
└── lib/

tests/
├── contract/
├── integration/
└── unit/

# [REMOVE IF UNUSED] Option 2: Web application (when "frontend" + "backend" detected)
backend/
├── src/
│   ├── models/
│   ├── services/
│   └── api/
└── tests/

frontend/
├── src/
│   ├── components/
│   ├── pages/
│   └── services/
└── tests/

# [REMOVE IF UNUSED] Option 3: Mobile + API (when "iOS/Android" detected)
api/
└── [same as backend above]

ios/ or android/
└── [platform-specific structure: feature modules, UI flows, platform tests]
```

**Structure Decision**: [Document the selected structure and reference the real
directories captured above]

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

| Violation | Justification and Alternatives | Risk / Compensating Controls | Approver | Expiry / Remediation |
|-----------|--------------------------------|------------------------------|----------|----------------------|
| [principle and evidence] | [why required; alternatives rejected] | [security, tenancy, UX, operations] | [accountable approver] | [date or task] |
