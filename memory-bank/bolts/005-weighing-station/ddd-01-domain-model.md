---
stage: model
bolt: 005-weighing-station
unit: 004-weighing-station
created: 2026-10-29T10:18:00Z
status: approved
validation: checkpoint-model
approved_at: 2026-10-29T10:20:00Z
workbook_steps: [26, 27]
inherits_from_bolt: 004-weighing-station
completion_ordering: A
model_amendments:
  - ordering-A-complete-writeback-print
  - writeback-print-explicit-states
  - idempotent-retries
  - summary-survives-refresh
  - step-26-27-evidence-tracked
---

# Static Model: 005-weighing-station

## Scope of this bolt

Workbook mapping for **this** DDD bolt:

- STEP 26 — OrgaTEX consumption write-back on batch complete  
- STEP 27 — Ticket payload assembly + Dummy Printer  

Stories **007–009** only (completion of unit `004-weighing-station`).

| Story | Training FRs | Intent |
|-------|--------------|--------|
| `007-complete-batch-summary-and-writeback` | FR-16, FR-17, FR-21 | Gate complete; summary DTO; POST consumption via 001 |
| `008-assemble-ticket-payload-and-print` | FR-18, FR-21 | Build payload from session records; call 003 `POST /api/tickets` |
| `009-surface-integration-failures` | FR-20 | Orchestrate safe errors for OrgaTEX/scale/scanner/printer paths used here (and reinforce 004 surfaces) |

**Inherits from bolt 004 (approved):** WeighingSession aggregate, Confirm/Progression/Overshoot Option B, TareGuard, JSON session+record repos, OrgaTexPort (read), ScalePort, ScannerPort.

**Constraint (DDD Model stage):** documentation only — no source implementation in this stage.

**Out of scope:** React HMI (bolt 006 / workbook STEP 19–21, 28); authorised OOT exception; surplus compensation engine; reprint UX polish beyond Dummy printer reprint capability already in 003.

---

## 1. Domain concepts, entities, value objects, and rules

### Ubiquitous Language (additions)

- **Batch complete**: Operator action allowed only when every recipe line is `completed`  
- **Batch summary**: Per-component required (target/min/max), actual, final weighingResult, operator attribution  
- **Consumption posting**: Outbound write of confirmed actuals to OrgaTEX Dummy for the batch  
- **Ticket payload**: Fully formed print request owned by weighing domain; printer never loads session/recipe  
- **Write-back success**: Only after adapter acknowledges; local records remain if write-back fails  
- **Integration failure**: Adapter/domain fault surfaced as explicit error code/message — never silent success  

### Entities (extensions)

- **WeighingSession** (existing aggregate root)  
  - New lifecycle: `status: completed` after successful complete-batch use-case (summary built; consumption posted; optional print).  
  - Rules:  
    1. `completeBatch` blocked while any component not `completed`  
    2. After complete, no further confirm/tare/progress on that session  
    3. Local WeighingRecords already exist from 004 confirms; complete does not invent actuals  

- **BatchCompletion** (domain result / entity snapshot)  
  - Properties: `sessionId`, `batchId`, `operator`, `completedAt`, `summaryLines[]`, `consumptionId?`, `ticketId?`  
  - Rules: summary lines 1:1 with recipe components; each line has required + actual + final status  

- **ConsumptionDraft** (value built then handed to port)  
  - Maps WeighingRecords → OrgaTEX consumption lines (`componentId`, `code`, `actualWeight`, `unit`, lot/container/tare/result)  

- **TicketDraft** (value built then handed to port)  
  - Maps session batch context + records → `TicketPayload` (batchId, order, machine, shade, date, operator, barcode, components target/actual/unit, `allWithinTolerance`)  

### Value Objects

- **SummaryLine**: `{ componentId, code, name, target, min, max, unit, actual, weighingResult, lot, container }`  
- **IntegrationFault**: `{ code, message, boundary: 'orgatex'|'scale'|'scanner'|'printer'|'domain' }` — API maps to HTTP without inventing success  

### Aggregates / invariants (additions)

1. Complete Batch iff **zero** outstanding/current incomplete lines (all `completed`).  
2. ConsumptionDraft components count = recipe line count = confirmed records for session.  
3. TicketDraft actuals come **only** from WeighingRecords (no hard-coded demo numbers in domain).  
4. PrinterPort receives TicketDraft only — no reverse query into session store from 003.  
5. Failed consumption → session **not** marked OrgaTEX-confirmed; do not claim write-back success; local records retained (FR-20 / system-context).  
6. Failed print → ticket not marked printed; complete may still have posted consumption depending on Design ordering (decision recorded in Design if sequence matters).  

### Domain services / policies

- **BatchCompletionGate**: allow/deny complete based on progression  
- **BatchSummaryBuilder**: assemble SummaryLine[] from session + records (FR-21)  
- **ConsumptionAssembler**: session+records → ConsumptionDraft (FR-17)  
- **TicketAssembler**: session+records → TicketDraft matching 003 `TicketPayload` (FR-18 clarification)  
- **IntegrationFailurePolicy**: map port errors to IntegrationFault; suppress success flags (FR-20)  

### Domain events (proposed)

- `BatchCompleteRequested` / `BatchCompleteBlocked`  
- `BatchSummaryBuilt`  
- `ConsumptionPosted` / `ConsumptionPostFailed`  
- `TicketAssembled` / `TicketPrinted` / `TicketPrintFailed`  
- `IntegrationFaultSurfaced`  

### Repository / port interfaces (domain-facing)

**Existing (004):** SessionRepository, WeighingRecordRepository, OrgaTexPort (getBatch/getRecipe), ScalePort, ScannerPort  

**New for 005:**

1. **OrgaTexPort** — extend with `postConsumption(draft: ConsumptionDraft): Promise<{ consumptionId: string }>`  
   - Maps to Dummy `POST /api/batches/:batchId/consumption` (bolt 001).  
2. **PrinterPort** — `printTicket(payload: TicketDraft): Promise<{ ticketId: string; preview: … }>`  
   - Maps to Dummy printer / `POST /api/tickets` (bolt 003). **003 does not depend on 004.**  

---

## 2. Requirements and stories covered

### Stories (bolt 005)

1. `007-complete-batch-summary-and-writeback` — FR-16, FR-17, FR-21 · STEP 26  
2. `008-assemble-ticket-payload-and-print` — FR-18, FR-21 · STEP 27  
3. `009-surface-integration-failures` — FR-20 · failure matrix across complete/print (+ reinforce existing 004 paths)  

### Workbook

- STEP 26 ↔ complete when 5/5 → POST consumption → Dummy OrgaTEX CONFIRMED  
- STEP 27 ↔ Generate Ticket → Dummy Printer → preview/print  

### Explicitly deferred to bolt 006

- S3 Confirm & print UI, STEP-26/27 UI screenshots from React HMI, STEP 28 visual validation, Playwright e2e (STEP 29)  

---

## 3. Dummy APIs / adapters — interfaces only

| Port method | Existing Dummy | Notes |
|-------------|----------------|-------|
| `OrgaTexPort.postConsumption` | 001 routes + `DummyOrgaTexAdapter` + `ConsumptionStore` | Training failures: `B-FAIL-WRITEBACK`, force flag |
| `PrinterPort.printTicket` | 003 `DummyPrinterAdapter` + ticket validation | FAULT / UNAVAILABLE / incomplete payload already tested |
| Scale/Scanner | 002/003 | Failure surfacing for actions still reachable mid-session; complete path primarily OrgaTEX+Printer |

Domain **assembles** payloads; adapters remain thin. No circular import: weighing → ports ← infra wrapping 001/003.

---

## 4. How this will be tested (planned; Test stage later)

1. **Incomplete block**: 4/5 confirmed → complete → blocked (domain + API).  
2. **Happy path STEP 26**: confirm all 5 (simulator within) → complete → summary fields → consumption persisted / re-readable.  
3. **Write-back failure**: `B-FAIL-WRITEBACK` or force flag → error surfaced; no success; local records kept.  
4. **Ticket STEP 27**: after complete (or as complete sub-step) → payload fields match fixture shape from session actuals → printer returns preview; isolation: tickets routes still do not import weighing stores.  
5. **FR-20 matrix**: OrgaTEX down on complete; printer unavailable on print; scale fault on evaluate (regression); scanner mismatch if used — each suppresses false success.  

Evidence (Implement/Test later): `STEP-26-*`, `STEP-27-*` (API/data first; UI screens in 006).

---

## APPROVE MODEL — recorded decisions (2026-10-29T10:20:00Z)

**Ordering A (locked):** complete batch → write-back to OrgaTEX → print ticket (workbook STEP 26 then STEP 27).

### Rules amended into Model

1. **Explicit write-back / print states**  
   - Write-back `failed` or `pending` → **no ticket printed**; retry write-back allowed.  
   - Print `failed` **after** successful write-back → batch stays written to OrgaTEX; **only print** is retried.  

2. **Idempotent retries**  
   - Retried write-back or print must **never** create a duplicate consumption record.  
   - Enforce via session state flags and/or an idempotency key on the consumption posting (Design specifies mechanism).  

3. **Completed-batch summary durability (FR-21, FR-22)**  
   - Summary (required / actual / final status per component) is built from **session weighing records**.  
   - Summary (and completion/write-back/print state) **survives refresh** via required session snapshot + records JSON.  

4. **Workbook evidence tracking**  
   - **STEP 26:** UI “Written to OrgaTEX CONFIRMED” (bolt 006 UI shot; API proof in 005), request, response, stored data → `STEP-26-ui.png`, `STEP-26-request.png`, `STEP-26-response.png`, `STEP-26-data.png` (API/data evidence owned by 005 Implement/Test; UI may be placeholder/curl until 006).  
   - **STEP 27:** ticket, printer API, ticket test → `STEP-27-ticket.png`, `STEP-27-printer-api.png`, `STEP-27-ticket-test.png`.  

---

## Ready for Design

- [x] Stories 007–009 scoped  
- [x] Ports for consumption + printer defined  
- [x] Completion gate + summary + FR-20 rules stated  
- [x] Ordering A + state/idempotency/summary/evidence rules recorded  
- [x] No implementation in this stage  
- [x] Human **APPROVE MODEL**
