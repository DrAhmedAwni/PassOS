# PassOS R1 AI and engineer handoff

The authoritative order is the Engineering Constitution, `spec.md`, approved
OD/ADR records, `plan.md`, `tasks.md`, code/contracts/migrations, and evidence.
Never reinterpret Tenant as a resident persona; never collapse Pass into QR,
Decision into Movement, Entitlement into Permission, or commercial state into
access authority.

Implementation through T219 and the checked Phase 17 tasks is automated and green
under `pnpm validate:phase17`. Migration 015 is the latest schema. Offline is
disabled by default. The workspace is not a Git repository and current Node
22.23.1 is below the required Node 24.18.0, although validation passes with an
engine warning.

Open tasks are genuine external/qualification gates: provider selections and
owners, production-shaped performance/recovery, physical device matrix,
representative UAT, quickstart seeded runtime, final approvals, immutable signed
artifacts, staging rehearsal, production deployment/smoke, and post-deploy watch.
Do not mark them complete from templates, simulations, or local unit tests.
