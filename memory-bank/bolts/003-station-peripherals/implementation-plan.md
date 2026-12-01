---
stage: plan
bolt: 003-station-peripherals
unit: 003-station-peripherals
created: 2026-10-29T09:48:00Z
status: approved
validation: checkpoint-5
approved_at: 2026-10-29T09:50:00Z
workbook: STEP-16
approval_notes:
  - required-training-status-helpers
  - batch-and-material-scan
  - ticket-validation-preview
  - gitignore-tickets-json
---

# Implementation Plan: 003-station-peripherals

## Objective

Deliver **Dummy Scanner** and **Dummy Printer** device boundaries on the existing Express scaffold: material-code verify (match/mismatch), ticket print/preview from a **caller-supplied** payload (`POST /api/tickets`), and clear peripheral failure responses (FR-20).

**Do not implement in this stage.** Plan only.

**Hard constraints**
- No dependency on weighing-station domain (004/005): printer does not load weighing JSON or session state.
- Ticket body is fully supplied by the caller (004 will assemble later).
- Extends bolt 001 scaffold; does not recreate monorepo.
- No OrgaTEX / scale changes required for this bolt.

---

## 1. What will change?

- Express gains scanner verify and printer ticket routes behind `ScannerAdapter` / `PrinterAdapter` + Dummy implementations.
- Training fixture(s) for a complete ticket DTO (prototype-aligned fields) live in dedicated data, used by tests and optional smoke — not hard-coded in route handlers.
- Training flags (or training-status endpoints) force scanner/printer unavailable for FR-20 demos.
- Vitest coverage for match/mismatch, ticket success, printer/scanner failures, and architectural isolation from weighing domain.
- **Out of scope:** UI scan/print screens (006), ticket legal layout (Q18 unresolved), weighing confirm rules, scale/OrgaTEX.

---

## 2. Which files will be created/modified?

### Create

| Path | Purpose |
|------|---------|
| `data/ticket-fixture.json` | Complete training ticket DTO (batch/order/machine/shade/date/operator/components tgt–act/barcode) |
| `server/adapters/scanner/types.ts` | Scan verify DTOs + errors |
| `server/adapters/scanner/ScannerAdapter.ts` | Interface |
| `server/adapters/scanner/DummyScannerAdapter.ts` | Match/mismatch + unavailable |
| `server/adapters/printer/types.ts` | Ticket DTOs + errors |
| `server/adapters/printer/PrinterAdapter.ts` | Interface |
| `server/adapters/printer/DummyPrinterAdapter.ts` | Accept payload, store/return preview; failure mode |
| `server/storage/ticketStore.ts` | Optional memory + JSON append for inspectable prints (`data/tickets.json`, gitignored) |
| `server/routes/scanner.ts` | Verify endpoint |
| `server/routes/tickets.ts` | `POST /api/tickets` (+ optional list/get for inspect) |
| `server/scanner.api.test.ts` / `server/tickets.api.test.ts` | Vitest (Test stage) |

### Modify

| Path | Purpose |
|------|---------|
| `server/app.ts` | Mount scanner + ticket routers; error handlers |
| `server/config.ts` | Paths + `SCANNER_FORCE_UNAVAILABLE` / `PRINTER_FORCE_UNAVAILABLE` |
| `.gitignore` | Ignore `data/tickets.json` if persistence used |
| `memory-bank/bolts/003-station-peripherals/bolt.md` | Stage tracking after approvals |

**Not created:** weighing domain services, UI components, OrgaTEX/scale routes.

---

## 3. Which requirements and stories are being implemented?

### Stories

| Story | Title |
|-------|-------|
| `001-verify-material-scan` | Verify scanned material vs expected code |
| `002-print-ticket-from-supplied-payload` | Print/preview ticket from caller DTO |
| `003-peripheral-failure-responses` | Scanner/printer unavailable errors |

### Requirements

| ID | Coverage |
|----|----------|
| **FR-04** | Dummy Scanner verify against expected component code; mismatch → error |
| **FR-18** | `POST /api/tickets` with prototype-aligned fields; previewable response |
| **FR-20** (partial) | Scanner/printer failure paths (scale already in bolt 002) |

---

## 4. Which APIs are involved?

Training contracts (workbook STEP 16 Dummy Scanner / Printer):

| Method | Path | Purpose |
|--------|------|---------|
| `POST` | `/api/scanner/verify` | Body `{ expectedCode, scannedCode }` (or equivalent) → match success / mismatch error |
| `POST` | `/api/tickets` | Body = full ticket DTO → 200 + previewable ticket record |

Optional training helpers (same pattern as scale):

| Method | Path | Purpose |
|--------|------|---------|
| `POST` | `/api/scanner/training-status` | Force READY / UNAVAILABLE |
| `POST` | `/api/printer/training-status` | Force READY / UNAVAILABLE |
| `GET` | `/api/tickets` or `/:id` | Inspect last printed ticket(s) for demos/tests |

**Ticket payload (minimum fields from FR-18 / prototype):**  
`batchId`, `order`, `machine`, `shade`, `date`, `operator`, `components[]` with target/actual (and preferably code/name/unit), `barcode` (or printable barcode value).

**Failure:** scanner/printer unavailable → non-success (e.g. 503); mismatch → non-success (e.g. 409/422); never silent 200 on failure.

**Isolation:** adapters/routes must not import weighing-station or OrgaTEX modules.

---

## 5. How will this be tested?

| Layer | What | Tool |
|-------|------|------|
| Scanner | expected `DYE-4471` + matching scan → success; mismatch → error | Vitest + supertest |
| Printer | POST fixture ticket → 200; response echo/preview includes required fields | Vitest |
| Failures | Forced scanner/printer down → error on verify/print | Vitest |
| Isolation | Routes/adapters do not import `004` / weighing session stores | Grep/architectural assert in test or walkthrough + simple import guard test |
| Regression | Existing OrgaTEX + scale suites remain green | `npm test` |

Acceptance snapshot:

- [ ] Match verify succeeds for DYE-4471  
- [ ] Mismatch returns clear error (no silent ok)  
- [ ] `POST /api/tickets` with full fixture → 200 previewable ticket  
- [ ] Printer does not read weighing JSON / does not call 004  
- [ ] Scanner down → verify error; printer down → ticket error  
- [ ] Full suite including prior bolts still passes  

---

## Technical approach (high level)

1. Define ticket + verify DTOs and Dummy adapters.  
2. Mount thin Express routes; persist tickets optionally under gitignored `data/tickets.json`.  
3. Seed `data/ticket-fixture.json` from prototype (B-24187 / SO-9931 / JET-04 / Teal 4C / component lines).  
4. Wire training unavailable flags mirroring scale FR-20 pattern.  
5. Add Vitest in Test stage; keep Implement free of full suite if preferred, but code must be testable.

---

## Checkpoint 5 — Approve the Bolt Plan

Review questions:

1. Does this plan implement stories 001–003 (verify, print, failures)?  
2. Does it respect architecture (adapters, caller-supplied ticket, no 004 dependency)?  
3. Does it use the agreed Dummy Scanner/Printer APIs?  
4. Does it preserve UI/UX path (API only; HMI later)?  
5. Can it be tested as above?

When satisfied, reply: **APPROVE PLAN**  
**Do not start Implement until approved.**
