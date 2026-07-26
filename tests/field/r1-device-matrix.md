# R1 Android/iPhone physical-device qualification matrix

**Execution status:** Pending physical devices and named Pilot/QA witnesses. This file is an
execution protocol, not a fabricated test result.

Execute every row on at least one representative supported Android phone and iPhone. Record
platform, build ID/digest, device make/model/OS, camera, battery health, network profile, operator,
witness, location, time, evidence link, result, defect, and retest for every row.

| Condition         | Required exercise                                   | Acceptance                                               |
| ----------------- | --------------------------------------------------- | -------------------------------------------------------- |
| Direct sunlight   | Valid/invalid/damaged QR at working distance        | Outcome and reason readable; no unsafe allow             |
| Low light         | Repeat with screen and printed QR                   | Usable cue or explicit retry                             |
| Glare/rotation    | Angles and all device orientations                  | Rotation safe; no clipped action                         |
| Damaged QR        | Increasing occlusion/crease                         | Decode valid only within tolerance; otherwise safe retry |
| Weak network      | 250 ms RTT, loss, disconnect/reconnect              | Online/offline state explicit; no ambiguous allow        |
| Offline           | Approved and unapproved scopes; expiry/revocation   | Only signed scoped bundle works; stale/high risk deny    |
| Throughput        | Queue of representative visitors                    | Meet approved OD-001 device journey target               |
| Low-spec hardware | Minimum supported managed device                    | No crash, unsafe stale state, or data leakage            |
| Battery/thermal   | Low battery and sustained scan                      | Warning/action visible; controlled degradation           |
| Gloves/touch      | Primary/secondary actions                           | 44px targets and no accidental confirmation              |
| Noise             | Quiet/loud environment                              | Visual and haptic cues preserve meaning                  |
| Sound/haptics     | Disabled and enabled                                | Non-audio cue always available                           |
| Update            | Approved update, failed update, rollback protection | Signature verified; safe recovery                        |
| Shift handoff     | Old/new operator and device handoff                 | Old authority ends; new authority revalidated            |
| Mode isolation    | User-only, Staff-only, and dual-role accounts       | Staff mode hidden unless every context check passes      |
| Install/link      | Cold install, app link, sign-out/resume             | Governed link resumes safely without token disclosure    |

Offline enablement remains disabled until all offline rows pass and Security plus Pilot Owner sign
the result.
