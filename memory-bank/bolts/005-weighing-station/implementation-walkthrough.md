---
stage: implement
bolt: 005-weighing-station
unit: 004-weighing-station
created: 2026-10-29T10:28:00Z
status: approved
validation: checkpoint-implement
approved_at: 2026-10-29T10:31:00Z
workbook_steps: [26, 27]
completion_ordering: A
---

# Implementation Walkthrough: 005-weighing-station

## Summary

Batch completion, OrgaTEX write-back, ticket print, and summary APIs are implemented on Ordering A with explicit write-back/print states, idempotent retries, and durable summary on the session snapshot. Full automated suite for stories 007–009 is deferred to the Test stage; Implement smoke + prior 56/56 green.

## Structure Overview

- Domain: `summary.ts`, completion fields on `WeighingSession`, new domain errors  
- Ports: `OrgaTexPort.postConsumption`, `PrinterPort`  
- Application: `completeBatch`, `retryWriteback`, `printTicket`, `getSummary`  
- HTTP: `POST …/complete`, `…/writeback`, `…/print`, `GET …/summary`  
- Infra: Dummy ports + consumption store idempotency by `idempotencyKey`

## Completed Work

- [x] Session completion fields + `markComponentCompleted` keeps `status: active` until WB succeeds  
- [x] `buildBatchSummary` from WeighingRecords (FR-21)  
- [x] Complete → write-back only; print blocked until `writeBackStatus === succeeded`  
- [x] Idempotent WB (session short-circuit + store `findByIdempotencyKey`)  
- [x] Idempotent print (return existing `ticketId`)  
- [x] Failure states: `WRITEBACK_FAILED` / `PRINT_FAILED` / `BATCH_INCOMPLETE` / `WRITEBACK_REQUIRED`  
- [x] Smoke: `scripts/smoke-complete.mjs` → STEP-26/27 JSON evidence  
- [x] Prior suite still **56/56**

## Key Decisions

- `consumptionIdempotencyKey` defaults to `sessionId`  
- Complete does not print (Ordering A); client calls `/print` after CONFIRMED  
- Cached `summary` on session; rebuildable on GET  

## Evidence (Implement)

| File | Content |
|------|---------|
| `evidence/STEP-26-orgatex-writeback/STEP-26-request.json` | POST complete |
| `evidence/STEP-26-orgatex-writeback/STEP-26-response.json` | CONFIRMED + consumptionId |
| `evidence/STEP-26-orgatex-writeback/STEP-26-data.json` | Stored consumption (1 record) |
| `evidence/STEP-27-ticket/STEP-27-printer-api.json` | Print response |
| `evidence/STEP-27-ticket/STEP-27-ticket.json` | Preview |
| `evidence/BOLT-005/BOLT-005-implement.png` | Checkpoint card |

UI `STEP-26-ui.png` deferred to bolt 006.

## Developer Notes

```text
npx tsx scripts/smoke-complete.mjs
```

Reply **APPROVE IMPLEMENT** to proceed to Test. **Do not start Test until approved.**
