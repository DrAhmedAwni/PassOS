# API, UX, and deployment integration

The OpenAPI 3.1 contract uses stable operation IDs, a common success/error
envelope, cursor pagination, idempotency keys for commands, governed reason codes,
and generated TypeScript bindings. Compatibility is additive within R1; breaking
changes require a new version and migration plan.

English and Arabic experiences share canonical status/reason meanings while
layout direction, mixed-direction isolation, terminology, and local date/number
formatting remain locale-aware. Critical paths target WCAG 2.2 AA with semantic
status, keyboard/focus support, scalable text, non-color cues, reduced motion,
and 44px touch targets.

Release artifacts are immutable digests. Protected promotion verifies signature,
runs migration prechecks, deploys a canary, executes smoke tests, then progresses
or rolls back. Production execution requires the change record, environment
approval, named approvers, secrets/provider readiness, and recorded evidence.
