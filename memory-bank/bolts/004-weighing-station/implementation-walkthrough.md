---
stage: implement
bolt: 004-weighing-station
unit: 004-weighing-station
created: 2026-10-29T10:14:00Z
status: approved
validation: checkpoint-implement
approved_at: 2026-10-29T10:15:00Z
workbook_steps: [22, 23, 24, 25]
overshoot_option: B
---

# Implementation Walkthrough: 004-weighing-station

## Summary

Weighing session domain and `/api/sessions*` application API are implemented behind hexagonal ports. Tolerance evaluation, Option B overshoot messaging, near-zero TareGuard, confirm persist with `weighingResult` + operator, required session snapshots, and progression (completed/current/outstanding) are in place. Full Vitest suite for this bolt is deferred to the Test stage.

## Structure Overview

- Domain policies and session aggregate under `server/weighing/domain/`
- Ports under `server/weighing/ports/`
- Dummy port adapters + JSON session/record stores under `server/weighing/infra/`
- `WeighingService` application use-cases under `server/weighing/app/`
- HTTP router `server/routes/sessions.ts` mounted from `server/app.ts`

## Completed Work

- [x] `server/weighing/domain/types.ts` — session/record/evaluation types; near-zero constant  
- [x] `server/weighing/domain/errors.ts` — domain error codes  
- [x] `server/weighing/domain/policies.ts` — tolerance, confirm, Option B messages, TareGuard  
- [x] `server/weighing/domain/session.ts` — create session, progress view, complete/advance  
- [x] `server/weighing/ports/ports.ts` — OrgaTex/Scale/Scanner + repositories  
- [x] `server/weighing/infra/DummyPorts.ts` — adapters over bolts 001–003  
- [x] `server/weighing/infra/JsonSessionStore.ts` — required `data/sessions.json`  
- [x] `server/weighing/infra/JsonWeighingRecordStore.ts` — `data/weighing-records.json`  
- [x] `server/weighing/app/WeighingService.ts` — start/load/select/evaluate/tare/confirm/quit  
- [x] `server/routes/sessions.ts` — REST surface + weighing error handler  
- [x] `server/app.ts` / `server/config.ts` — wiring + paths  
- [x] `.gitignore` — sessions + weighing-records (already)  
- [x] `scripts/smoke-weighing.mjs` — manual smoke helper  

## Key Decisions

- Auto-select scale on first evaluation if missing (convenience; still uses caller target+unit).  
- Confirm always re-evaluates from scale; client cannot force `within_range`.  
- `compensationEnabled` hard-coded `false` (ADR-001).  
- Tare blocked unless near zero (ADR-002).  

## Deviations from Plan

- None material; Test-stage automated suite not written yet (by stage rules).  

## Dependencies Added

- None beyond existing Express stack.  

## Developer Notes

- Manual smoke: start session B-24187 → select-scale → simulator within → confirm; tare while loaded → 409; overweight → confirm false + compensation disabled message.  
- Prior API suites still 39/39.  
- Do not start Test until Implement approved.  
