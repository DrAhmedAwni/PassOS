# PassOS R1 Architecture Diagrams and Boundaries

## System Context

```mermaid
C4Context
  title PassOS R1 System Context
  Person(visitor, "Accountless Visitor", "Completes and presents a Pass")
  Person(host, "Authorized Host", "Creates and manages invitations")
  Person(guard, "Scanner Operator", "Scans and confirms physical Movement")
  Person(admin, "Organization/Security Admin", "Configures and governs operations")
  Person(platform, "Platform Operator", "Provisions and supports scoped Tenants")
  System(passos, "PassOS R1", "Multi-tenant QR access operating platform")
  System_Ext(idp, "OIDC Identity Provider", "Authentication, MFA, sessions")
  System_Ext(msg, "Messaging Providers", "Email/SMS/approved channels")
  System_Ext(storage, "Object Storage / File Scanner", "Files and evidence")
  Rel(visitor, passos, "Secure link / QR presentation")
  Rel(host, passos, "Invitation and Pass management")
  Rel(guard, passos, "Device/Operator scan and confirmation")
  Rel(admin, passos, "Configuration, operations, reporting")
  Rel(platform, passos, "Tenant/package/support controls")
  Rel(passos, idp, "OAuth2/OIDC")
  Rel(passos, msg, "Provider adapters")
  Rel(passos, storage, "Authorized object/file workflows")
```

## Container Diagram

```mermaid
flowchart TB
  subgraph PublicAndUser[User Trust Boundary]
    UW[Responsive User Web]
  end
  subgraph PrivilegedWeb[Privileged Browser Boundary]
    AW[Admin Web]
    PC[Platform Console]
  end
  subgraph Device[Managed Scanner Device Boundary]
    SA[React Native Scanner]
    LS[(Encrypted Local SQLite)]
    KS[Android Keystore]
    SA --- LS
    SA --- KS
  end
  subgraph Platform[PassOS Platform Boundary]
    GW[API Gateway / WAF]
    API[NestJS Modular API]
    WK[Worker Processes]
    PG[(PostgreSQL)]
    RD[(Redis / BullMQ)]
    OS[(Object Storage)]
    OBS[Telemetry / Alerting]
    GW --> API
    API --> PG
    API --> RD
    API --> OS
    API --> OBS
    WK --> PG
    WK --> RD
    WK --> OS
    WK --> OBS
  end
  IDP[OIDC Provider]
  MSG[Messaging Providers]
  UW --> GW
  AW --> GW
  PC --> GW
  SA --> GW
  API --> IDP
  WK --> MSG
```

## Canonical Access Sequence

```mermaid
sequenceDiagram
  participant S as Scanner App
  participant A as API/Authorization
  participant D as Decision Module
  participant P as PostgreSQL
  participant O as Outbox/Workers
  S->>A: Validate credential + Device/Operator/Shift context
  A->>P: Begin transaction; insert Scan Attempt
  A->>D: Evaluate current scoped evidence/policy
  D->>P: Lock/reserve usage/capacity where required
  D->>P: Insert Access Decision + reason/version
  alt ALLOW
    D->>P: Insert expiring Confirmation Opportunity
  end
  P-->>A: Commit
  A-->>S: Explainable ALLOW/DENY/REVIEW/WARNING/ERROR
  S->>A: Confirm Entry/Exit with idempotency key
  A->>P: Lock opportunity; revalidate; append Movement or release
  P-->>A: Commit original/idempotent result
  A-->>S: Movement recorded / safe recovery
  P->>O: Outbox events
```

## Offline Synchronization Sequence

```mermaid
sequenceDiagram
  participant API as PassOS API
  participant SC as Scanner
  participant DB as Encrypted Local Store
  participant SY as Sync/Reconciliation
  API->>SC: Device-bound signed scoped bundle
  SC->>DB: Validate and store encrypted bundle
  SC->>DB: Append offline Attempt/Decision/Confirmation
  Note over SC,DB: Outcome visibly OFFLINE; device time and policy version retained
  SC->>SY: Bounded idempotent sync batch after reconnect
  SY->>SY: Validate Device/scope/version; detect conflicts
  alt No conflict
    SY-->>SC: Per-event acknowledgement + server receipt time
  else Conflict
    SY->>SY: Preserve both facts; create Reconciliation item
    SY-->>SC: Acknowledge with conflict reference
  end
```

## Module Dependency Graph

```mermaid
flowchart LR
  TEN[Tenancy] --> LOC[Locations]
  TEN --> ID[Identity & Relationships]
  TEN --> AUTH[Authentication]
  TEN --> AC[Access Control]
  ENT[Entitlements] --> AC
  ID --> INV[Invitation & Approval]
  LOC --> INV
  AC --> INV
  INV --> PASS[Pass & Credential]
  PASS --> DEC[Policy & Decision]
  LOC --> DEC
  SCN[Scanner Operations] --> DEC
  RES[Restrictions & Review] --> DEC
  DEC --> MOV[Confirmation & Movement]
  MOV --> REC[Reconciliation]
  OFF[Offline Synchronization] --> REC
  CFG[Configuration] --> LOC
  CFG --> DEC
  CFG --> SCN
  FILE[Files] --> ID
  FILE --> INC[Incidents]
  NOT[Notifications] -. consumes events .-> INV
  REP[Reporting] -. reads governed models .-> MOV
  AUD[Audit] -. append events from all .-> TEN
  SUP[Platform Support] --> TEN
  SUP --> AC
```

## Trust Boundaries

1. Public accountless links: untrusted browser, minimum data, token-specific rate
   limits, no Tenant discovery, secure recovery.
2. Authenticated web: user token/session is untrusted input; server resolves scope.
3. Privileged Admin/Console: step-up, visible context, high-risk confirmations, audit.
4. Scanner Device: separate Device and Operator identity; managed/unmanaged risk,
   local encrypted data and remote revocation.
5. API/worker boundary: authenticated workload identity, minimum-data versioned jobs.
6. Data services: least-privilege roles; PostgreSQL authoritative; Redis reconstructable.
7. Providers: adapters, timeouts, circuit limits, privacy review; no authority inference.
8. Support boundary: explicit Tenant grant and purpose; no hidden persistent access.

## Data Ownership Rules

- Only owning modules write their aggregates/tables.
- Reporting reads approved views or module read contracts, never bypassing Tenant or
  field-level policy.
- Cross-module transaction orchestration lives in application services and records
  explicit invariants; background work begins only after outbox commit.
- Shared canonical IDs/types do not expose persistence models.
- Audit receives append-only events and cannot become a mechanism for changing truth.
