# US7 offline scanner field protocol

Execute on the approved device matrix with synthetic credentials only. Record device, OS/build,
battery start/end, network profile, bundle version/age, operator, and evidence references. Never
record raw QR presentations.

| Scenario              | Method                                                  | Pass condition                                                                              |
| --------------------- | ------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Weak network          | Apply 5–20% loss and variable latency before disconnect | Slow/online state is visible, then approved offline mode is explicit; no duplicate evidence |
| Prolonged disconnect  | Operate through the approved bundle window              | Queue survives, age/expiry stays visible, and new validation blocks exactly at expiry       |
| Crash/restart         | Force-stop during queued decision and confirmation      | Encrypted queue restores in monotonic order without plaintext or loss                       |
| Battery               | Run representative shift on each device                 | No unsafe acceptance, thermal failure, or unreported background-sync loss                   |
| Older/low-spec device | Repeat scan/confirm/sync throughput profile             | Meets approved field threshold or offline remains disabled for that model                   |
| Shift expiry/handoff  | Expire session and attempt offline operation            | New decisions block until controlled reauthentication; queued evidence remains              |
| Operator recognition  | Attempt with unknown/expired local assignment           | Fail closed with one escalation action                                                      |
| Storage pressure      | Fill storage to warning and failure thresholds          | Queue warns early, stops safely, and preserves already committed evidence                   |
| Clock rollback        | Move wall clock backward and restart                    | Scanner detects rollback, blocks new decisions, and preserves queue                         |
| Reconnect conflict    | Revoke server credential while device is offline        | Sync preserves both facts, quarantines conflict, and provides reconciliation reference      |

Physical execution and signed device observations are completed at release-readiness task T232. This
file is the governed Phase 9 procedure and acceptance matrix.
