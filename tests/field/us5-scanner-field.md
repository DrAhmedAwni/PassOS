# US5 Scanner Field Test Protocol

**Scope**: Phase 7 scan capture and Access Decision presentation.  
**Execution boundary**: This protocol is implemented for emulator/component automation now.
Representative managed physical-device execution is consolidated under release task T232 and must
attach device/build/operator evidence before release.

| Scenario            | Setup                                                              | Pass criteria                                                                                    | Automated companion                     |
| ------------------- | ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------ | --------------------------------------- |
| Bright sunlight     | Maximum ambient brightness, screen/camera auto controls enabled    | QR acquisition remains possible; operator can invoke controlled retry without duplicate decision | `us5-scan.spec.ts` capture/retry states |
| Low light           | Pilot-minimum gate illumination                                    | Camera guidance is visible and unreadable input remains ERROR, never DENY/ALLOW                  | unreadable state                        |
| Glare               | Angled laminated and phone presentations                           | Reposition guidance; no repeated submissions inside debounce window                              | debounce test                           |
| Damaged QR          | Occluded, folded, low-resolution samples                           | Bounded capture failure with rescan action; raw pixels/presentation are not retained             | parsing test                            |
| Throughput          | Approved OD-001 50 decisions/s sustained and 100/s burst harness   | P95/P99 targets, zero duplicate committed reservations, and no cross-Tenant result               | concurrency/performance evidence        |
| Slow network        | 100/250ms RTT and 1% packet loss                                   | Evaluating changes to Slow at 2s; timeout by 5s; at most two controlled retries                  | state-machine and route limits          |
| Sound/noise         | Quiet and noisy gate profiles                                      | Each outcome uses distinct approved cue plus equivalent text/icon/shape                          | outcome table                           |
| Haptics/gloves      | Haptics on/off; gloved operation                                   | Equivalent semantic cue remains; primary target is operable and at least 44px                    | decision presentation                   |
| Arabic/RTL          | Arabic operator session, mixed references                          | Structural RTL with canonical outcome code unchanged                                             | bilingual presentation test             |
| Accessibility       | Large text, screen reader, reduced motion, color-vision simulation | No clipped critical meaning; outcome is never color-only; focus/announcement order is coherent   | semantic presentation test              |
| Old/low-spec device | Representative pilot minimum Android hardware                      | No indefinite camera/evaluation state, unsafe fallback, or memory-related outcome change         | release task T232                       |

Record device model, OS/app build, light/noise/network measurements, sample-set version, run time,
operator, failures, video/screenshots where permitted, and correlation IDs. Never capture a live
credential or visitor identity in field media.
