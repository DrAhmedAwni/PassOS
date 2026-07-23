# OD-001 — Performance and Capacity Qualification

**Status**: Recommended R1 planning baseline accepted by the requester  
**Accepted**: 2026-07-23  
**Decision class**: Non-contractual pilot SLO and capacity-test baseline  
**Production revalidation**: Product, Architecture, Operations, Performance Engineering, and Pilot Owner before go-live  
**Review date**: Before pilot load testing, after any material workload change, and no later than 2026-10-23

The requester authorized these recommended values so Phase 2 can close. They are
change-controlled engineering targets, not customer-facing SLA commitments.
Production revalidation must name the actual pilot environment, dataset, build,
measurement method, device/network profile, evidence, and accountable approvers.

## Approved planning workload

| Required decision | Recommended R1 baseline | Evidence/owner |
|---|---|---|
| Named workloads and user journeys | Online QR decision; entry/exit confirmation; host invitation; pass display; approval queue; filtered list/dashboard; offline batch synchronization; import/export worker processing | Product |
| Tenant/data/device scale | Test 10 active tenants, up to 5 sites and 10 access points per tenant, 100 enrolled scanners platform-wide, 100,000 visitor/pass records and 1,000,000 Movement records per large tenant, and 5,000,000 audit records per large tenant | Product and Architecture |
| Network/device profiles and warm/cold cache | Current and previous two supported OS versions; representative low-spec managed Android scanner; wired/Wi-Fi/4G; 100 ms and 250 ms RTT profiles; 1% packet loss; warm and cold application/cache runs | Pilot Owner |
| Concurrent users/scanners and burst shape | 250 concurrent authenticated web users and 100 concurrent scanners platform-wide; 50 scan decisions/second sustained for 15 minutes and 100/second burst for 60 seconds; at least 10 decisions/second for one tenant | Performance Engineering |
| Latency and throughput | Online Access Decision: P50 ≤500 ms, P95 ≤2 s, P99 ≤5 s; confirmation: P95 ≤2 s and P99 ≤5 s; standard filtered lists/dashboard: P95 ≤3 s; invitation/pass writes: P95 ≤2 s; offline synchronization: ≥500 events/minute/device with batches of up to 1,000 | Product and Architecture |
| Error budget and observation window | Pilot service objective 99.9% successful eligible requests per calendar month; ≤0.1% unexpected server errors; load-test acceptance requires ≥99.9% successful requests after excluding deliberate security denials and injected dependency failures | Operations |
| Resource saturation and queue/backlog limits | At target load: sustained CPU ≤70%, memory ≤75%, database connections ≤70%, no connection-pool exhaustion, outbox oldest age ≤60 s, normal worker backlog drains within 5 minutes, and zero lost/duplicate committed Movements | Operations |
| Capacity triggers and scaling response | Maintain ≥30% measured headroom. Investigate at 70% of a hard resource limit for 15 minutes or P95 target breach for 10 minutes; scale before forecast load exceeds 70% of measured capacity; block rollout when integrity, tenant isolation, or P99 targets fail | Architecture and Operations |

## Measurement and change control

- Measure end-to-end at the API boundary, excluding QR camera acquisition but
  including authorization, database commit, and response serialization.
- Run at least three production-like test executions; acceptance uses the worst
  conforming run and records P50/P95/P99, error rate, saturation, queueing, and locks.
- Use synthetic tenant-separated data. Tests must include cold start, warm cache,
  weak network, duplicate presentation, concurrent single-use scans, and one
  degraded dependency.
- Any owner may propose a change. A material increase in workload or relaxation of
  a safety/integrity target requires recorded Product, Architecture, Operations, and
  Performance Engineering review before release.
- No performance target overrides fail-secure behavior, tenant isolation, audit
  integrity, or atomic single-use/count-limited decisions.

## Implementation revalidation — 2026-07-23

The requester-approved planning baseline was revalidated against migrations
001–015 and the implemented applications, workers, and automated paths:

- The online decision and confirmation workloads remain the critical synchronous
  path. Invitation, approval, Pass/public-link, device/shift, reconciliation,
  reporting/export, offline sync, commercial/support, and privacy lifecycle are
  now concrete secondary workloads.
- The original tenant/site/access-point, 100-scanner, 250-web-user, 50 sustained
  and 100 burst decisions/second assumptions remain conservative R1 targets; no
  implementation evidence justifies relaxing them.
- Reporting/export, offline sync, notification, reconciliation, commercial usage,
  and privacy disposal are isolated worker/backlog workloads and must be measured
  separately as well as during mixed saturation.
- Support sessions add low-volume but security-sensitive platform traffic and are
  excluded from ordinary tenant throughput calculations; cross-scope denial and
  audit must remain reliable under load.
- Database qualification confirms 74 tenant-scoped table definitions and intended
  indexes for invitation, decision, and audit queries. This is structural
  evidence, not production capacity evidence.
- The implemented Helm default scales API/workers at 70% CPU with disruption
  budgets. The OD-001 70% saturation investigation threshold and 30% headroom
  remain the release criteria; HPA configuration is not proof of capacity.

The accepted planning approval remains unchanged. T230 must still run the named
workloads three times in a production-like target and record percentiles, error
rate, saturation, locks, queue drain, integrity, and accountable owner review
before go-live.
