# Local dependencies

`compose.yaml` starts PostgreSQL, Redis, MinIO, Mailpit, and a mock OAuth2/OIDC issuer. All data and
credentials are local-only. Copy `.env.example` to `.env.local` and load it through the developer
bootstrap script.

PostgreSQL is authoritative. Redis is intentionally disposable. MinIO simulates the provider-neutral
object-storage port; it is not a production-provider decision.
