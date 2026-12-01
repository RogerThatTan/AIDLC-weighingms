---
stage: design
bolt: 005-weighing-station
unit: 004-weighing-station
created: 2026-10-29T10:20:00Z
status: approved
validation: checkpoint-design
approved_at: 2026-10-29T10:23:00Z
workbook_steps: [26, 27]
completion_ordering: A
inherits_from_bolt: 004-weighing-station
design_notes:
  - writeback-print-state-machine
  - idempotent-consumption-key
  - summary-from-records-refresh
  - step-26-27-evidence
---

# Technical Design: 005-weighing-station

## Architecture Pattern

Extends bolt **004** hexagonal stack — same Domain / Application / Infrastructure / HTTP presentation. No React in this bolt (006).

- **Domain:** completion gate, summary builder, consumption/ticket assemblers, write-back/print state machine, idempotency rules, IntegrationFailurePolicy.
- **Application:** `CompleteBatch`, `RetryWriteback`, `PrintTicket` / `RetryPrint`, `GetBatchSummary`.
- **Infrastructure:** extend `OrgaTexPort` + add `PrinterPort` adapters wrapping existing 001/003 Dummy services (no 003→004 dependency).
- **Presentation:** extend `/api/sessions*` only.

---

## Layer Structure

```text
┌─────────────────────────────┐
│  HTTP /api/sessions…        │  + complete / writeback-retry / print / summary
├─────────────────────────────┤
│  Application                │  CompleteBatch → Writeback → (then) Print
├─────────────────────────────┤
│  Domain                     │  Gate, Summary, Assemblers, CompletionState
├─────────────────────────────┤
│  Infra ports                │  OrgaTexPort.postConsumption, PrinterPort.printTicket
│                             │  Session + WeighingRecord repos (004)
└─────────────────────────────┘
```

---

## Domain rules locked (approved Model + Ordering A)

### Ordering A

```text
all components completed
        ↓
  CompleteBatch (gate)
        ↓
  Build summary (FR-21) from WeighingRecords
        ↓
  POST consumption (FR-17)  →  writeBackStatus
        ↓ (only if write-back succeeded)
  Assemble TicketDraft (FR-18) → PrinterPort
        ↓
  printStatus
```

Operator may invoke **print** as a separate step after successful write-back (STEP 26 then 27). A single `CompleteBatch` use-case **must** perform write-back first and **must not** print if write-back is not `succeeded`.

### Explicit completion sub-states (on WeighingSession snapshot)

| Field | Values | Meaning |
|-------|--------|---------|
| `status` | `active` \| `completed` \| `abandoned` | `completed` only after gate passes **and** write-back reaches `succeeded` (local weighing done + OrgaTEX accepted). If gate passes but write-back fails, keep `active` **or** use `status: active` + `writeBackStatus: failed` with `completionReady: true` — Design choice: **`completionReady: true`**, `status` remains `active` until write-back succeeds, then `status: completed`. |
| `writeBackStatus` | `not_started` \| `pending` \| `succeeded` \| `failed` | Explicit; UI/API never claim OrgaTEX CONFIRMED unless `succeeded`. |
| `printStatus` | `not_started` \| `pending` \| `succeeded` \| `failed` | Print allowed only when `writeBackStatus === succeeded`. |
| `consumptionId` | string \| null | Set on first successful write-back; used for idempotency. |
| `consumptionIdempotencyKey` | string | Stable per session (e.g. `sessionId` or `sessionId:consumption`); passed to adapter / stored on session before first POST. |
| `ticketId` | string \| null | Set on successful print; reprint may create new ticket id in 003 store but must not re-POST consumption. |

**Rule 1 — failure behaviour**

- `writeBackStatus` ∈ {`pending`, `failed`} → **do not print**; expose retry write-back endpoint; FR-20 no false success.
- `writeBackStatus === succeeded` and `printStatus === failed` → batch **stays written**; retry **print only**.

**Rule 2 — idempotent retries**

- Before calling `OrgaTexPort.postConsumption`, if `writeBackStatus === succeeded` and `consumptionId` set → return existing summary/consumption **without** a second POST.
- If `failed`/`pending`, retry uses the **same** `consumptionIdempotencyKey`. Adapter/store behaviour: if a consumption record already exists for that key/batch+session, return existing id (Dummy may key off `sessionId` in payload or server-side session flag — Implement must ensure **zero duplicate lines** in `consumption.json` for one session).
- Print retry: if `printStatus === succeeded` and `ticketId` set → return existing ticket/preview; else call PrinterPort again. Print retry **never** calls consumption.

**Rule 3 — summary durability (FR-21, FR-22)**

- `BatchSummaryBuilder` reads **only** `WeighingRecord`s + session recipe lines (required = target/min/max; actual + final status from records).
- Persist summary snapshot on session (`summary` field) at complete/write-back time **and** rebuildable on `GET` from records if missing.
- Session + records JSON (004) already required; extend session snapshot with write-back/print fields + optional cached summary so refresh restores STEP 26/27 state.

**Rule 4 — workbook evidence (Implement/Test + later UI)**

| Step | Evidence files | 005 owns | 006 owns |
|------|----------------|----------|----------|
| 26 | `STEP-26-request.png`, `STEP-26-response.png`, `STEP-26-data.png` | API curl + stored consumption | — |
| 26 | `STEP-26-ui.png` | Optional API-status stand-in text evidence if needed | Real HMI “Written to OrgaTEX CONFIRMED” |
| 27 | `STEP-27-printer-api.png`, `STEP-27-ticket-test.png` | API + automated test | — |
| 27 | `STEP-27-ticket.png` | Preview payload/ASCII from printer response acceptable | Full S3 UI |

---

## API Design

Extend sessions router (names fixed here for Design approval):

1. **POST `/api/sessions/:sessionId/complete`**  
   - Gate: all components `completed`; else **409** `BATCH_INCOMPLETE`.  
   - Builds summary; sets `completionReady`; runs write-back once (idempotent).  
   - On write-back success: `status: completed`, `writeBackStatus: succeeded`, `consumptionId`.  
   - On write-back failure: `writeBackStatus: failed`; **409/503** with FR-20 error; **no print**.  
   - Response: `{ session, summary, writeBackStatus, consumptionId?, orgatexConfirmed: boolean }`.  
   - Does **not** print (Ordering A separation).

2. **POST `/api/sessions/:sessionId/writeback`** (retry)  
   - Allowed when `completionReady` and `writeBackStatus !== succeeded`.  
   - Idempotent as above.  
   - Same response shape as complete regarding write-back fields.

3. **POST `/api/sessions/:sessionId/print`**  
   - Allowed only if `writeBackStatus === succeeded`; else **409** `WRITEBACK_REQUIRED`.  
   - Assembles TicketDraft from session + records; PrinterPort.  
   - Success → `printStatus: succeeded`, `ticketId`, `preview`.  
   - Failure → `printStatus: failed`; FR-20 error; consumption unchanged.  
   - Idempotent if already succeeded.

4. **GET `/api/sessions/:sessionId/summary`**  
   - Returns completed-batch summary (rebuild from records). Available once all components confirmed (even before write-back) for UI preview; after write-back includes `writeBackStatus` / `orgatexConfirmed`.

5. **GET `/api/sessions/:sessionId`** (existing)  
   - Extended to return `writeBackStatus`, `printStatus`, `consumptionId`, `ticketId`, `summary?`, `orgatexConfirmed`.

**Out of scope:** React screens; changing 001/003 public contracts except consuming them; supervisor override.

---

## Application use-cases

1. `CompleteBatch` — Gate → SummaryBuilder → ensure idempotency key → postConsumption → update snapshot  
2. `RetryWriteback` — same write-back path without re-checking incomplete if already `completionReady`  
3. `PrintBatchTicket` — require write-back succeeded → TicketAssembler → PrinterPort → snapshot  
4. `RetryPrint` — alias of Print with idempotent short-circuit  
5. `GetBatchSummary` — SummaryBuilder (+ persisted fields)  

---

## Port extensions

```ts
// OrgaTexPort (extend)
postConsumption(input: {
  batchId: string;
  idempotencyKey: string;
  operator: string;
  completedAt: string;
  components: ConsumptionLine[];
}): Promise<{ consumptionId: string }>;

// PrinterPort (new)
printTicket(payload: TicketPayload): Promise<{
  ticketId: string;
  printStatus: 'printed';
  preview: TicketPreview;
}>;
```

Infra: `DummyOrgaTexPort` delegates to existing adapter/store; Implement ensures idempotencyKey dedupe. `DummyPrinterPort` wraps `DummyPrinterAdapter.printTicket`.

---

## Data Persistence

- Continue `data/sessions.json` + `data/weighing-records.json` (gitignored).  
- Session snapshot **new fields:** `completionReady`, `writeBackStatus`, `printStatus`, `consumptionIdempotencyKey`, `consumptionId`, `ticketId`, `summary?`, `completedAt?`.  
- Consumption still in `data/consumption.json` (001); tickets in `data/tickets.json` (003).  
- Deduping: prefer session flags as source of truth; optionally store `idempotencyKey` on consumption record if adapter extended — Design allows either if tests prove no duplicates.

---

## Error Handling (additions)

| Code | HTTP | When |
|------|------|------|
| `BATCH_INCOMPLETE` | 409 | Complete with outstanding components |
| `WRITEBACK_REQUIRED` | 409 | Print before successful write-back |
| `WRITEBACK_FAILED` / `ORGATEX_WRITEBACK_FAILED` | 503/409 | Adapter failure; `writeBackStatus: failed` |
| `WRITEBACK_ALREADY_DONE` | 200 | Idempotent success return (or silent success body) |
| `PRINT_FAILED` / `PRINTER_UNAVAILABLE` | 503 | Printer fault; `printStatus: failed` |
| Existing 004 codes | — | unchanged |

---

## Security / integrity

- Server builds consumption and ticket from **stored records**, not client-supplied actuals.  
- Client cannot set `writeBackStatus` / `orgatexConfirmed`.  
- Operator on consumption/ticket from session (FR-19).  

---

## NFR / FR-20

- No fake CONFIRMED or printed on adapter errors.  
- Incomplete batch never posts consumption.  
- Isolation test: tickets/batches modules still must not import weighing stores; weighing **calls** ports only.  

---

## ADR expectation (next stage after Design approval)

Likely **ADR-001 (005):** session write-back/print state machine + consumption idempotency key strategy. Design does not implement; ADR will lock the chosen store-level dedupe approach if needed.

---

## Test plan mapping

1. Incomplete → complete blocked.  
2. 5/5 → complete → consumption once → STEP 26 request/response/data.  
3. Force write-back fail → failed state → no print → retry succeeds once → still one consumption.  
4. Print fail after success write-back → retry print → consumption unchanged.  
5. Second complete/writeback/print → idempotent, no duplicate consumption.  
6. GET summary / session after reload → FR-21/22.  
7. FR-20 matrix: OrgaTEX/printer faults.  

---

## Checkpoint — Approve Technical Design

Review:

1. Ordering A + explicit states + print blocked until write-back succeeded?  
2. Idempotent retries without duplicate consumption?  
3. Summary from records + session fields survive refresh?  
4. STEP 26/27 evidence ownership clear?  

**APPROVE DESIGN** recorded 2026-10-29T10:23:00Z → ADR stage.
