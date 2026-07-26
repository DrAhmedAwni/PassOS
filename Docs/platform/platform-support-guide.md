# Platform and support guide

Platform operators provision accounts, packages, entitlements, capacity, and
tenant lifecycle. Preview impact before limitation, suspension, or offboarding.
Commercial controls can block new paid operations but cannot allow, deny, or
rewrite a Pass, scan decision, confirmation, Movement, or occupancy correction.

Support access is never implied by a platform role. Request a named tenant,
meaningful purpose, exact resource scope and exact actions with a recent step-up;
wait for tenant-authority approval. Keep the session visible, audit every action,
request fresh approval for an extension, and end immediately on completion.
Cross-tenant, cross-scope, expired, revoked, or post-session access is denied and
treated as a security event.

## Portfolio analytics

The **Portfolio analytics** landing dashboard is the platform owner's
privacy-safe view across subscribed clients. Filter it by client and by the last
7, 30, 90, or 365 days.

It reports client and organization counts, active client accounts, identities,
invitations, QR passes created, active passes, scan attempts, allow/deny/review
decisions, confirmed entries and exits, offline movements, active scanner
devices, subscription status, support tier, last activity, and daily pass/scan
trends.

These values are aggregate product-usage metrics. They do not include names,
contacts, QR credential material, pass tokens, or event-level tenant data. A
scan attempt or ALLOW decision is not attendance; only a confirmed Movement is
reported as an entry or exit. Canonical formulas are versioned in
`packages/analytics/src/metric-definitions/platform-portfolio.ts`.

## Platform intelligence

The owner portal also separates five operational views:

- **Platform health** reports API/database reachability, notification delivery,
  outbox backlog, scanner-device health, grace subscriptions, and active support.
- **Client onboarding** derives readiness from a client administrator,
  organization, site/access point, entitlement, approved scanner, and published
  organization readiness.
- **Security & privacy** shows aggregate incident, restriction, review, denied
  action, and device-integrity counts without visitor, resident, credential, or
  incident narrative data.
- **Revenue & billing** stores currency, billing cycle, base price, per-Pass and
  per-scan pricing, tax, and calculated usage invoices. These records are
  provider-independent, so a payment provider can be connected later.
- **Scheduled reports** creates CSV or JSON aggregate exports for all clients or
  one client. The worker refreshes a daily aggregate read model and generates
  queued or scheduled exports. Recipient addresses are retained for a future
  approved delivery connector; the current implementation does not send email.

Run migration `025-platform-business-intelligence` before using these views.
Use `pnpm verify:owner-portal` with `PASSOS_DATABASE_URL` set to exercise pricing,
invoice calculation, onboarding, health, aggregation, and export completion.
