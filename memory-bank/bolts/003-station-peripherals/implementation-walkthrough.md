---
stage: implement
bolt: 003-station-peripherals
unit: 003-station-peripherals
created: 2026-10-29T09:52:00Z
status: approved
validation: checkpoint-implement
approved_at: 2026-10-29T09:53:00Z
workbook: STEP-16
plan_notes_applied:
  - required-training-status-helpers
  - batch-and-material-scan
  - ticket-validation-preview
  - gitignore-tickets-json
---

# Implementation Walkthrough: 003-station-peripherals

## Summary

Dummy Scanner and Dummy Printer are mounted on the existing Express app. Scanner verify covers both batch (FR-02) and material (FR-04) kinds with match/mismatch. Printer accepts a caller-supplied ticket DTO, validates it, returns id + print status + renderable preview, and persists to a gitignored runtime file. Training-status helpers force READY / FAULT / UNAVAILABLE on both devices.

## Structure Overview

- Scanner boundary under `server/adapters/scanner/` with verify + training status.
- Printer boundary under `server/adapters/printer/` with validation/preview helpers and Dummy print.
- Ticket persistence via `TicketStore` → `data/tickets.json` (gitignored).
- Committed training fixture at `data/ticket-fixture.json` (not written by the printer at runtime).

## Completed Work

- [x] `data/ticket-fixture.json` — prototype-aligned B-24187 ticket DTO
- [x] `server/adapters/scanner/types.ts` — batch/material verify DTOs + errors
- [x] `server/adapters/scanner/ScannerAdapter.ts` — interface
- [x] `server/adapters/scanner/DummyScannerAdapter.ts` — verify + training status
- [x] `server/adapters/printer/types.ts` — ticket DTOs + errors
- [x] `server/adapters/printer/PrinterAdapter.ts` — interface
- [x] `server/adapters/printer/validateTicket.ts` — payload validation + preview render
- [x] `server/adapters/printer/DummyPrinterAdapter.ts` — print + training status
- [x] `server/storage/ticketStore.ts` — memory + JSON persistence
- [x] `server/routes/scanner.ts` — status, training-status, verify
- [x] `server/routes/tickets.ts` — printer status/training-status, POST/GET tickets
- [x] `server/config.ts` — tickets path + scanner/printer force flags
- [x] `server/app.ts` — mounts peripheral routers + error handlers
- [x] `.gitignore` — `data/tickets.json`
- [x] `scripts/smoke-peripherals.mjs` — manual smoke helper

## Key Decisions

- **Scan kinds**: `POST /api/scanner/verify` requires `kind: "batch" | "material"` so FR-02 batch barcode and FR-04 material code share one endpoint.
- **Mismatch**: HTTP 409 `SCANNER_MISMATCH` (not silent 200).
- **Ticket contract**: required fields batchId/order/machine/shade/date/operator/barcode + non-empty components with name/target/actual/unit; invalid → 400.
- **Response**: `ticketId`, `printStatus`, `preview` (title/lines/barcode) plus full ticket record.
- **No weighing domain**: printer never imports OrgaTEX/scale/weighing session modules.

## Deviations from Plan

- Training-status helpers are **required** routes (not optional), per approval notes.
- Batch scan handled in the same verify API via `kind: "batch"` (explicit FR-02 support).

## Dependencies Added

- None beyond existing stack.

## Developer Notes

- Force via env: `SCANNER_FORCE_UNAVAILABLE` / `PRINTER_FORCE_UNAVAILABLE`, or POST training-status.
- Fixture path: `data/ticket-fixture.json`.
- Do not start Test stage until Implement approved.
