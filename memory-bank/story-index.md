---
intent: 001-assisted-dyestuff-weighing-station
updated: 2026-10-29T08:52:00Z
status: confirmed
---

# Story Index — WeighingMS

| Unit | Story ID | Title | Priority | Requirements |
|------|----------|-------|----------|--------------|
| 001-orgatex-integration | 001-list-batch-queue | List batch queue | must | FR-01 |
| 001-orgatex-integration | 002-get-batch-and-recipe | Get batch detail and recipe | must | FR-03 |
| 001-orgatex-integration | 003-post-consumption-writeback | Post consumption write-back | must | FR-17 |
| 002-scale-integration | 001-list-scales-and-status | List scales and status | must | FR-09 |
| 002-scale-integration | 002-select-scale-from-caller-inputs | Select scale from caller inputs | must | FR-08 |
| 002-scale-integration | 003-poll-live-weight | Poll live weight | must | FR-09 |
| 002-scale-integration | 004-tare-scale | Tare scale | must | FR-07 |
| 002-scale-integration | 005-weight-simulator-modes | Weight simulator modes | must | FR-09 |
| 003-station-peripherals | 001-verify-material-scan | Verify material scan | must | FR-04 |
| 003-station-peripherals | 002-print-ticket-from-supplied-payload | Print ticket from supplied payload | must | FR-18 |
| 003-station-peripherals | 003-peripheral-failure-responses | Peripheral failure responses | should | FR-20 |
| 004-weighing-station | 001-select-batch-start-session | Select batch and start session | must | FR-02,05,06,19 |
| 004-weighing-station | 002-pass-target-to-scale-selection | Pass target to scale selection | must | FR-08,10 |
| 004-weighing-station | 003-track-component-progress-states | Track completed/current/outstanding | must | FR-15 |
| 004-weighing-station | 004-evaluate-result-states | Evaluate result states | must | FR-10,11,12 |
| 004-weighing-station | 005-confirm-and-persist-weighing | Confirm and persist weighing | must | FR-13,22 |
| 004-weighing-station | 006-handle-overweight-block | Handle overweight block | must | FR-14 |
| 004-weighing-station | 007-complete-batch-summary-and-writeback | Complete batch summary and write-back | must | FR-16,17,21 |
| 004-weighing-station | 008-assemble-ticket-payload-and-print | Assemble ticket payload and print | must | FR-18,21 |
| 004-weighing-station | 009-surface-integration-failures | Surface integration failures | must | FR-20 |
| 005-weighingms-ui | 001-select-batch-screen | Select batch screen | must | FR-01,02,NFR-05 |
| 005-weighingms-ui | 002-weigh-screen-live-tolerance | Weigh screen live + tolerance | must | FR-07,09–14,NFR-02,05 |
| 005-weighingms-ui | 003-component-rail-and-scale-badge | Component rail and scale badge | must | FR-08,15,NFR-05 |
| 005-weighingms-ui | 004-confirm-print-screen | Confirm and print screen | must | FR-16–18,21,NFR-05 |
| 005-weighingms-ui | 005-no-hardcoded-scenario-data | No hard-coded scenario data in UI | must | NFR-05,FR-01,08,12 |

**Total:** 25 stories (24 must, 1 should)

Collectively cover prototype S1/S2/S3, Dummy APIs, tolerance demo, scale switch, write-back, ticket, failures.
