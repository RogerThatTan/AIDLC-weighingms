---
stage: test
bolt: 003-station-peripherals
unit: 003-station-peripherals
created: 2026-10-29T09:54:00Z
status: approved
validation: checkpoint-test
approved_at: 2026-10-29T09:55:00Z
command: npm test
workbook: STEP-16
---

# Test Report: 003-station-peripherals

## Summary

- **Tests**: 39/39 passed (8 OrgaTEX + 8 selectScale + 11 scales + 6 scanner + 6 tickets/isolation)
- **Runner**: Vitest (`npm test`)
- **Duration**: ~1.4s

## Test Files

- [x] `server/scanner.api.test.ts` — material/batch verify, mismatch, validation, FR-20 training-status
- [x] `server/tickets.api.test.ts` — fixture print, 400 validation, printer FR-20, import isolation
- [x] Prior suites unchanged and green

## Acceptance Criteria Validation

### Story 001 / FR-04 (+ FR-02 batch)

- ✅ Material match DYE-4471 → 200  
- ✅ Material mismatch → 409 (no silent ok)  
- ✅ Batch match B-24187 → 200; mismatch → 409  

### Story 002 / FR-18

- ✅ Fixture POST → ticketId + printStatus `printed` + renderable preview  
- ✅ Incomplete payload → 400  
- ✅ Persist to ticket store path used in test  

### Story 003 / FR-20

- ✅ Scanner UNAVAILABLE/FAULT → verify 503; status reflects  
- ✅ Printer UNAVAILABLE/FAULT → print 503; status reflects  

### Isolation

- ✅ Scanner/printer modules have no imports of OrgaTEX, scale, or weighing-session stores  

## Issues Found

Isolation test initially matched the word “weighing” in a comment; tightened to **import-line** checks only. Suite then green.

## Notes

UI handling of FR-20 remains bolts 004/006.
