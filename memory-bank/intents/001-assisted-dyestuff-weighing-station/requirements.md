---
intent: 001-assisted-dyestuff-weighing-station
phase: inception
status: complete
created: 2026-10-29T08:03:00Z
updated: 2026-10-29T08:37:00Z
artifact: requirements
intent_validation: approved
intent_approved_at: 2026-10-29T08:10:00Z
requirements_validation: approved
requirements_approved_at: 2026-10-29T08:37:00Z
revision: checkpoint-2-revision-1
---

# Requirements: Assisted Dyestuff Weighing Station

> **AI-DLC status**: **REQUIREMENTS APPROVED** (CHECKPOINT 2, revision 1).  
> Intent approved. System Context / Units / Stories / Bolts **not** started until instructed.  
> Do not begin implementation. Do not invent real OrgaTEX/SETEX contracts.

## Intent Overview

WeighingMS is an **Assisted Dyestuff Weighing Station** for FCI’s dyehouse. It guides an operator through recipe-based powder/auxiliary weighing, enforces tolerance at confirmation, records actual consumption with lot and operator traceability, writes consumption back through an integration boundary, and prints a weighing ticket.

**WeighingMS does not replace OrgaTEX.** OrgaTEX remains the upstream/downstream production MES. WeighingMS is the station application between OrgaTEX and the operator.

### Business problem

Paper/unguided weighing leaves no durable actuals; shade failures cannot be attributed to weighing vs recipe.

### Primary user

- **Primary**: Weighing operator  
- **Secondary**: Dyehouse supervisor (override / privileged actions)

### Desired outcome

Reproduce the functional experience of `docs/customize-weighing-station.html` (Select batch → Weigh → Confirm & print) using Dummy APIs for OrgaTEX, scales, scanner, and printer.

### Sources

| Source | Role |
|--------|------|
| `docs/brief.md` | Product Brief / BRD |
| `docs/customize-weighing-station.html` | UI/UX prototype & training scenario |
| Approved Intent | Scope & non-goals |
| `memory-bank/standards/*` | Tech / data / coding standards (not duplicated below) |

---

## How to read this document

| Section | Meaning |
|---------|---------|
| **Confirmed requirements** | Required for the lab product; traceable to Intent, prototype experience, workbook training contracts, or approved standards |
| **Assumptions** | Positively stated Brief §12 items — **unconfirmed by FCI** |
| **Unresolved questions** | Open Brief/prototype questions; must not be silently closed |
| **Training-only Dummy behaviour** | Lab substitutes; **not** real external contracts |

---

## Confirmed Requirements — Functional

### FR-01: Batch queue
- **Description**: The station shall display a batch queue obtained from the Dummy OrgaTEX API (`GET /api/batches`), not from hard-coded UI arrays. Queue rows shall show at least batch id, order, machine, fabric/lot summary, shade, component count, and status, consistent with the prototype table.
- **Acceptance Criteria**:
  - Opening Select-batch view triggers `GET /api/batches`.
  - Training data includes at least B-24187, B-24188, B-24190, B-24191.
  - UI renders returned rows; empty/error states are visible (see FR-20).
- **Priority**: Must
- **Trace**: Intent; prototype view 1; Brief FR-01/FR-04 themes; workbook Dummy OrgaTEX

### FR-02: Batch selection
- **Description**: The operator shall select a batch by touch on a queue row and/or by scan via Dummy Scanner. Selection loads batch detail then recipe.
- **Acceptance Criteria**:
  - Selecting B-24187 calls `GET /api/batches/B-24187` then `GET /api/batches/B-24187/recipe`.
  - On success, UI navigates to Weigh view with that batch context (order, machine, shade).
  - Selection of a non-released/invalid batch (if API returns rejection) shows reason and does not enter Weigh.
- **Priority**: Must
- **Trace**: Prototype scan-or-touch; Brief FR-02/FR-03; workbook STEP 19

### FR-03: Recipe loading
- **Description**: On batch selection, the system shall load the recipe component list from Dummy OrgaTEX and present components in recipe sequence. Progress shall distinguish **completed**, **current** (active), and **outstanding** (not yet weighed) components.
- **Acceptance Criteria**:
  - Recipe for B-24187 contains five components in order: Remazol Brill. Blue RSPL, Remazol Red RB, Remazol Yellow RGB, Sodium Sulphate, Soda Ash.
  - Each component includes code, target, unit, tolerance (or min/max), scale-selection inputs, and training lot/container/tare fields from API/config data.
  - Recipe rail/list visually distinguishes completed vs current vs outstanding at all times.
  - Summary count such as “N of 5 components weighed” remains consistent with those states.
- **Priority**: Must
- **Trace**: Prototype recipe rail; Brief FR-05/FR-06; workbook STEP 17

### FR-04: Component identification
- **Description**: The active component’s identity (name, material code) shall be displayed. Identity verification may be supplied via Dummy Scanner against the active component code for training.
- **Acceptance Criteria**:
  - Active component name and code are visible on the Weigh screen.
  - Scanner adapter can supply a scan event; mismatch (training) surfaces an error and does not allow silent confirm of wrong material.
- **Priority**: Must
- **Trace**: Prototype component header; Brief FR-09 (lab Dummy)

### FR-05: Dyestuff lot
- **Description**: Each weighing shall capture the dyestuff/auxiliary lot associated with the component. Lot values for the training scenario come from Dummy OrgaTEX/config data (editable only if later stories require; V1 may display API-provided lot).
- **Acceptance Criteria**:
  - Lot is shown on Weigh UI for the active component (e.g. Yellow RGB lot `2026-0387` in training seed).
  - Confirmed weighing record persists the lot used.
- **Priority**: Must
- **Trace**: Prototype meta line; Brief FR-10; unresolved Q28 noted under Open Questions

### FR-06: Container
- **Description**: The container identifier for the active component shall be displayed and recorded on confirm. Training container ids come from Dummy data (e.g. C-12, D-03).
- **Acceptance Criteria**:
  - Container id visible on Weigh UI.
  - Persisted on confirmed weighing record.
- **Priority**: Must
- **Trace**: Prototype meta; Brief FR-11 theme; unresolved Q29 noted under Open Questions

### FR-07: Tare
- **Description**: Container tare for the active component shall be displayed. Operator may Re-tare via Dummy Scale tare endpoint; UI reflects reset/updated net weighing behaviour for the session component.
- **Acceptance Criteria**:
  - Tare shown with unit (e.g. 214 g for Yellow RGB training row).
  - Re-tare invokes `POST /api/scales/:scaleId/tare` (or adapter equivalent) and resets live net weight path for continued dispensing.
  - Tare value at confirm is stored on the weighing record.
- **Priority**: Must
- **Trace**: Prototype Re-tare; Brief FR-11; workbook scale tare API

### FR-08: Scale selection
- **Description**: The system shall select the scale for the active component from **configurable rule data** (Dummy OrgaTEX or shared config), never magic numbers in UI components. Display the selected scale (e.g. “3 kg precision” vs “32 kg floor” / heavy-duty).
- **Lab training rule (configurable; not an FCI-confirmed production rule)**:
  1. Convert the component **target** to a canonical mass in **kilograms** for comparison (handle `g` and `kg` units explicitly; e.g. 94.0 g → 0.094 kg; 24.000 kg → 24.000 kg).
  2. Let `precisionMaxKg` be the configurable threshold (training default **3**).
  3. **Exact-boundary behaviour (lab)**: if `targetKg <= precisionMaxKg` → **precision** scale; if `targetKg > precisionMaxKg` → **heavy-duty / floor** scale.
  4. Therefore a target of **exactly 3.000 kg** uses the precision scale under the lab rule.
- **Acceptance Criteria**:
  - Threshold `precisionMaxKg` is read from config/Dummy data (training default 3); UI does not hard-code it.
  - Unit normalisation g↔kg is applied before the comparison (no ambiguous mixed-unit compare).
  - Yellow RGB (94.0 g → 0.094 kg ≤ 3) → precision scale.
  - Sodium Sulphate / Soda Ash (targets > 3 kg) → heavy-duty/floor scale.
  - Changing active component re-evaluates and updates the selected scale.
  - FCI’s definitive boundary rule remains **unresolved** (see Unresolved Questions); lab rule is labelled training-only until FCI confirms.
- **Priority**: Must
- **Trace**: Prototype scale badge + switch; Brief FR-07 / Q20 / A-06; approved tech-stack; workbook STEP 21

### FR-09: Live weight
- **Description**: While weighing, the UI shall obtain current weight by **simple HTTP polling** of the Dummy Scale API for the selected scale and display Weighed Now.
- **Acceptance Criteria**:
  - Polls `GET /api/scales/:scaleId/weight` (or adapter) on an interval suitable for demo.
  - Display updates as polled values change.
  - Polling targets the scale selected for the active component.
- **Priority**: Must
- **Trace**: Approved tech-stack; Brief FR-13 (lab polling substitute for continuous stream); workbook STEP 21

### FR-10: Target quantity
- **Description**: Display the active component **target** quantity and unit from recipe data. Target is distinct from the acceptable range bounds (see FR-12).
- **Acceptance Criteria**:
  - Yellow RGB training target = 94.0 g (from Dummy data, not UI constant).
  - UI can show target separately from min/max acceptable limits.
  - Target updates when active component changes.
- **Priority**: Must
- **Trace**: Prototype target field; Brief FR-14

### FR-11: Remaining quantity
- **Description**: Display still-to-weigh = max(0, target − currentNetWeight) in the component unit (guidance toward target, not toward max).
- **Acceptance Criteria**:
  - Remaining decreases as live weight increases toward target.
  - At/above target, remaining shows 0; overweight handling is FR-12/FR-14.
- **Priority**: Must
- **Trace**: Prototype “Still To Weigh”; Brief FR-14

### FR-12: Tolerance and weighing result states
- **Description**: From Dummy OrgaTEX/config, each component provides an acceptable range that is **distinct from the single target**: **min** (lower limit), **target**, and **max** (upper limit). Live net weight is classified into exactly **three result states**:
  - **underweight** — `actual < min`
  - **within range** — `min <= actual <= max`
  - **overweight** — `actual > max`
- **Acceptance Criteria** (Yellow RGB training from data: target 94.0 g, min 93.5 g, max 94.5 g — equivalent to ±0.5 g around target for the seed):
  - 93.4 g → **underweight** → Confirm disabled  
  - 93.5 g → **within range** (on min boundary) → Confirm enabled  
  - 94.0 g → **within range** (at target) → Confirm enabled  
  - 94.5 g → **within range** (on max boundary) → Confirm enabled  
  - 94.6 g → **overweight** → Confirm disabled  
  - UI shows min / target / max (or equivalent band caption) and the current result state.
  - min/target/max are not hard-coded in React components.
- **Priority**: Must
- **Trace**: Prototype tolerance caption; Brief FR-15–FR-18; workbook STEP 22

### FR-13: Confirmation
- **Description**: When the live result state is **within range**, the operator may Confirm. The system records a weighing transaction (including result/status) and marks the component complete.
- **Acceptance Criteria**:
  - Confirm disabled for **underweight** and **overweight** under normal operator flow (authorised exception = unresolved; see Open Questions).
  - On confirm, persist at least: `actualWeight`, `weighingResult` / `status` (`within_range` | `underweight` | `overweight` — normal confirms are `within_range`), `operator`, `component` (id/code/name), `lot`, `container`, `tare`, `scale`, `timestamp`, `batchId`, `target`, `min`, `max` (or tolerance fields sufficient to reconstruct the range).
  - Persistence: Express in-memory **and** JSON file (approved data-stack).
  - Component state becomes completed; progression per FR-15.
- **Priority**: Must
- **Trace**: Prototype OK/Confirm; Brief FR-18/FR-25; workbook STEP 25

### FR-14: Overweight (overshoot)
- **Description**: When the result state is **overweight** (`actual > max`), the system shall display a distinct overweight/overshoot state (including surplus vs target and/or vs max as appropriate for UI), and **must not allow normal Confirm**.
- **Acceptance Criteria**:
  - Overweight status visible (prototype surplus panel theme acceptable for training).
  - Confirm remains disabled for normal operator confirm.
  - **No automatic recipe recalculation** unless/until a training rule is explicitly approved (workbook STEP 24).
  - Recovery limited to approved training actions (e.g. Re-tare / Quit); authorised out-of-tolerance exception remains **unresolved**.
- **Priority**: Must (detect + block); compensation / exception policy = unresolved
- **Trace**: Prototype overshoot sim; Brief FR-20–FR-24 / A-08; workbook STEP 24 gate

### FR-15: Component progression
- **Description**: Components progress Blue RSPL → Red RB → Yellow RGB → Sodium Sulphate → Soda Ash. Progress UI always shows **completed**, **current**, and **outstanding** components. A component cannot be marked complete unless confirmed under FR-13 (within range for normal flow). Batch cannot complete until all components are complete.
- **Acceptance Criteria**:
  - After confirm, next outstanding component becomes current; prior becomes completed.
  - Completed components remain completed and are not re-opened by normal flow.
  - Outstanding components remain clearly pending until selected/activated in order rules.
  - Scale/unit context updates with the newly current component (FR-08).
- **Priority**: Must
- **Trace**: Prototype five-component recipe; workbook STEP 23

### FR-16: Batch completion
- **Description**: When all recipe components are complete, the batch is eligible for completion. UI offers Complete Batch / proceed to Confirm & print.
- **Acceptance Criteria**:
  - Complete Batch unavailable while any component is current or outstanding (incomplete).
  - On completion, navigate to Confirm & print / summary flow (see FR-21).
- **Priority**: Must
- **Trace**: Prototype view 3; Brief completion flow

### FR-17: OrgaTEX write-back
- **Description**: On batch completion, post actual consumption to Dummy OrgaTEX via adapter (`POST /api/batches/:batchId/consumption`). This is a **training contract**, not a real SETEX schema claim.
- **Acceptance Criteria**:
  - Completing B-24187 issues POST with component actuals / traceability payload defined by the Dummy contract.
  - Success (200) reflected in UI (e.g. Written to OrgaTEX CONFIRMED).
  - Failure handled per FR-20 (no silent success).
  - Posted/stored consumption can be inspected via Dummy API or persisted store for demo evidence.
- **Priority**: Must
- **Trace**: Brief FR-26/A-02; workbook STEP 26

### FR-18: Ticket generation
- **Description**: After batch completion, generate a weighing ticket via Dummy Printer (`POST /api/tickets`) and show print/preview content aligned to prototype fields: Batch, Order, Machine, Shade, Date, Operator, Components (target/actual), Barcode.
- **Acceptance Criteria**:
  - Ticket request sent to Dummy Printer API.
  - Preview/printed representation visible in UI.
  - Reprint may be offered later (Should); V1 Must is generate + preview once.
- **Priority**: Must
- **Trace**: Prototype ticket; Brief FR-27/A-04; workbook STEP 27

### FR-19: Operator traceability
- **Description**: Weighing actions are attributable to an identified operator for the session (lab-simple identity is acceptable).
- **Acceptance Criteria**:
  - Operator identity visible on HMI (prototype: e.g. R. Karim / Shift A as training seed).
  - Operator id/name stored on every confirmed weighing record and on ticket.
  - Supervisor override actions, when implemented, record authorising user (Should/Must when override story is built).
- **Priority**: Must
- **Trace**: Brief FR-34/FR-25/A-09; unresolved Q37 for production identity method

### FR-20: Scale / scanner / printer failure
- **Description**: Failures of Dummy Scale, Scanner, Printer, or Dummy OrgaTEX shall surface safe, visible errors; the UI must not pretend success.
- **Acceptance Criteria**:
  - Scale unavailable / weight error → show fault; Confirm not enabled from stale “fake ok” state.
  - OrgaTEX queue/recipe/write-back failure → show error; write-back failure does not mark integration success.
  - Printer failure → show error; ticket not shown as printed if API failed.
  - Underweight / within range / overweight already covered by FR-12–FR-14.
  - Quit abandons safely without corrupting completed component records.
  - Incomplete batch cannot complete (FR-16).
- **Priority**: Must
- **Trace**: Workbook STEP 30; Intent failure themes

### FR-21: Completed-batch summary
- **Description**: After all components are complete (and on the Confirm & print / completion view), the system shall present a **completed-batch summary** listing each component with at least: **required (target)**, **actual**, and **final status/result** (`within_range` / other recorded status).
- **Acceptance Criteria**:
  - Summary includes every recipe component for the batch.
  - Each row shows required/target, actual weight, and final weighing result/status.
  - Aggregate indication (e.g. all within range YES/NO) is consistent with per-component statuses.
- **Priority**: Must
- **Trace**: Prototype view 3 summary; workbook completion / ticket screens

### FR-22: Review weighing records after refresh
- **Description**: Confirmed weighing records (and completed-batch outcomes) shall remain reviewable after a browser refresh / session reopen by loading from the Express persistence layer (in-memory hydrated from JSON file).
- **Acceptance Criteria**:
  - After confirming one or more components (or completing a batch), refresh the UI and retrieve the same records via API.
  - Reviewed data includes fields required by FR-13 (including `weighingResult`/`status`) and supports FR-21 summary reconstruction.
  - No dependence on ephemeral React-only state for historical review.
- **Priority**: Must
- **Trace**: Approved data-stack; NFR-04; lab demo evidence needs

---

## Confirmed Requirements — Non-Functional (Intent-specific)

Project-wide stack standards live in `memory-bank/standards/` and are not restated as FRs.

### NFR-01: Local demonstrability
- **Metric**: `npm run dev` starts UI + Dummy APIs; happy-path B-24187 completable on a workstation browser.
- **Priority**: Must

### NFR-02: Polling responsiveness (lab)
- **Metric**: Scale poll interval ≤ 500 ms (configurable) so guided weighing feels continuous in demo.
- **Priority**: Must

### NFR-03: Weight arithmetic integrity
- **Metric**: Domain weight/tolerance math uses decimal/fixed-point style (no IEEE float for money-like quantity compares); aligned with Brief NFR-16 theme.
- **Priority**: Must

### NFR-04: Persistence across refresh
- **Metric**: After confirm, weighing records remain readable via API after JSON file reload / UI refresh (supports FR-22).
- **Priority**: Must

### NFR-05: UI fidelity
- **Metric**: Three screens and key weighing states (underweight / within range / overweight, scale switch, ticket, completed/current/outstanding progress) demonstrably match prototype behaviour (not pixel-perfect mandate).
- **Priority**: Must

### NFR-06: No real vendor lock-in in code
- **Metric**: All external I/O behind adapter interfaces; Dummy implementations only in V1 lab.
- **Priority**: Must

---

## Assumptions (unconfirmed by FCI — Brief §12)

| ID | Assumption | Risk if invalid |
|----|------------|-----------------|
| A-01 | OrgaTEX-facing read API can expose queue/recipe/tolerances/master | Severe |
| A-02 | Consumption can be posted back against a batch | Severe |
| A-03 | Continue through OrgaTEX outage + later sync | Moderate |
| A-04 | Ticket printer present; content configurable | Low |
| A-05 | Scale supplies live weight (+ stability in real world) | Severe |
| A-06 | Scale selection rule-based on quantity/threshold | Moderate |
| A-07 | Tolerances per-component from OrgaTEX/config | Moderate |
| A-08 | Surplus compensation = proportional recalculation (or FCI means display-only) | **High** |
| A-09 | Per-operator + lot traceability required | Moderate |
| A-10 | Barcodes / English / keypad parity themes | Moderate |
| A-11 | One station V1 | Low |
| A-12 | Powder + dry auxiliaries only | Moderate |
| A-13 | As-is is paper/unguided | High (business case) |
| A-14 | Baselines TBD by FCI | Low |
| A-15 | Volume fits one station | Moderate |

Lab implements Dummy substitutes for integration assumptions without claiming real SETEX/scale protocols.

---

## Unresolved Questions

| Theme | Refs | Lab stance until resolved |
|-------|------|---------------------------|
| Real OrgaTEX read/write schema | Q6–Q12, A-01, A-02 | Training Dummy HTTP only |
| Scale wire protocol / continuous stream | Q15–Q16, A-05 | HTTP polling Dummy Scale |
| **FCI scale-selection boundary rule** | Q20, A-06 | Lab training default: `targetKg <= precisionMaxKg` → precision, else floor; `precisionMaxKg` configurable (default 3). **FCI must confirm** whether ≤ vs <, threshold value, and any other boundary policy |
| Tolerance definition authority/shape | Q24, A-07 | Seed uses min/target/max (or ±tol) per component in Dummy data |
| **Surplus compensation meaning** | Q25–Q26, Q33, A-08 | **No silent choice**; STEP 24 decision |
| **Authorised exception for out-of-tolerance weighing** | Q33, A-08, Brief FR-18/FR-23 themes | **Unresolved**: whether an explicit authorised exception (e.g. supervisor) may record/confirm an underweight or overweight weighing; until resolved, normal Confirm stays within-range only |
| Lot capture method | Q28, A-09 | Display/persist Dummy-provided lot |
| Container identity model | Q29 | Display/persist Dummy container id |
| Operator login method | Q37, A-09 | Lab-simple session identity |
| Offline sync depth | Q13, A-03 | Out of Must path unless added later |
| Ticket legal layout | Q18, A-04 | Prototype field set via Dummy Printer |
| 21-key terminal parity | Q19, A-10 | Touchscreen first |
| Multi-station | Q21, Q30, Q32 | Single station lab |

---

## Training-only Dummy behaviour

These are **product artifacts for training**, not production contracts:

| Area | Training behaviour |
|------|-------------------|
| Dummy OrgaTEX | `GET /api/batches`, `GET /api/batches/:id`, `GET /api/batches/:id/recipe`, `POST /api/batches/:id/consumption` |
| Dummy Scale API | `GET /api/scales`, `GET /api/scales/:id/status`, `GET /api/scales/:id/weight`, `POST /api/scales/:id/tare` |
| **Scale weight simulator** | Supports controlled demos on the **selected** scale: weight **rising gradually**; can **stay below range** (underweight); **enter within range** (including approaching target); and **exceed range** (overweight). Behaviour/capacity must be appropriate to the selected precision vs floor scale |
| Dummy Scanner | Emits batch/material scan events for training |
| Dummy Printer | `POST /api/tickets` stores/returns ticket payload for preview |
| Seed scenario | Batch B-24187 / SO-9931 / JET-04 / Teal 4C; five components as in prototype JS seed |
| Yellow RGB range demo | min 93.5 / target 94.0 / max 94.5 g from Dummy data |
| Scale rule seed | Configurable `precisionMaxKg` default 3; ≤3 kg → precision; >3 kg → floor (training-only until FCI confirms) |
| Persistence | In-memory + JSON file on Express; reviewable after refresh (FR-22) |
| Overshoot panel copy | May show educational surplus UI; **must not** implement undeclared compensation algorithm as if FCI-approved |
| Out-of-tolerance exception | Not enabled as confirmed behaviour until unresolved question is decided |

---

## Constraints (Intent-specific)

- Do not invent real OrgaTEX/SETEX API schemas.  
- Do not hard-code batch lists, min/target/max, or scale thresholds in UI components.  
- Do not replace OrgaTEX.  
- Do not automate dispensing machinery.  
- Do not silently adopt FCI-unconfirmed surplus or exception policies.  
- Standards in `memory-bank/standards/` apply.

---

## Scope boundaries (from approved Intent)

**In scope**: FR-01…FR-22 as above for single-station lab demo.  
**Out of scope**: Real hardware protocols; OrgaTEX modification; recipe authoring; native DB modules; multi-site fleet; production IdP.

---

## Human Validation — CHECKPOINT 2

- [x] I understand what the system must do  
- [x] I can test it  
- [x] I can trace it to the Product Brief or UI  

Revision 1 checks:

- [x] FR-08 lab scale rule (≤3 kg precision, >3 kg floor), configurable, g/kg handling, exact boundary stated; FCI boundary unresolved  
- [x] FR-12/FR-14 three states; min / target / max distinct  
- [x] FR-13 persists weighing result/status  
- [x] FR-21 batch summary + FR-22 review after refresh  
- [x] FR-03/FR-15 completed / current / outstanding  
- [x] Dummy scale simulator covers gradual rise, below, in-range, over-range per selected scale  
- [x] Authorised out-of-tolerance exception listed as unresolved  
- [x] Overshoot compensation still **not** silently decided  
- [x] No invented real OrgaTEX contracts  

**Decision:** APPROVE REQUIREMENTS  
**Approved at:** 2026-10-29T08:37:00Z  
**Next:** STEP 8 UI/UX analysis / STEP 9 System Context — only when instructed.
