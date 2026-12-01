---
stage: implement
bolt: 002-scale-integration
unit: 002-scale-integration
created: 2026-10-29T09:43:00Z
status: approved
validation: checkpoint-implement
approved_at: 2026-10-29T09:45:00Z
workbook: STEP-16
---

# Implementation Walkthrough: 002-scale-integration

## Summary

Dummy Scale integration is wired into the existing Express app: config-driven precision/floor inventory, pure selection from caller-supplied target+unit, live weight polling, tare, and training simulator modes. No OrgaTEX client is used on the scale path.

## Structure Overview

- Scale device boundary lives under `server/adapters/scale/` with a Dummy implementation.
- Selection rule is a pure service (`selectScale`) so unit tests need no HTTP or OrgaTEX.
- HTTP surface is `server/routes/scales.ts`, mounted beside batch routes in `createApp`.
- Training scale inventory and `precisionMaxKg` come from `data/scale-config.json`.

## Completed Work

- [x] `data/scale-config.json` — precision/floor scales + `precisionMaxKg` default 3
- [x] `server/adapters/scale/types.ts` — DTOs and scale error types
- [x] `server/adapters/scale/ScaleAdapter.ts` — adapter interface
- [x] `server/adapters/scale/DummyScaleAdapter.ts` — Dummy devices, weight state, simulator
- [x] `server/services/selectScale.ts` — g/kg normalisation + lab boundary rule
- [x] `server/routes/scales.ts` — list/status/weight/tare/select/simulator + error mapping
- [x] `server/config.ts` — scale config path + `SCALE_FORCE_UNAVAILABLE`
- [x] `server/app.ts` — mounts scale router and error handler
- [x] `scripts/smoke-scales.mjs` — optional local API smoke helper (not the Test stage suite)

## Key Decisions

- **Caller-supplied select only**: `POST /api/scales/select` takes `{ target, unit }`; never reads recipe/batch.
- **Lab boundary**: `targetKg <= precisionMaxKg` → precision (exact 3 kg → precision).
- **Simulator on poll**: `rise` advances on each `GET .../weight`; `below`/`within`/`over` snap using supplied range context.
- **Display units**: precision reports `g`, floor reports `kg`, matching training prototype.

## Deviations from Plan

- Added `precisionMaxKg` on `GET /api/scales` response so callers can display the threshold without hard-coding.
- Kept a small `scripts/smoke-scales.mjs` helper for manual verification; Vitest suite remains Test stage.

## Dependencies Added

- None beyond existing Express/Vitest stack from bolt 001.

## Developer Notes

- Force Dummy Scale down: `SCALE_FORCE_UNAVAILABLE=true`.
- Yellow RGB demo range for simulator: `{ min: 93.5, target: 94, max: 94.5, unit: "g" }` on `precision`.
- Do not start Test stage until Implement is approved.
