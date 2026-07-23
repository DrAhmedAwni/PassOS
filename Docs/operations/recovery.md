# Recovery operations

OD-002 currently targets PostgreSQL/config/key metadata RPO of 15 minutes and RTO
of 2 hours, and object RPO of 24 hours/RTO of 4 hours. These are pilot planning
objectives until production owners approve measured evidence.

Recover into a clean, isolated environment from encrypted infrastructure,
configuration, and backups. Recover keys only through the approved escrow
procedure. Redis is disposable and rebuilt; replay outbox/queue work
idempotently from PostgreSQL. Verify tenant isolation, migration journal,
Movement/audit integrity, checksums, object manifests, configuration version, and
privacy lifecycle before opening traffic. Abort if keys, isolation, integrity, or
data loss is uncertain.
