# Local dependencies

`compose.yaml` starts PostgreSQL, Redis, MinIO, Mailpit, and a local Keycloak OIDC identity service.
All data and credentials are local-only. The realm import creates two separate browser clients:

- Platform Owner: `http://localhost:4202`
- Client Control Center: `http://localhost:4201`

Local credential accounts:

- Platform Owner: `owner` / `PassOS-Owner-2026!`
- Client Administrator: `clientadmin` / `PassOS-Client-2026!`

These passwords are development fixtures and must never be used in staging or production.

PostgreSQL is authoritative. Redis is intentionally disposable. MinIO simulates the provider-neutral
object-storage port; it is not a production-provider decision.
