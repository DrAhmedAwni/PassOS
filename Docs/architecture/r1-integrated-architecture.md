# PassOS R1 integrated architecture

Browsers and managed scanners call a NestJS API through authenticated,
tenant-resolved boundaries. PostgreSQL is authoritative for configuration,
policy, passes, decisions, confirmations, Movements, audit/outbox, commercial,
support, and privacy evidence. Redis is non-authoritative. Workers consume
transactional outbox intent for notifications, offline synchronization,
reporting, reconciliation, and lifecycle processing.

```text
Visitor/Web/Scanner -> Edge -> API -> PostgreSQL
                              |  -> Redis (cache/rate/queue only)
                              |  -> Object storage (quarantine/short-lived files)
                              `  -> Outbox -> Workers -> external providers
Platform support -> purpose + tenant approval + step-up -> scoped API
```

Every protected operation resolves tenant, actor/device, permission,
relationship, scope, purpose, effective time, and step-up where required.
Commercial state never becomes access authority. Offline operation is separately
approved, device-scoped, signed/encrypted, bounded, and reconciled on reconnect.
