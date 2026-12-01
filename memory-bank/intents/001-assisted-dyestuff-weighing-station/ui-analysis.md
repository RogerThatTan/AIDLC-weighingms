---
intent: 001-assisted-dyestuff-weighing-station
phase: inception
artifact: ui-analysis
source: docs/customize-weighing-station.html
status: complete
created: 2026-10-29T08:40:00Z
updated: 2026-10-29T08:40:00Z
note: Functional extraction only — no redesign, no implementation
---

# UI/UX Prototype Analysis — WeighingMS

**Source:** `docs/customize-weighing-station.html`  
**Purpose:** Convert the supplied functional prototype into development knowledge for Construction.  
**Constraint:** Do not redesign. Map findings back to the prototype.

The HTML is a working mockup of a **15″ touchscreen HMI** in a dark device bezel. Page chrome (controls, notes) surrounds the device; the product UI is inside `.device > .screen`.

---

## 1. Screen inventory

| ID | Prototype label | DOM | Role |
|----|-----------------|-----|------|
| S1 | **1 · Select batch** | `#v-queue` | Batch queue + scan prompt |
| S2 | **2 · Weigh** | `#v-weigh` (default `.active`) | Guided weighing for one component |
| S3 | **3 · Confirm & print** | `#v-done` | Batch complete summary + ticket preview |

**Chrome (not product screens, but present in file):**
- Page controls (`.controls`) — view switcher + simulation tools + pin toggle  
- Meeting notes (`.notes`) — facilitation text, not operator HMI  

**Persistent HMI chrome (all screens):**
- Top bar (`.topbar`) — brand, batch crumb, operator chip  
- Status strip (`.strip`) — scale/scanner/printer/OrgaTEX/language/clock  

**Prototype refs:** lines ~422–434 (controls), ~440–445 (topbar), ~448–487 (S1), ~490–564 (S2), ~567–616 (S3), ~618–627 (strip).

---

## 2. UI components

### Device / layout
| Component | Selector / structure | Notes |
|-----------|----------------------|-------|
| Device bezel | `.device` > `.screen` | Fixed HMI dark theme |
| Top bar | `.topbar` | Brandmark, crumb, operator |
| Status strip | `.strip` | Device link states + clock |
| View host | `.view` / `.view.active` | One visible screen |

### S1 — Select batch
| Component | Notes |
|-----------|-------|
| Scan prompt | `.scan-prompt` — “Scan a batch card…” + OrgaTEX queue time |
| Queue table | `table.q` — columns Batch, Order, Machine, Fabric/lot, Shade, Comp., Status |
| Row selection style | `tr.sel` on B-24187 |
| Status tags | `.tag` / `.tag.now` (QUEUED / WEIGHING) |

### S2 — Weigh
| Component | Notes |
|-----------|-------|
| Recipe rail | `aside.rail` — shade, batch, “N of 5”, `#comps` list |
| Component button | `.comp[data-state=done\|active\|pending]` — swatch, name, code·scale, qty, status |
| Weigh head | `#w-name`, `#w-meta`, `.scale-badge` (`#w-scale`) |
| Readout cells | Weighed now / Still to weigh / Target (`#w-now`, `#w-left`, `#w-target`, units `#u1..u3`) |
| Progress bar | `#bar` / `#fill` / `#band` / `#tline` + captions `#cap-band`, `#cap-max` |
| Status line | `#status` |
| Surplus panel | `#surplus` — shown when over |
| Action keys | `#btn-ok`, `#btn-retare`, `#btn-quit`, `#btn-override` (F1/F2/F4 labels) |

### S3 — Confirm & print
| Component | Notes |
|-----------|-------|
| Done message | `.done-msg` + `.summary` rows |
| Actions | Print ticket, Next batch |
| Ticket card | `.ticket` — header, fields, component TGT/ACT, barcode deco, batch id |

### Page-only (demo harness)
| Component | Notes |
|-----------|-------|
| View segment | `.seg button[data-view]` |
| Sim buttons | `#sim-ok`, `#sim-over`, `#sim-reset` |
| Pin toggle | `#pin-toggle` |
| Question pins | `.pin` with `title` tooltips |

---

## 3. User actions

### Operator (in-HMI, as drawn)
| Action | Where | Prototype behaviour |
|--------|-------|---------------------|
| Scan batch card | S1 prompt | Implied; no JS scan handler in file |
| Touch queue row | S1 table | Visual selection only in static HTML (no row click handler) |
| Select component in rail | S2 `.comp` | `select(i)` if not `done` |
| Confirm weigh (OK) | `#btn-ok` | Sets `actual`, marks `done`, advances or goes to S3 |
| Re-tare | `#btn-retare` | `reset()` → weight 0 |
| Quit | `#btn-quit` | `reset()` only (no abandon-batch flow coded) |
| Supervisor override | `#btn-override` | Status text only: “OVERRIDE REQUESTED…” |
| Print ticket | S3 | Button present; no print API wired |
| Next batch | S3 | Button present; no navigation coded |

### Facilitator / lab harness (outside product contract, but in file)
| Action | Behaviour |
|--------|-----------|
| Switch screen 1/2/3 | `showView(name)` |
| Simulate dispense | `run(target + tol*0.4)` → lands in OK zone |
| Simulate overshoot | `run(target + tol*4.8)` → OVER zone |
| Reset | `reset()` |
| Toggle pins | `body.pins` |

---

## 4. Application states

### Screen state
- `queue` | `weigh` | `done` (mutually exclusive `.active` view)

### Per-component state (`components[].state`)
| State | Rail label | Meaning |
|-------|------------|---------|
| `done` | ✓ + actual | Completed; not re-selectable |
| `active` | WEIGHING | Current component |
| `pending` | PENDING | Outstanding |

### Live weight zone (`zone(v)` → `data-zone`)
| Zone | Condition (JS) | UI |
|------|----------------|-----|
| `over` | `v > target + tol` | Over status, surplus panel, OK disabled |
| `ok` | `v >= target - tol` (and not over) | “WITHIN TOLERANCE…”, OK enabled |
| `near` | `v >= target * 0.9` (and not ok/over) | Visual zone only (still under for confirm) |
| `under` | else | “DISPENSE — remaining” |

**Mapping to approved requirements:** product uses three result states underweight / within_range / overweight. Prototype `near` is a **visual** sub-state of underweight (not a fourth confirmable result).

### Device strip states (static in mockup)
- SCALE 3 kg · READY, SCALE 32 kg · READY, SCANNER, PRINTER, ORGATEX · LINKED, EN, clock

### Surplus panel
- Off by default; `.on` when zone === `over`

---

## 5. Data displayed

### Top bar / context
- Station: `STATION 01`
- Batch `B-24187`, Order `SO-9931`, Machine `JET-04`
- Operator `R. Karim`, Shift A

### S1 queue rows (hard-coded HTML)
| Batch | Order | Machine | Fabric | Shade | Comp | Status |
|-------|-------|---------|--------|-------|------|--------|
| B-24187 | SO-9931 | JET-04 | 100% CTN knit · 480 kg | Teal 4C | 5 | WEIGHING |
| B-24188 | SO-9931 | JET-07 | … 520 kg | Teal 4C | 5 | QUEUED |
| B-24190 | SO-9944 | JET-02 | CVC fleece · 310 kg | Navy 12 | 7 | QUEUED |
| B-24191 | SO-9947 | WINCH-01 | Viscose jersey · 190 kg | Rose 08 | 4 | QUEUED |

### S2 weighing (from `components[]` + live `now`)
- Name, code, lot, container, tare, scale label  
- Weighed now, still to weigh, target, units  
- Tolerance caption ±tol and (min–max), bar max  
- Status line; surplus table (static proposal numbers when over)  
- Rail: recipe shade Teal 4C, N of 5 done  

### S3 summary / ticket
- 5 of 5, All within tolerance YES, Total 35.322 kg, Elapsed 6 min 41 s, Operator, OrgaTEX CONFIRMED timestamp  
- Ticket lines: Batch/Order/Machine/Shade/Date/Oper + per-component TGT/ACT + barcode + B-24187  

---

## 6. Data required (to build without hard-coding UI)

| Data | Needed for | Prototype source today |
|------|------------|------------------------|
| Batch queue list | S1 | Static HTML rows |
| Batch detail (order, machine, fabric, shade) | Crumb, S3, ticket | Hard-coded |
| Recipe components (id, name, code, target, unit, tol or min/max, scale rule inputs, max scale span, lot, container, tare, color) | S2 | `components[]` in JS |
| Live net weight | Readout / zones | Simulated `now` |
| Scale identity / status | Badge + strip | String on component + static strip |
| Operator identity | Chip, records, ticket | Hard-coded |
| Confirm record fields | Progression / persistence | Partial (`actual` only in JS) |
| Consumption write-back result | S3 “Written to OrgaTEX” | Static text |
| Ticket payload | S3 ticket | Static HTML |
| Device health | Strip | Static |

**Product implication (approved stack):** replace hard-coded arrays with Dummy OrgaTEX / Scale / Scanner / Printer APIs + adapters.

---

## 7. State transitions

```text
[S1 Select batch]
      | (implied: select/scan B-24187)
      v
[S2 Weigh]  activeIdx component, now=0, zone=under
      |
      |-- Re-tare / Quit / Reset --> now=0, stay on component
      |-- Simulate/dispensing --> now rises --> under|near|ok|over
      |-- OK (only if zone=ok) --> component.done, actual=now
      |         |
      |         |-- if pending remains --> select(next) --> S2
      |         |-- if none pending --> showView("done") --> S3
      |-- Override click --> status text only (no state machine)
      |-- Touch pending/active component --> select(i) if not done
      v
[S3 Confirm & print]
      |-- Print / Next batch --> not implemented in JS
```

**Component select rule:** `if state === "done" return;` else demote current `active`→`pending`, set chosen →`active`, `reset()`.

**View switcher:** facilitator can jump S1/S2/S3 without enforcing completion (harness only).

---

## 8. Validation behaviour

| Rule | Prototype implementation | Lines (approx.) |
|------|--------------------------|-----------------|
| Confirm only in tolerance | `$("btn-ok").disabled = (z !== "ok")` | ~779 |
| OK zone | `v >= target - tol` and not over | `zone()` ~729–735 |
| Over zone | `v > target + tol` | same |
| Surplus UI | `#surplus.on` when over | ~778 |
| Cannot re-open done component | `select` early return | ~718–719 |
| Batch complete → S3 | no pending left after OK | ~818–820 |
| Override | cosmetic status only | ~824–826 |
| Near zone | `v >= 0.9 * target` — visual only | ~733 |

**Not implemented in prototype:** barcode identity check, lot entry validation, container rules, real tare against scale, OrgaTEX offline, printer errors, authorised out-of-tolerance confirm.

---

## 9. Integration points (implied by UI copy / pins)

| Integration | Prototype cue | Real I/O in HTML? |
|-------------|---------------|-------------------|
| OrgaTEX read (queue/recipe) | “Queue received from OrgaTEX…”, pin Q10/Q6 | No — static |
| OrgaTEX write (consumption) | “Written to OrgaTEX CONFIRMED”, pin Q11/Q13 | No — static |
| Scale continuous weight | Live readout, pin Q16 | No — JS timer sim |
| Scale selection / dual scales | Badge + strip 3 kg / 32 kg, pin Q15 | Component `.scale` string |
| Scanner | Scan prompt + strip SCANNER | No handler |
| Printer | Print ticket + ticket card, pin Q18 | No API |
| Operator identity | Operator chip, pin Q37 | Hard-coded |

**Product:** Dummy APIs + adapters (approved requirements).

---

## 10. Business rules embedded in JavaScript

| Rule | Code behaviour | Build note |
|------|----------------|------------|
| Five-component Teal 4C recipe seed | `components = […]` | Move to Dummy OrgaTEX seed |
| Per-component absolute `tol` | band = target±tol | Align with FR-12 min/target/max |
| Zone classification | over / ok / near / under | Map ok→within_range; under+near→underweight; over→overweight |
| Confirm gate | OK only if `ok` | Matches FR-13 within-range |
| Display remaining | `max(0, target - now)` | FR-11 |
| Progress bar scale | `now/max * 100` using component `max` (display span, not capacity rule) | UI chrome; not scale-selection rule |
| Decimal places | kg → 3 dp; g → 1 dp | `dp()` / `fmt()` |
| Scale label from component | `c.scale` string (“3 kg precision” / “32 kg floor”) | Replace with FR-08 configurable rule |
| Dispense sim landing | `target + 0.4*tol` | Training simulator “enter range” |
| Overshoot sim landing | `target + 4.8*tol` | Training simulator “exceed range” |
| Pour easing | step = max(0.004*target, 0.055*remaining), 34 ms tick | Training simulator gradual rise |
| Confirm stores actual | `k.actual = now` | Extend to full FR-13 record |
| Auto-advance | first `pending` or S3 | FR-15 |
| Done components locked | cannot select | FR-15 |
| Surplus panel content | **static HTML** (Na2SO4/Soda Ash proposed kg) — not calculated from `now` | Must not treat as approved compensation math |
| Override | message only | Unresolved exception policy |
| Reduced motion | jump to landing instantly | A11y nicety for harness |

---

## 11. Assumptions represented by the prototype

Explicitly stated in notes / draft flag / pins:

1. Mockup is **not a specification** — values/layout/terminology are assumptions for discussion.  
2. Weight can be read **continuously** (live bar + readout) — pin Q16 challenges this.  
3. **Surplus compensation** means recalculating remaining components to preserve shade ratio — panel proposes this; pins Q25/Q26 challenge it.  
4. One operator weighs **one component at a time** against an OrgaTEX-owned queue.  
5. Dual scales with **automatic** selection from component metadata.  
6. Tolerances are symmetric ± absolute per component.  
7. English UI; single station `STATION 01`.  
8. Operator shown as logged-in individual with shift.  
9. OrgaTEX write-back succeeds at completion.  
10. Ticket fields shown are invented placeholders (pin Q18).  
11. Container + lot + tare appear as known metadata at weigh time.  
12. “Near” band at 90% of target is useful visual feedback.

---

## 12. Questions the prototype cannot answer

| Topic | Why prototype cannot answer | Pin / note |
|-------|----------------------------|------------|
| Real OrgaTEX read/write contract | No API; static copy | Q6–Q13, Q10, Q11 |
| Continuous vs stabilised weight | Simulated timer only | Q16 |
| Scale models / protocols | Labels only | Q15 |
| FCI scale-selection boundary | Hard-coded scale strings, not rule engine | Q15 / approved FR-08 unresolved FCI rule |
| Tolerance authority & formula | Seed ±tol only | Q24 |
| True meaning of surplus compensation | Static proposal table; not computed | Q25, Q26 |
| Whether authorised exception can confirm OOT | Override is cosmetic | Q33 + approved unresolved item |
| Lot capture method | Pre-filled strings | Q28 |
| Container identity model | Pre-filled ids | Q29 |
| Ticket printer / symbology / layout ownership | Decorative barcode | Q18 |
| Operator auth method | Hard-coded name | Q37 |
| Interface language requirements | “EN” chip | Q35 |
| Offline / sync behaviour | Success text only | Q13 |
| Queue row interaction / scan parsing | No handlers | — |
| Print / next-batch workflows | Buttons inert | — |
| Failure modes (scale down, OrgaTEX down) | Strip always READY/LINKED | — |

---

## Traceability to approved requirements (quick map)

| Prototype element | Requirement |
|-------------------|-------------|
| S1 queue | FR-01, FR-02 |
| Recipe rail states | FR-03, FR-15 |
| Meta lot/container/tare | FR-05, FR-06, FR-07 |
| Scale badge | FR-08 |
| Live / remaining / target | FR-09–FR-11 |
| Zones + OK enable | FR-12, FR-13 |
| Surplus / over | FR-14 |
| S3 summary + ticket | FR-16, FR-17, FR-18, FR-21 |
| Operator chip | FR-19 |
| Sim dispense/over | Training-only Dummy scale simulator |

---

## Artifact & evidence

- This file: `memory-bank/intents/001-assisted-dyestuff-weighing-station/ui-analysis.md`  
- Evidence folder: `evidence/STEP-08-ui-analysis/`  
  - `screen-inventory.png`  
  - `component-inventory.png`  
  - `state-model.png`  
  - `ai-analysis.png`  

**STOP** — await human confirmation before System Context (STEP 9).
