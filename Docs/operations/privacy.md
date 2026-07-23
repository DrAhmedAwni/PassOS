# Privacy operations

Use OD-003 classification and purpose-specific lifecycle schedules. Collection,
scanner display, telemetry, notifications, reports, and exports must use the
minimum fields required. Phone and email are masked by default; credentials,
tokens, authentication factors, and private keys are never revealable.

Deletion/anonymization jobs are tenant-bounded, idempotent, observable, and leave
non-personal proof without deleted values. A legal hold requires named privacy
authority, case, purpose, exact scope, and review date; release it when the need
ends. After restore, rerun lifecycle enforcement before restored personal data is
returned to active use.

Escalate suspected exposure to Security immediately and the Privacy Owner within
one hour. Qualified Privacy/Legal owners determine jurisdictional notification
content and deadlines.
