---
stage: test
bolt: 006-weighingms-ui
unit: 005-weighingms-ui
created: 2026-10-29T10:50:00Z
status: approved
validation: checkpoint-test
approved_at: 2026-10-29T10:52:00Z
command_unit: npm test
result_unit: 66/66 passed
command_e2e: npx playwright test
result_e2e: 1/1 passed
---

# Test Report: 006-weighingms-ui

## Test Summary

| Suite | Passed | Failed | Notes |
|-------|--------|--------|-------|
| Unit / API (Vitest) | 66 | 0 | Includes UI confirmGate + noHardcodedData |
| Playwright e2e | 1 | 0 | B-24187 Select→Weigh×5→CONFIRMED→print |
| **Total** | **67** | **0** | |

## E2E coverage

`e2e/weighing-happy-path.spec.ts`

- S1: operator + B-24187 → start session  
- S2: training **Within** simulator ×5 → Confirm each  
- Complete batch → OrgaTEX CONFIRMED  
- Print → ticket preview  

## Training controls (where in the UI)

1. **Footer strip** on every screen: `data-testid="training-panel"` — amber **“Training controls (DEV / VITE_TRAINING)”**  
   - **Weight simulator:** Below / Within / Over (enabled on Weigh when a band is loaded)  
   - **Fault injection:** Scale FAULT/READY · Printer FAULT/READY · Scanner FAULT/READY  
   - **OrgaTEX fault:** use batch `B-FAIL-WRITEBACK` on S1, or API env `ORGATEX_FORCE_WRITEBACK_FAILURE=true`  
2. **Weigh screen** also shows a compact **Lab simulator (training)** row (`data-testid="lab-sim"`) with the same Below/Within/Over actions when training UI is enabled.

Visible when Vite runs in DEV (`npm run dev`) or `VITE_TRAINING=true`.

## Acceptance

| Story | Status |
|-------|--------|
| 001 Select batch | ✅ e2e |
| 002 Weigh live + confirm gate | ✅ e2e + unit |
| 003 Rail / scale badge | ✅ (exercised in e2e flow) |
| 004 Confirm & print | ✅ e2e |
| 005 No hard-coded data | ✅ unit guard |

## Issues Found

None.

## Ready for bolt completion

- [x] Unit/API green  
- [x] Playwright happy path green  
- [x] Human **APPROVE TESTS**
