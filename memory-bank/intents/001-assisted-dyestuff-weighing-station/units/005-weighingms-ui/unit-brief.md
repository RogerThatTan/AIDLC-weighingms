---
unit: 005-weighingms-ui
intent: 001-assisted-dyestuff-weighing-station
phase: inception
status: complete
unit_type: frontend
default_bolt_type: simple-construction-bolt
created: 2026-10-29T08:48:00Z
updated: 2026-10-29T08:48:00Z
---

# Unit Brief: WeighingMS UI

## Purpose

Deliver the **operator/supervisor HMI** that reproduces the functional experience of the three prototype screens by consuming WeighingMS `/api` endpoints — without hard-coding batches, tolerances, or scale thresholds in components.

## Scope

### In Scope
- S1 Select batch, S2 Weigh, S3 Confirm & print  
- Zustand client state for navigation/session UX  
- Poll live weight from Dummy Scale API  
- CSS Modules + mockup `--hmi*` tokens  
- Display completed / current / outstanding; min/target/max; result states  
- Show integration errors from APIs  

### Out of Scope
- Embedding scenario arrays in components  
- Implementing Dummy adapters (backend units)  
- Redesigning the prototype visual language  

## Assigned Requirements

Primary ownership of FRs sits on backend units (see `units.md` mapping). This unit **realizes** the HMI for those FRs and owns presentation NFR:

| ID | Requirement | Priority |
|----|-------------|----------|
| NFR-05 | UI fidelity to prototype experience | Must |
| NFR-01 | Part of `npm run dev` demo path | Must |
| NFR-02 | Client poll interval ≤ 500 ms (configurable) | Must |

## Dependencies

### Depends On
| Unit | Reason |
|------|--------|
| 001-orgatex-integration | Queue/recipe/consumption APIs |
| 002-scale-integration | Weight/tare/scales |
| 003-station-peripherals | Scan/ticket |
| 004-weighing-station | Session/confirm/summary/review APIs |

## Technical Context

- React 18 + Vite + TypeScript + Zustand + CSS Modules  
- **Bolt type**: **Simple Construction Bolt**  

## Success Criteria

- [ ] No hard-coded batch/tol/threshold in UI components  
- [ ] Three screens demonstrable against live Dummy APIs  
- [ ] Confirm disabled outside within_range  
- [ ] Scale badge switches with component (precision vs floor)  

## Notes

Screens are views over Units 001–004 — not Units themselves.
