# FINAL-EVIDENCE — WeighingMS (AI-DLC training)

**Intent:** `001-assisted-dyestuff-weighing-station`  
**Date:** 2026-10-29  
**Validation gate:** APPROVE FINAL VALIDATION (STEP 33)  
**Construction:** Bolts 001–006 complete · Vitest **66/66** · Playwright **1/1**  
**Dashboard:** SpecsMD Recent Completions **6 done** (`evidence/STEP-32-final-dashboard/STEP-32-final-dashboard.png`)

Evidence kinds are defined in [`evidence/EVIDENCE-CLASSIFICATION.md`](evidence/EVIDENCE-CLASSIFICATION.md).

---

## Workbook requirement matrix (STEP 34)

| Requirement | UI | API | Code | Test | Evidence | Result |
|-------------|----|-----|------|------|----------|--------|
| Batch queue | ✓ | ✓ | ✓ | ✓ | `evidence/STEP-19-batch-selection/`, `GET /api/batches`, SelectBatchScreen | **PASS** |
| Batch selection | ✓ | ✓ | ✓ | ✓ | `evidence/STEP-19-batch-selection/`, `GET /api/batches/B-24187`, session start | **PASS** |
| Recipe | ✓ | ✓ | ✓ | ✓ | `GET /api/batches/:id/recipe`, five-component rail / weigh screen | **PASS** |
| Scale selection | ✓ | ✓ | ✓ | ✓ | `evidence/STEP-21-scale-integration/`, precision ≤3 kg / floor >3 kg training rule | **PASS** |
| Live weight | ✓ | ✓ | ✓ | ✓ | `evidence/STEP-21-scale-integration/`, `GET /api/scales/:id/weight`, evaluation poll | **PASS** |
| Tolerance | ✓ | — | ✓ | ✓ | `evidence/STEP-22-tolerance/`, ToleranceBar / confirm gate | **PASS** |
| Lot tracking | ✓ | ✓ | ✓ | ✓ | Recipe/session fields on Weigh UI; confirm payload | **PASS** |
| Container/tare | ✓ | ✓ | ✓ | ✓ | Weigh screen + confirm record fields | **PASS** |
| Component progression | ✓ | ✓ | ✓ | ✓ | Blue→…→Soda Ash; Playwright happy path; `evidence/STEP-23-component-progression/` | **PASS** |
| Overshoot | ✓ | ✓ | ✓ | ✓ | `evidence/STEP-24-overshoot/`, Option B (detect+block, no auto-recalc) | **PASS** |
| OrgaTEX write-back | ✓ | ✓ | ✓ | ✓ | `evidence/STEP-26-orgatex-writeback/*.json`, POST consumption → CONFIRMED | **PASS** |
| Ticket | ✓ | ✓ | ✓ | ✓ | `evidence/STEP-27-ticket/*.json`, Dummy Printer + preview | **PASS** |

---

## PDF / training extras (FR-12, FR-21, FR-22)

| Item | Requirement | Evidence | Result |
|------|-------------|----------|--------|
| **Underweight** | FR-12: actual &lt; min → confirm disabled | `evidence/STEP-22-tolerance/STEP-22-tolerance-tests.txt` (93.4 g); domain policies + UI gate | **PASS** |
| **Within range** | FR-12: min…max → confirm enabled | Same log (93.5 / 94.0 / 94.5 g); ToleranceBar “within tolerance” | **PASS** |
| **Overweight** | FR-12/FR-14: actual &gt; max → confirm disabled + overshoot UI | Same log (94.6 g); `evidence/STEP-24-overshoot/` | **PASS** |
| **Completed-batch summary** | FR-21: each component required / actual / status | `ConfirmPrintScreen` summary table + `GET /api/sessions/:id/summary`; e2e reaches OrgaTEX CONFIRMED | **PASS** |
| **Review after refresh** | FR-22: records survive reload via JSON persistence | `completion.api.test.ts` reload path (`sessions.json` / `records.json`); summary after rehydrate | **PASS** |

---

## Traceability snapshot

| Layer | Location / proof |
|-------|------------------|
| Brief / prototype | `docs/brief.md`, `docs/customize-weighing-station.html` |
| Requirements | `memory-bank/intents/.../requirements.md` (FR-01…FR-22) |
| Bolts | `memory-bank/bolts/001`…`006` (`status: complete` → dashboard **completed**) |
| Dummy APIs | Express OrgaTEX / scales / scanner / printer |
| UI | React + Zustand; screens Select → Weigh → Confirm & print |
| Unit/API tests | `npm test` → 66 passed |
| E2E | `e2e/weighing-happy-path.spec.ts` → HTML report `evidence/STEP-29-e2e/` |
| Project status | `evidence/STEP-31-final-project-status/STEP-31-project-status.md` (BOM fix documented) |
| Final validation | `evidence/STEP-33-final-validation/STEP-33-FINAL-VALIDATION*` |

---

## Open (training-scoped, not blockers)

- Authorised OOT exception, FCI compensation engine, Q18 ticket legal layout — unresolved by design.
- Optional human videos `STEP-23-five-component-demo.mp4`, `STEP-29-e2e-video.mp4`.
- STEP-19–27 UI PNGs are mostly **rendered cards**; behavioural proof is tests + JSON + Playwright HTML + live STEP-32 dashboard.

## STEP 35 — Final demonstration

Live captures in [`evidence/STEP-35-final-demo/`](evidence/STEP-35-final-demo/README.md) (Parts 1–8). Playwright Part 8: **1 passed** (`part8-playwright.txt`).

## Verdict

**WeighingMS training product meets the STEP 34 evidence matrix and STEP 35 live demonstration pack.**
