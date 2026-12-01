---
stage: test
bolt: 002-scale-integration
unit: 002-scale-integration
created: 2026-10-29T09:46:00Z
status: approved
validation: checkpoint-test
approved_at: 2026-10-29T09:48:00Z
command: npm test
workbook: STEP-16
---

# Test Report: 002-scale-integration

## Summary

- **Tests**: 27/27 passed (8 OrgaTEX + 8 selectScale unit + 11 scales API)
- **Coverage**: not measured; acceptance-focused
- **Runner**: Vitest (`npm test`)
- **Duration**: ~1.1s

## Gaps found before testing (fixed, not skipped)

1. **FR-20 status readability** — `getStatus` previously threw when scale was FAULT/UNAVAILABLE, so callers could not observe fault state. Fixed to return status while weight/tare/simulator still 503.
2. **Training offline control** — added `POST /api/scales/:id/training-status` + `setTrainingStatus` so offline/fault can be simulated and listed/status reflect it.

## Test Files

- [x] `server/batches.api.test.ts` — Dummy OrgaTEX (regression, 8)
- [x] `server/services/selectScale.test.ts` — boundaries + g/kg + config-driven threshold (8)
- [x] `server/scales.api.test.ts` — list/status/weight/tare/select/simulator/FR-20 (11)

## Acceptance Criteria Validation

### Stories 001–005

- ✅ List precision + floor with status  
- ✅ Select via caller target+unit; no OrgaTEX  
- ✅ Boundaries: 2.999 / 3.000 → precision; 3.001 → floor; 94 g & 3000 g normalised  
- ✅ Live weight with explicit `unit` (`g` precision, `kg` floor)  
- ✅ Tare resets net  
- ✅ Simulator rise / below / within / over on **both** scales  

### Extra required coverage

- ✅ `precisionMaxKg` read from `data/scale-config.json`; alt config file changes selection  
- ✅ FR-20 offline/fault → status reflects UNAVAILABLE/FAULT; weight returns `SCALE_UNAVAILABLE` (503)  

## Issues Found

None remaining after FR-20 status fix.

## Notes

- Global `forceUnavailable` also covered (503 on list).  
- Full UI Confirm-disabled behaviour for FR-20 remains bolt 004/006.
