---
stage: plan
bolt: 002-scale-integration
unit: 002-scale-integration
created: 2026-10-29T09:28:00Z
status: approved
validation: checkpoint-5
approved_at: 2026-10-29T09:41:00Z
workbook: STEP-16
---

# Implementation Plan: 002-scale-integration

## Objective

Deliver the **Dummy Scale** device boundary on the existing Express scaffold: list/status, caller-supplied scale selection (`target` + `unit` + configurable `precisionMaxKg`), live weight polling, tare, and training simulator modes (gradual rise / below / within / over range).

**Do not implement in this stage.** Plan only.

**Hard constraints**
- No OrgaTEX / recipe client usage in this bolt.
- Threshold from config (not hard-coded in UI); lab rule: `targetKg <= precisionMaxKg` → precision, else floor (default threshold 3).
- Extends bolt 001 scaffold; does not recreate monorepo.

---

## 1. What will change?

- Express gains `/api/scales…` routes behind a `ScaleAdapter` + Dummy implementation.
- Shared config gains `precisionMaxKg` (and scale inventory metadata) in a dedicated data/config file.
- A training weight simulator drives polled net weights for the selected scale (capacity-aware for precision vs floor).
- Selection is an explicit API/service taking **caller-supplied** `{ target, unit }` — weighing-station (004) will call it later; 002 never fetches batch/recipe.
- Vitest API/unit coverage for selection boundary, weight, tare, simulator landings.
- **Out of scope:** scanner/printer, tolerance confirm domain, UI poll loop / HMI (006), OrgaTEX changes.

---

## 2. Which files will be created/modified?

### Create

| Path | Purpose |
|------|---------|
| `data/scale-config.json` | Scale inventory + `precisionMaxKg` (default 3); not buried in route handlers |
| `server/adapters/scale/types.ts` | Scale, status, WeightReading, selection + simulator DTOs/errors |
| `server/adapters/scale/ScaleAdapter.ts` | Adapter interface |
| `server/adapters/scale/DummyScaleAdapter.ts` | Dummy devices + simulator state |
| `server/services/selectScale.ts` | Pure selection: normalise g/kg → kg, apply lab boundary rule |
| `server/routes/scales.ts` | REST: list, status, weight, tare, select, simulator controls |
| `server/scales.api.test.ts` (or `server/adapters/scale/*.test.ts`) | Vitest coverage (written in Test stage; files may appear in Implement) |

### Modify

| Path | Purpose |
|------|---------|
| `server/app.ts` | Mount scales router; wire DummyScaleAdapter |
| `server/config.ts` | Paths / defaults for scale config |
| `memory-bank/bolts/002-scale-integration/bolt.md` | Stage tracking after approvals |

Optional (if needed for demo clarity only): document simulator endpoints in walkthrough — no React scale UI in this bolt.

---

## 3. Which requirements and stories are being implemented?

### Stories

| Story | Title |
|-------|-------|
| `001-list-scales-and-status` | List precision + floor with readiness |
| `002-select-scale-from-caller-inputs` | Select via caller target+unit + config threshold |
| `003-poll-live-weight` | GET live net weight |
| `004-tare-scale` | POST tare resets net path |
| `005-weight-simulator-modes` | Below / within / over (+ gradual rise) on selected scale |

### Requirements

| ID | Coverage |
|----|----------|
| **FR-07** | Tare via Dummy Scale |
| **FR-08** | Configurable selection; g/kg; exact 3 kg → precision |
| **FR-09** | Live weight polling API + simulator training support |
| **FR-12** (training support only) | Simulator can drive under / within / over for later UI demos |

---

## 4. Which APIs are involved?

Training Dummy Scale contracts (workbook STEP 16):

| Method | Path | Purpose |
|--------|------|---------|
| `GET` | `/api/scales` | List precision + floor with status |
| `GET` | `/api/scales/:scaleId/status` | Single-scale readiness |
| `GET` | `/api/scales/:scaleId/weight` | Current net weight + unit (poll target) |
| `POST` | `/api/scales/:scaleId/tare` | Tare; subsequent weight is net-zero path |

Additional training surfaces (needed by stories; not OrgaTEX):

| Method | Path | Purpose |
|--------|------|---------|
| `POST` | `/api/scales/select` | Body `{ target, unit }` → selected scaleId + label (uses config `precisionMaxKg`) |
| `POST` | `/api/scales/:scaleId/simulator` | Body sets mode: `idle` \| `rise` \| `below` \| `within` \| `over` + optional `{ min, target, max, unit }` range context |

**Failure:** unknown scaleId → 404; forced unavailable → non-success (e.g. 503), never silent empty 200.

**Not used:** any `/api/batches*` from selection path.

---

## 5. How will this be tested?

| Layer | What | Tool |
|-------|------|------|
| Unit | `selectScale`: 94 g → precision; 24 kg → floor; 3 kg exact → precision; no seed/OrgaTEX import | Vitest |
| API | List two scales; status; weight numeric; tare then weight ~0; unknown id 404 | Vitest + supertest |
| Simulator | With range context, `below` / `within` / `over` land in correct regions; rise moves toward target; precision vs floor capacity respected | Vitest |
| Isolation | Selection tests do not import OrgaTEX adapter/routes | Static/import assertion or architectural test |

Acceptance snapshot:

- [ ] `GET /api/scales` returns precision + floor with status  
- [ ] Selection respects `precisionMaxKg` (default 3) and g/kg normalisation  
- [ ] Exact 3.000 kg → precision  
- [ ] `GET .../weight` returns numeric weight+unit; pollable  
- [ ] `POST .../tare` succeeds and resets net path  
- [ ] Simulator below/in/over (and rise) behave per selected scale  
- [ ] No OrgaTEX client in scale selection path  
- [ ] Vitest suite green  

---

## Technical approach (high level)

1. Add `data/scale-config.json` with two scales + `precisionMaxKg: 3`.  
2. Implement pure `selectScale({ target, unit }, precisionMaxKg)`.  
3. Dummy adapter holds per-scale net weight + simulator mode/timers or deterministic step function suitable for tests.  
4. Mount routes on existing `createApp`.  
5. Keep simulator control explicit for trainers/tests; product UI later only polls weight.

---

## Checkpoint 5 — Approve the Bolt Plan

Review questions:

1. Does this plan implement stories 001–005 (list, select, poll, tare, simulator)?  
2. Does it respect architecture (ScaleAdapter, no OrgaTEX in 002, config-driven threshold)?  
3. Does it use the agreed Dummy Scale APIs (+ select/simulator training hooks)?  
4. Does it preserve UI/UX path (API only; HMI polls later)?  
5. Can it be tested as above?

When satisfied, reply: **APPROVE PLAN**  
**Do not start Implement until approved.**
