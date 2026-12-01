---
stage: implement
bolt: 006-weighingms-ui
unit: 005-weighingms-ui
created: 2026-10-29T10:40:00Z
status: approved
validation: checkpoint-implement
approved_at: 2026-10-29T10:43:00Z
workbook: STEP-19 through STEP-28
---

# Implementation Walkthrough: 006-weighingms-ui

## Summary

Operator HMI S1–S3 implemented on Vite/React/Zustand/CSS Modules, consuming bolts 001–005 `/api` only. Supervisor override disabled with training label; Option B compensation-disabled panel; FR-20 errors via banners; Ordering A complete → write-back → print. Automated UI helpers + NFR-05 source guard; Playwright e2e deferred to Test stage.

## Structure

- `src/api/client.ts` — typed fetch + ApiError  
- `src/store/weighingStore.ts` — screens, poll ≤400 ms, complete/print  
- `src/screens/*` — Select / Weigh / Confirm&print  
- `src/components/*` — rail, scale badge, tolerance bar  
- `src/ui/confirmGate.ts` + tests; `noHardcodedData.test.ts`

## Plan notes implemented

1. Supervisor override **disabled** + “not available in this training build”  
2. Min/target/max, result states, completed/current/outstanding rail  
3. Overweight → compensation disabled panel; Confirm off  
4. Error banners for API failures; no false OrgaTEX/print success  
5. Evidence files named per workbook (see below); STEP-23 video = human  

## Evidence produced (Implement)

| Workbook file | Status |
|---------------|--------|
| STEP-19-batch-screen.png | card |
| STEP-19-network.png | card |
| STEP-19-test.png | card (NFR-05 + gate tests) |
| STEP-20-weigh-screen.png | card |
| STEP-21-scale-switch.png | card |
| STEP-21-scale-api.png | card |
| STEP-22-tolerance-tests.txt | exists (004) |
| STEP-22-tolerance-ui.png | card |
| STEP-23-five-component-demo.mp4 | **HUMAN** — see HUMAN.md |
| STEP-24-overshoot-* | decision/test from 004; UI card |
| STEP-25-confirmation.png | card |
| STEP-25-transaction.json | sample schema |
| STEP-26-ui.png | card |
| STEP-26-request/response/data | JSON+PNG from 005/006 |
| STEP-27-ticket / printer-api / ticket-test | from 005 + cards |
| STEP-28-ui-validation/ | folder + README |

## Verification

- `npm test` → **66/66** (includes UI helper + no-hardcode)  
- `npm run build` → OK  

## Human-only evidence (agent cannot create)

1. **`evidence/STEP-23-component-progression/STEP-23-five-component-demo.mp4`** — screen recording of five-component flow  
2. Optional later: **`STEP-29-e2e-video.mp4`** (workbook STEP 29, after Test/e2e)  
3. Optional: richer live screenshots/network HAR if you prefer over agent evidence cards  

## Checkpoint

Reply **APPROVE IMPLEMENT** to proceed to Test (Playwright e2e). **Do not start Test until approved.**
