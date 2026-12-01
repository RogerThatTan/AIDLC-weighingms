---
stage: model
bolt: 004-weighing-station
unit: 004-weighing-station
created: 2026-10-29T10:03:00Z
status: approved
validation: checkpoint-model
approved_at: 2026-10-29T10:06:00Z
workbook_steps: [22, 23, 24, 25]
overshoot_decision: B
overshoot_notes:
  - compensation-disabled-panel
  - recover-by-removing-surplus
  - tare-blocked-when-over-max
  - quit-leaves-unconfirmed
  - supervisor-exception-out-of-scope
---

# Static Model: 004-weighing-station

## Scope of this bolt

Workbook mapping for **this** DDD bolt:

- STEP 22 — Tolerance / result states  
- STEP 23 — Component progression  
- STEP 24 — Overshoot (decision gate — **not decided in Model**)  
- STEP 25 — Confirmation + persist  

Stories **001–006** only. Stories 007–009 (batch complete/write-back, ticket assemble/print, surface FR-20 in domain orchestration) belong to bolt **005** and are out of Model detail here (ports may be noted as future).

**Constraint (DDD Model stage):** documentation only — no source implementation in this stage.

---

## 1. Domain concepts, entities, value objects, and rules

### Ubiquitous Language

- **Weighing session**: In-progress weighing of one batch’s recipe at the station  
- **Current component**: The only component that may be weighed/confirmed now  
- **Completed / outstanding**: Progress classifications for non-current components  
- **Target**: Recipe aim quantity (distinct from limits)  
- **Min / max**: Acceptable band bounds for confirmation  
- **Result state**: `underweight` | `within_range` | `overweight`  
- **Confirm**: Operator action that persists a within-range weighing and completes the current component  
- **Overshoot / overweight**: Live net weight above max; normal Confirm forbidden  
- **Surplus**: Display quantity how far above target and/or max (educational); **not** an approved compensation engine  
- **Recovery**: Training actions that clear an invalid weighing path without confirming OOT (e.g. Re-tare, Quit component/session) — exact set tied to approved overshoot option  

### Entities

- **WeighingSession** (aggregate root)  
  - Properties: `sessionId`, `batchId`, batch context (order, machine, shade), `operator`, recipe lines with progress, `selectedScaleId`, timestamps  
  - Rules: one current component at a time; cannot complete batch while any line incomplete; session start requires successful batch+recipe load  

- **RecipeComponentLine** (entity inside session)  
  - Properties: identity (id/code/name), order, target/min/max/unit, lot, container, tare (from recipe), progress state, optional confirmed record ref  
  - Rules: only `current` may confirm; `completed` locked; progress advances in recipe order after successful confirm  

- **WeighingRecord** (entity; persisted)  
  - Properties: actualWeight, weighingResult/status, operator, component, lot, container, tare, scale, timestamp, batchId, target, min, max, unit, sessionId  
  - Rules: normal flow only creates records with `within_range`; OOT confirm rejected  

### Value Objects

- **MassQuantity**: `{ value, unit }` with g/kg awareness for remaining/surplus display  
- **ToleranceBand**: `{ min, target, max, unit }` — min ≤ target ≤ max; sourced from recipe data (not UI hard-code)  
- **WeighingResultState**: enum underweight / within_range / overweight  
- **ComponentProgressState**: enum completed / current / outstanding  
- **ScaleSelectionHint**: `{ target, unit }` passed to scale port (caller-supplied)  
- **OperatorIdentity**: lab-simple id/name for session  
- **SurplusReading** (optional display VO): e.g. excess vs target and/or vs max — **display only** until a compensation rule is approved  

### Aggregates

- **WeighingSession**  
  - Members: RecipeComponentLine[], optional pending live evaluation, WeighingRecord ids created in session  
  - Invariants:  
    1. Exactly one `current` while session active and incomplete  
    2. Confirm allowed iff current line’s live result is `within_range` **and** approved overshoot/exception policy does not grant otherwise (default: no exception)  
    3. Confirm persists record then marks line completed and activates next outstanding  
    4. Completed lines cannot return to current via normal flow  
    5. No automatic remaining-component target recalculation unless/until STEP 24 option explicitly enables it  

### Domain services / policies

- **ToleranceEvaluationPolicy**: classify `actual` vs ToleranceBand → WeighingResultState; compute remaining vs target (FR-10/11/12)  
- **ConfirmPolicy**: allow/deny confirm; reject underweight/overweight under normal flow (FR-13/14)  
- **ScaleSelectionCoordinator**: build ScaleSelectionHint from current line; invoke scale port (FR-08)  
- **ProgressionPolicy**: advance completed→next current (FR-15)  
- **OvershootPolicy (Option B — approved)**: overweight → surplus display + explicit compensation-disabled; Confirm off; recovery by removing surplus until within range; no auto recalc  
- **TareGuard (approved)**: allow tare only when net is near zero; otherwise reject — prevents hiding overshoot or underweight  
- **QuitAttempt**: leaves component unconfirmed; no WeighingRecord  

### Domain events (proposed)

- `SessionStarted`  
- `ScaleSelected`  
- `ResultStateChanged`  
- `WeighingConfirmed`  
- `ComponentCompleted`  
- `OverweightDetected`  
- `ConfirmRejected`  

### Repository / port interfaces (domain-facing)

- **WeighingSessionRepository**: save/load session  
- **WeighingRecordRepository**: append/list/get; durable JSON + memory (FR-22)  
- Integration **ports** (interfaces only — see §3)  

### Known rules already approved (not overshoot compensation)

| Topic | Known |
|-------|--------|
| Tolerance table (Yellow RGB seed) | 93.4 under; 93.5–94.5 within; 94.6 over; Confirm only within |
| Progression | Blue→Red→Yellow→Sulphate→Soda; complete only after valid confirm |
| Confirm payload | actual, status, operator, component, lot, container, tare, scale, timestamp, batch, target, min, max |
| Overweight | Distinct state; normal Confirm disabled; **no auto recipe recalculation** unless explicitly approved |
| Authorised OOT exception | **Unresolved** — not modelled as enabled |

---

## 2. Requirements and stories covered

### Stories (bolt 004)

1. `001-select-batch-start-session` — FR-02, FR-05, FR-06, FR-19  
2. `002-pass-target-to-scale-selection` — FR-08, FR-10  
3. `003-track-component-progress-states` — FR-15  
4. `004-evaluate-result-states` — FR-10, FR-11, FR-12  
5. `005-confirm-and-persist-weighing` — FR-13, FR-22  
6. `006-handle-overweight-block` — FR-14  

### Workbook

- STEP 22 ↔ FR-12 + story 004  
- STEP 23 ↔ FR-15 + story 003  
- STEP 24 ↔ FR-14 + story 006 (**decision required**)  
- STEP 25 ↔ FR-13 + story 005  

### Explicitly deferred to bolt 005

- FR-16/17/18 orchestration stories 007–008  
- FR-20 surfacing story 009 (domain may still emit failures from ports used in 004)

---

## 3. Dummy APIs / adapters — interfaces only

Domain depends on **ports**, not concrete Dummy classes:

1. **OrgaTexPort** — `getBatch(batchId)`, `getRecipe(batchId)` (session start). Maps later to Dummy OrgaTEX HTTP/adapter from bolt 001.  
2. **ScalePort** — `selectScale({target,unit})`, `getWeight(scaleId)`, `tare(scaleId)`. Maps to bolt 002. Domain never embeds recipe into scale selection beyond target+unit.  
3. **ScannerPort** (optional in 004 start path) — `verify({kind, expectedCode, scannedCode})` if batch/material scan is used at session boundaries; concrete Dummy from bolt 003.  
4. **PrinterPort / ConsumptionPort** — **not required** for stories 001–006 (bolt 005).  

Persistence for weighing records/session is a **repository** implementation detail (Design stage), not OrgaTEX.

---

## 4. How this will be tested (planned; Test stage later)

1. **Domain table tests (STEP 22)**: Yellow RGB band 93.4 / 93.5 / 94.0 / 94.5 / 94.6 → under/within×3/over + confirm enablement.  
2. **Progression state machine (STEP 23)**: confirm advances rail; completed locked; cannot complete batch early.  
3. **Overshoot (STEP 24)**: after rule choice — overweight ⇒ confirm false; assert **no** automatic recalculation unless Option that enables it is chosen.  
4. **Confirm persist (STEP 25)**: within_range persist fields; OOT reject; reload from JSON.  
5. **Integration with ports**: session start uses OrgaTexPort; scale selection passes target+unit only; scale failures surface without fake success.  

Evidence filenames from workbook (produced in later Implement/Test, not now):  
`STEP-22-tolerance-tests.txt`, progression demo, `STEP-24-overshoot-*`, `STEP-25-confirmation.png` / transaction JSON.

---

## STEP 24 — Overshoot decision (recorded)

**Selected: Option B** (see `evidence/STEP-24-overshoot/STEP-24-overshoot-decision.md`).

- Compensation disabled panel; Confirm blocked when overweight.  
- Recovery: remove surplus until within range → Confirm enables.  
- Re-tare blocked when net > max (cannot hide overshoot).  
- Quit → component unconfirmed.  
- Supervisor authorised exception: unresolved, out of scope.  

Model approved 2026-10-29T10:06:00Z.
