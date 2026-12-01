---
stage: design
bolt: 004-weighing-station
unit: 004-weighing-station
created: 2026-10-29T10:06:00Z
status: approved
validation: checkpoint-design
approved_at: 2026-10-29T10:09:00Z
workbook_steps: [22, 23, 24, 25]
overshoot_option: B
design_amendments:
  - tare-near-zero-only
  - session-snapshot-required
  - operator-and-progress-on-api
---

# Technical Design: 004-weighing-station

## Architecture Pattern

**Hexagonal (ports & adapters) + thin application services**, aligned with existing Express Dummy adapters (bolts 001–003).

- **Domain** holds session aggregate, tolerance/confirm/progression/overshoot policies — no HTTP, no React.
- **Application** use-cases orchestrate ports + repositories.
- **Infrastructure** adapts OrgaTEX/Scale/Scanner Dummy clients and JSON+memory persistence.
- **Presentation** for this bolt: Express session/weighing HTTP API (UI screens remain bolt 006).

Rationale: matches already-shipped adapter boundaries; keeps FR math testable without UI; avoids coupling to Dummy HTTP shapes inside domain.

---

## Layer Structure

```text
┌─────────────────────────────┐
│  Presentation (HTTP API)    │  /api/sessions… (bolt 004)
│  (UI later: bolt 006)       │
├─────────────────────────────┤
│  Application use-cases      │  StartSession, SelectScale,
│                             │  EvaluateWeight, AttemptTare,
│                             │  ConfirmWeighing, QuitAttempt
├─────────────────────────────┤
│  Domain                     │  WeighingSession aggregate,
│                             │  Tolerance / Confirm /
│                             │  Progression / Overshoot(B) /
│                             │  TareGuard policies
├─────────────────────────────┤
│  Infrastructure             │  OrgaTex/Scale/Scanner adapters,
│                             │  SessionStore, WeighingRecordStore
└─────────────────────────────┘
```

---

## Domain rules locked for Design (from approved Model + Option B)

1. Three result states only: `underweight` | `within_range` | `overweight` from **min / target / max** (recipe data).  
2. `WeighingRecord` **must** include `weighingResult` (status) plus FR-13 fields.  
3. Confirm only when `within_range`.  
4. Overweight: surplus UI + **compensation disabled** messaging; Confirm off; recovery = remove surplus until in range.  
5. **TareGuard (amended):** re-tare allowed **only when net weight is near zero** (empty container / container swap). Otherwise reject with a clear message — prevents hiding **overshoot and underweight** by resetting net.  
6. Quit → component **unconfirmed** (no record, no progression).  
7. Supervisor OOT exception: **unresolved / out of scope** — no endpoints, no flags to enable it.  
8. **Session snapshot REQUIRED** (gitignored runtime JSON) so mid-batch refresh restores current component, progress, and completed records (NFR-04, FR-22).  
9. **Operator identity** on session start and on every `WeighingRecord` (FR-19).  
10. **Progress view** on session/evaluation APIs: each component `completed` | `current` | `outstanding`.  

---

## API Design (application HTTP surface)

Base: existing Express app; new router under `/api/sessions` (names may be refined at Implement without changing rules).

1. **POST `/api/sessions`** — Start session  
   - Request: `{ batchId, operator }` (**operator required**, FR-19); optional `scan` for batch verify via ScannerPort  
   - Response: **full session snapshot** including `operator`, batch context, `progress: { completed[], current, outstanding[] }` (or per-component progress states), current tolerance band, selected scale if resolved  
   - Persists session snapshot immediately  
   - Errors: OrgaTEX 404/503 mapped; missing operator → 400; session not created on failure  

2. **GET `/api/sessions/:sessionId`** — Load **required** session snapshot (refresh/resume)  
   - Restores current component, progress states, and links/ids for completed weighing records  

3. **POST `/api/sessions/:sessionId/select-scale`** — Pass current target+unit to ScalePort  
   - Response: `{ scaleId, label, class, target, unit }`  

4. **GET `/api/sessions/:sessionId/evaluation`** — Poll/evaluate  
   - Internally reads ScalePort weight; returns `{ net, unit, resultState, remaining, surplus?, confirmEnabled, tareAllowed, compensationEnabled: false, messages[], progress }`  
   - `tareAllowed` true only when net is **near zero** (configured epsilon)  
   - `compensationEnabled` always `false` (Option B)  

5. **POST `/api/sessions/:sessionId/tare`** — Attempt tare  
   - If net **not near zero**: **409** `TARE_BLOCKED_NOT_EMPTY` (clear message); ScalePort.tare **not** invoked  
   - Else: call ScalePort.tare; return updated evaluation  

6. **POST `/api/sessions/:sessionId/confirm`** — Confirm current component  
   - Allowed only if `within_range`; else **409** `CONFIRM_REJECTED`  
   - Persists `WeighingRecord` including **`operator`** and **`weighingResult`**; advances progression; **updates session snapshot**  

7. **POST `/api/sessions/:sessionId/quit-attempt`** — Quit  
   - Leaves component unconfirmed; clears attempt UI state; no record; no progress advance; snapshot updated  

**Out of bolt 004 API scope:** consumption write-back, ticket print (bolt 005), full HMI (006).

---

## Application use-cases

1. `StartWeighingSession` — OrgaTexPort getBatch+getRecipe → build aggregate  
2. `SelectScaleForCurrentComponent` — ScalePort.selectScale({target,unit})  
3. `EvaluateCurrentWeight` — ScalePort.getWeight → ToleranceEvaluationPolicy → OvershootPolicy B flags  
4. `AttemptTare` — TareGuard (near-zero only) then ScalePort.tare  
5. `ConfirmCurrentWeighing` — ConfirmPolicy → WeighingRecordRepository (with operator + weighingResult) → ProgressionPolicy → **SessionSnapshotRepository.save**  
6. `QuitCurrentAttempt` — no weighing record; component stays non-completed; snapshot updated  
7. `LoadSession` — SessionSnapshotRepository required for refresh (FR-22 / NFR-04)  

---

## Data Persistence

JSON + in-memory (approved stack), **both** runtime files gitignored.

1. **`data/weighing-records.json`** (runtime, gitignored) — **required**  
   - Array of WeighingRecord:  
     `id, sessionId, batchId, componentId, code, name, actualWeight, unit, weighingResult, operator, lot, container, tare, scaleId, target, min, max, timestamp`  

2. **`data/sessions.json`** (runtime, gitignored) — **required** (not optional)  
   - Session snapshots: `sessionId, batchId, operator, component progress (completed/current/outstanding), currentComponentId, selectedScaleId, status, updatedAt`  
   - Must be sufficient to restore mid-batch after process/UI refresh together with weighing-records  

Design note: decimal/string or integer scaled grams for compares preferred over raw IEEE for tolerance boundaries (NFR arithmetic theme); Design mandates **deterministic compare** at stored precision (e.g. fixed 3 dp for g, 4 dp for kg) documented in Implement.  
**Near-zero epsilon** for TareGuard: configurable training default (e.g. ≤ 0.05 g on precision display unit, or scale-class-specific); document exact constant at Implement.

---

## Integration points (ports → existing Dummy)

1. **OrgaTexPort** → bolt 001 Dummy OrgaTEX (batch/recipe)  
2. **ScalePort** → bolt 002 (select/weight/tare); simulator `over` mode used in tests  
3. **ScannerPort** → bolt 003 optional at session start (`kind: batch`)  
4. Printer / consumption — **not** wired in 004  

---

## Security Design

1. **Authentication** — Lab-simple operator string on session (FR-19); no real IdP in training.  
2. **Authorization** — No supervisor override path (unresolved / out of scope).  
3. **Validation** — All commands validate session id + state transitions server-side.  
4. **Integrity** — Confirm path ignores client-supplied resultState; server re-evaluates from scale reading + band.  

---

## NFR Implementation

1. **NFR-01 demonstrability** — Session API usable via curl before UI.  
2. **NFR-03 arithmetic** — Tolerance compares at agreed fixed precision.  
3. **NFR-04 durability** — Records survive process reload from JSON.  
4. **Poll feel** — Evaluation endpoint suitable for ≤500 ms UI poll (UI interval in 006).  
5. **Failure surfacing** — Port errors → non-success HTTP; no fake within_range.  

---

## Error Handling

1. `SESSION_NOT_FOUND` — 404  
2. `ORGATEX_*` — map from port (404/503)  
3. `SCALE_*` — map from port (404/503)  
4. `TARE_BLOCKED_NOT_EMPTY` — 409 when net not near zero (tare guard)  
5. `CONFIRM_REJECTED` — 409 when not within_range  
6. `PROGRESSION_LOCKED` — 409 if acting on non-current/completed line  
7. `OPERATOR_REQUIRED` — 400 on session start without operator  

---

## UI contracts (for bolt 006; not built now)

Evaluation / session payload drives:

- Status: underweight / within_range / overweight  
- Progress rail: completed / current / outstanding  
- Operator identity visible from session  
- Confirm enabled iff within_range  
- Tare control disabled when `tareAllowed === false` (not near zero)  
- Panel: compensation disabled (Option B) when overweight  
- Quit available; does not complete component  

---

## Design amendments (2026-10-29T10:09:00Z)

Recorded on APPROVE DESIGN: near-zero-only tare; required session snapshot; operator + progress on API surface.

---

## Test plan mapping (Design → later Test)

1. STEP 22 — domain table 93.4–94.6 + API evaluation flags  
2. STEP 23 — confirm advances; completed locked  
3. STEP 24 — overweight; tare blocked; quit unconfirmed; compensationEnabled false; no recalc  
4. STEP 25 — confirm persist includes `weighingResult`; reload JSON  

---

## Checkpoint — Approve Technical Design

Review:

1. Does hexagonal layering + session API fit bolts 001–003?  
2. Do Option B tare/quit/compensation-disabled rules appear in API/domain design?  
3. Is supervisor exception correctly omitted?  
4. Is persistence sufficient for FR-13/22?  

Reply **APPROVE DESIGN** to continue (ADR optional, then Implement). **Do not implement yet.**
