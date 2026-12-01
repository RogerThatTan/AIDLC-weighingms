---
unit: 002-scale-integration
intent: 001-assisted-dyestuff-weighing-station
phase: inception
status: complete
unit_type: backend
default_bolt_type: simple-construction-bolt
created: 2026-10-29T08:48:00Z
updated: 2026-10-29T08:48:00Z
---

# Unit Brief: Scale Integration

## Purpose

Provide the **scale device boundary**: Dummy Scale API, `ScaleAdapter`, tare, live weight for polling, configurable scale-selection rule, and training weight simulator.

## Scope

### In Scope
- Precision + floor scale identities  
- `GET /api/scales`, `.../status`, `.../weight`, `POST .../tare`  
- Configurable `precisionMaxKg` (default 3); lab rule `targetKg <= threshold → precision`, else floor; g/kg normalisation  
- Simulator: gradual rise; stay below range; enter range; exceed range; scale-appropriate  
- Scale unavailable errors  

### Out of Scope
- Tolerance confirm policy (weighing-station domain)  
- OrgaTEX / printer / scanner  
- UI polling loop (UI unit calls this API)  

## Assigned Requirements

| FR | Requirement | Priority |
|----|-------------|----------|
| FR-07 | Tare | Must |
| FR-08 | Scale selection | Must |
| FR-09 | Live weight | Must |

## Domain Concepts

| Entity | Description |
|--------|-------------|
| Scale | id, capacity class, status |
| WeightReading | net/gross, unit, timestamp |
| ScaleSelectionRule | precisionMaxKg + boundary behaviour |

## Dependencies

### Depends On
None. Reads **threshold config only** (`precisionMaxKg`). **Caller supplies** `target` + `unit`. Does **not** fetch recipe/batch from OrgaTEX or depend on `004`.

### Depended By
| Unit | Reason |
|------|--------|
| 004-weighing-station | Live weight, tare, selected scale |
| 005-weighingms-ui | Polls weight endpoints |

### External Dependencies
| System | Purpose | Risk |
|--------|---------|------|
| Scale (conceptual) | Hardware | High — Dummy + poll only |
| Dummy Scale API | Training | Low |

## Technical Context

- Express + adapter; **Simple Construction Bolt**  
- FCI final boundary rule remains unresolved; lab rule labelled training-only  

## Success Criteria

- [ ] Yellow RGB (0.094 kg) → precision; sulphate/soda → floor  
- [ ] Exact 3.000 kg → precision per lab rule  
- [ ] Simulator can demonstrate under / within / over for selected scale  
- [ ] Tare endpoint resets simulator net path  

## Notes

Thresholds never hard-coded in React (UI reads API/config outcomes).
