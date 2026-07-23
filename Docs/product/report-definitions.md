# PassOS R1 report definitions

All calendar grouping uses the configured site timezone and records the definition
version. Scan Attempts measure capture activity. Allow Decisions measure policy
results and are explicitly not attendance. Confirmed Entry/Exit count only immutable
Movement evidence created by explicit confirmation. Corrections count append-only
governed corrections. Occupancy is a derived projection and never physical evidence.

Every result exposes freshness and confidence. Delayed offline batches or open
reconciliation cases lower confidence and must remain visible. Exports apply the same
tenant, site, time, field, masking, and evidence filters as the on-screen query. R1
formulas, exclusions, freshness targets, and accountable owners are encoded in
`packages/analytics/src/metric-definitions/r1.ts`.
