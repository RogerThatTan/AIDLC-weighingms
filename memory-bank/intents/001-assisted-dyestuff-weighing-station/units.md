---
intent: 001-assisted-dyestuff-weighing-station
phase: inception
status: units-approved
created: 2026-10-29T08:48:00Z
updated: 2026-10-29T08:52:00Z
artifact: units
validation: approved
approved_at: 2026-10-29T08:52:00Z
---

# Assisted Dyestuff Weighing Station — Unit Decomposition

> **AI-DLC status**: **UNITS APPROVED** (CHECKPOINT 3) with clarifications below.  
> Stories in progress per STEP 11. Bolts **not** started.  
> Decomposition is **capability-oriented**, not one-unit-per-screen.

## Evaluation of suggested capabilities

| Candidate capability | Verdict | Rationale |
|----------------------|---------|-----------|
| Batch Management | **Fold into OrgaTEX Integration + Weighing Station** | Queue/recipe data owned at OrgaTEX boundary; session selection orchestration is weighing workflow |
| Recipe & Material Management | **Fold into OrgaTEX Integration** (data) **+ Weighing Station** (lot/container use) | No separate recipe-authoring product; materials arrive on recipe payload |
| Weighing Station | **Keep as Unit** | Domain: tolerance states, confirm, progression, persistence, summary — more than a screen |
| Scale Integration | **Keep as Unit** | Device adapter, polling, tare, selection rule, simulator |
| OrgaTEX Integration | **Keep as Unit** | External MES boundary + Dummy training contract |
| Ticket & Printing | **Keep inside Station Peripherals Unit** (with Scanner) | Both are station devices behind adapters; thin APIs |

**Not used:** three Units for S1/S2/S3 screens.

---

## Proposed Units (final)

### Unit 1: `001-orgatex-integration`
- **Responsibility**: OrgaTEX integration boundary — expose training Dummy OrgaTEX HTTP API and `OrgaTexAdapter` for batch queue, batch detail, recipe, and consumption write-back.
- **Included capabilities**: Dummy OrgaTEX routes; seed B-24187 scenario data; adapter interface; consumption store for demo inspection.
- **Assigned FRs**: FR-01, FR-03, FR-17 (and OrgaTEX portion of failure handling supporting FR-20).
- **Dependencies**: None (foundation integration).
- **Why separate**: Clear external-system boundary; Dummy ≠ real OrgaTEX; swappable without rewriting weighing domain or UI.
- **Proposed bolt type**: **Simple Construction Bolt** (integration/utility Dummy API).
- **Unit type**: backend

### Unit 2: `002-scale-integration`
- **Responsibility**: Scale device boundary — Dummy Scale API, `ScaleAdapter`, live weight polling contract, tare, configurable scale-selection rule (≤3 kg precision / >3 kg floor lab rule), weight simulator.
- **Included capabilities**: Scales list/status/weight/tare; g/kg normalisation for selection; simulator modes (gradual rise, below, in-range, over-range) per selected scale.
- **Assigned FRs**: FR-07, FR-08, FR-09 (scale portion of FR-20).
- **Dependencies**: None (device foundation; **threshold config only** — see clarifications).
- **Why separate**: Device protocol/simulator concerns isolated from MES and from weighing domain rules presentation.
- **Proposed bolt type**: **Simple Construction Bolt**.
- **Unit type**: backend

### Unit 3: `003-station-peripherals`
- **Responsibility**: Scanner and Printer device boundaries — Dummy Scanner + Dummy Printer + adapters; ticket **print/accept** API for a **caller-supplied** ticket payload.
- **Included capabilities**: Scan events (batch/material); `POST /api/tickets` accepting complete payload; peripheral failure signalling.
- **Assigned FRs**: FR-04 (scan verify support), FR-18 (print path; payload assembly owned by 004 — see clarifications).
- **Dependencies**: None (device foundation; **does not depend on 004**).
- **Why separate**: Keeps non-scale devices together without mixing into OrgaTEX or weighing domain; covers Ticket & Printing + Scanner capabilities.
- **Proposed bolt type**: **Simple Construction Bolt**.
- **Unit type**: backend

### Unit 4: `004-weighing-station`
- **Responsibility**: **Weighing domain / application core** — session workflow, result states (underweight / within_range / overweight), confirmation + persistence (memory+JSON), component progression (completed/current/outstanding), batch completion, summary, record review, operator attribution, failure surfacing orchestration; **assembles ticket payload** and calls 003 to print.
- **Included capabilities**: Domain services for FR-12–16, FR-19, FR-21, FR-22; passes target+unit into 002 for scale selection; uses adapters from 001–003; not merely the Weigh screen.
- **Assigned FRs**: FR-02, FR-05, FR-06, FR-10, FR-11, FR-12, FR-13, FR-14, FR-15, FR-16, FR-19, FR-20, FR-21, FR-22 (+ ticket payload supply for FR-18).
- **Dependencies**: `001-orgatex-integration`, `002-scale-integration`, `003-station-peripherals`.
- **Why separate**: Capability-oriented heart of the product; DDD-worthy rules (tolerance, progression, records); independent of UI framework.
- **Proposed bolt type**: **DDD Construction Bolt**.
- **Unit type**: backend

### Unit 5: `005-weighingms-ui`
- **Responsibility**: Operator/Supervisor HMI — reproduce S1/S2/S3 functional experience; Zustand session UI state; poll scale via API; no hard-coded batches/tolerances/thresholds.
- **Included capabilities**: Batch queue view, weigh view, confirm & print view; HMI chrome; consumes `/api` only.
- **Assigned FRs**: UI realization of all user-facing flows (consumes Units 001–004). Primary NFR: NFR-05 fidelity. (FR ownership remains on backend units per mapping below; UI delivers presentation/AC visibility.)
- **Dependencies**: All backend units (001–004) via HTTP.
- **Why separate**: Frontend feature unit per full-stack-web catalog; Simple bolt; screens are views over capabilities, not Units themselves.
- **Proposed bolt type**: **Simple Construction Bolt**.
- **Unit type**: frontend

---

## Requirement-to-Unit mapping

| FR | Title | Unit |
|----|-------|------|
| FR-01 | Batch queue | `001-orgatex-integration` |
| FR-02 | Batch selection | `004-weighing-station` |
| FR-03 | Recipe loading | `001-orgatex-integration` |
| FR-04 | Component identification | `003-station-peripherals` |
| FR-05 | Dyestuff lot | `004-weighing-station` |
| FR-06 | Container | `004-weighing-station` |
| FR-07 | Tare | `002-scale-integration` |
| FR-08 | Scale selection | `002-scale-integration` |
| FR-09 | Live weight | `002-scale-integration` |
| FR-10 | Target quantity | `004-weighing-station` |
| FR-11 | Remaining quantity | `004-weighing-station` |
| FR-12 | Tolerance / result states | `004-weighing-station` |
| FR-13 | Confirmation | `004-weighing-station` |
| FR-14 | Overweight | `004-weighing-station` |
| FR-15 | Component progression | `004-weighing-station` |
| FR-16 | Batch completion | `004-weighing-station` |
| FR-17 | OrgaTEX write-back | `001-orgatex-integration` |
| FR-18 | Ticket generation (print) | `003-station-peripherals` (payload assembled by `004-weighing-station`) |
| FR-19 | Operator traceability | `004-weighing-station` |
| FR-20 | Device/API failure handling | `004-weighing-station` (orchestrates; adapters emit failures) |
| FR-21 | Completed-batch summary | `004-weighing-station` |
| FR-22 | Review records after refresh | `004-weighing-station` |

**Coverage:** FR-01…FR-22 each assigned to exactly one primary Unit.

---

## Unit dependency graph

```text
001-orgatex-integration ──┐
002-scale-integration ────┼──► 004-weighing-station ──► 005-weighingms-ui
003-station-peripherals ──┘
```

## Execution order (suggested)

1. `001`, `002`, `003` (parallel — Dummy APIs / adapters)  
2. `004-weighing-station` (domain on top of adapters)  
3. `005-weighingms-ui` (HMI)

---

## Clarifications (approved with Units)

### FR-18 Ticket generation — payload vs print (no 003→004 dependency)

| Concern | Owner |
|---------|--------|
| Assemble ticket payload: batch, order, machine, shade, date, operator, per-component **target/actual**, barcode id, within-tolerance flags | **`004-weighing-station`** (has session records + batch context) |
| Accept payload and print/preview via Dummy Printer (`POST /api/tickets`) | **`003-station-peripherals`** |

**Rule:** `003` remains dependency-free toward `004`. `004` **calls** `003` with a fully formed payload. `003` does not load weighing records or recipe state.

### FR-08 Scale selection — rule location and inputs (no hidden recipe dependency in 002)

| Concern | Owner |
|---------|--------|
| Scale-selection **rule implementation** + configurable `precisionMaxKg` threshold | **`002-scale-integration`** (reads **threshold config only**) |
| **Inputs** to the rule: component **target quantity** + **unit** (for g/kg normalisation) | **Supplied by the caller** — normally **`004-weighing-station`** from recipe/session data loaded via `001` |
| Recipe / OrgaTEX fetch | **`001-orgatex-integration`** — **not** called by `002` |

**Rule:** `002` exposes something like `selectScale({ target, unit })` (or equivalent). It must **not** fetch recipe or batch data. No hidden dependency from `002` on `001` or `004`.

---

## CHECKPOINT 3 — Validate Units

- [x] Does every requirement belong to a Unit?  
- [x] Are Units capability-oriented?  
- [x] Are dependencies understandable?  
- [x] Is the Weighing Station treated as more than a screen?  
- [x] Are integrations separated appropriately?  
- [x] FR-18 / FR-08 clarifications recorded  

**Decision:** APPROVE UNITS  
**Approved at:** 2026-10-29T08:52:00Z
