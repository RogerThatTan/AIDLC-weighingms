---
stage: implement
bolt: 001-orgatex-integration
unit: 001-orgatex-integration
created: 2026-10-29T09:20:00Z
status: pending-human-approval
validation: checkpoint-implement
plan_notes_applied:
  - dedicated-seed-file
  - recipe-component-fields
  - training-writeback-failure
  - gitignore-runtime-consumption
---

# Implementation Walkthrough: 001-orgatex-integration

## Summary

Project scaffolding is in place so Vite (React) and Express run together under `npm run dev` with `/api` proxied. Dummy OrgaTEX exposes batch queue, detail, recipe, and consumption write-back behind an adapter boundary, with seed data loaded from a dedicated JSON file.

## Structure Overview

- Frontend lives under `src/` as a minimal shell that probes the queue via the Vite proxy.
- Backend lives under `server/`: Express app factory, batch routes, OrgaTEX adapter + Dummy implementation, and a memory+JSON consumption store.
- Training seed is committed under `data/orgatex-seed.json`; runtime write-backs go to `data/consumption.json` (gitignored).

## Completed Work

- [x] `package.json` — scripts and approved stack dependencies
- [x] `.gitignore` — ignores `node_modules`, build output, and `data/consumption.json`
- [x] `tsconfig.json` / `tsconfig.app.json` / `tsconfig.node.json` / `tsconfig.server.json` — TypeScript project references
- [x] `vite.config.ts` — React plugin and `/api` → Express proxy
- [x] `vitest.config.ts` — unit/API test runner scaffold (tests not executed in this stage)
- [x] `playwright.config.ts` — e2e toolchain scaffold
- [x] `index.html` — Vite HTML entry
- [x] `src/main.tsx` — React mount
- [x] `src/App.tsx` — placeholder shell proving proxy to Dummy OrgaTEX
- [x] `src/styles.css` — minimal scaffold styling
- [x] `src/vite-env.d.ts` — Vite client types
- [x] `server/index.ts` — API process entry
- [x] `server/app.ts` — Express app composition
- [x] `server/config.ts` — ports, seed/consumption paths, training failure flags
- [x] `server/adapters/orgatex/types.ts` — DTOs and domain error types
- [x] `server/adapters/orgatex/OrgaTexAdapter.ts` — adapter interface
- [x] `server/adapters/orgatex/DummyOrgaTexAdapter.ts` — Dummy implementation + seed load + failure modes
- [x] `server/routes/batches.ts` — REST handlers and OrgaTEX error mapping
- [x] `server/storage/consumptionStore.ts` — in-memory + JSON persistence
- [x] `data/orgatex-seed.json` — dedicated batch/recipe seed (not in route code)
- [x] `data/.gitkeep` — keeps data directory in git
- [x] `e2e/.gitkeep` — Playwright directory placeholder

## Key Decisions

- **Root `server/` + `src/`**: keeps Express out of the Vite browser bundle.
- **Seed file only**: all training batch/recipe content comes from `data/orgatex-seed.json`.
- **Recipe fields**: each component includes code, target, unit, tolerance, min/max, lot, container, tare, order, and scale hint; dyes use `g`, auxiliaries use `kg`.
- **Training write-back failure**: global `ORGATEX_FORCE_WRITEBACK_FAILURE=true` and/or special batch `B-FAIL-WRITEBACK` (`forceWritebackFailure` in seed).
- **Unavailable path**: `ORGATEX_FORCE_UNAVAILABLE=true` returns non-success for read APIs (supports story failure AC).
- **Consumption durability**: append-only JSON under `data/consumption.json`, gitignored so the repo starts without runtime writes.

## Deviations from Plan

- Added training inspect route `GET /api/batches/:batchId/consumption` so write-backs are inspectable without opening the JSON file by hand.
- Included min/max alongside tolerance on components (requirements FR-12/FR-14 alignment) while still satisfying the approved plan note for tolerance + order.
- Vitest/Playwright configs are present; **API test suites are deferred to the Test stage** (per workbook / stage rules).

## Dependencies Added

- [x] `react` / `react-dom` — UI scaffold
- [x] `zustand` — approved client state lib (ready for later bolts)
- [x] `express` / `cors` — Dummy API
- [x] `concurrently` / `vite` / `tsx` / `typescript` — toolchain
- [x] `vitest` / `supertest` / `@playwright/test` — test toolchain (use in Test stage)

## Developer Notes

- Happy-path seed batch: `B-24187` (five Teal 4C components).
- Force write-back failure without env: `POST /api/batches/B-FAIL-WRITEBACK/consumption`.
- Force all write-backs to fail: set `ORGATEX_FORCE_WRITEBACK_FAILURE=true`.
- Force Dummy down for reads: set `ORGATEX_FORCE_UNAVAILABLE=true`.
- Do not start the Test stage until Implement is approved.
