---
unit: 001-orgatex-integration
intent: 001-assisted-dyestuff-weighing-station
phase: inception
status: complete
unit_type: backend
default_bolt_type: simple-construction-bolt
created: 2026-10-29T08:48:00Z
updated: 2026-10-29T08:48:00Z
---

# Unit Brief: OrgaTEX Integration

## Purpose

Provide the **OrgaTEX integration boundary** for WeighingMS via adapter interface and **Dummy OrgaTEX API** (training-only). Owns batch queue, batch detail, recipe payloads, and consumption write-back storage for the lab.

## Scope

### In Scope
- `OrgaTexAdapter` interface + Dummy implementation  
- `GET /api/batches`, `GET /api/batches/:id`, `GET /api/batches/:id/recipe`  
- `POST /api/batches/:id/consumption`  
- Seed data for B-24187 scenario (queue siblings, five-component recipe with min/target/max or tol, lots, containers, tares)  
- Clear errors when Dummy OrgaTEX unavailable  

### Out of Scope
- Real SETEX/OrgaTEX contracts  
- Weighing confirm/progression domain  
- Scale/scanner/printer  
- React HMI  

## Assigned Requirements

| FR | Requirement | Priority |
|----|-------------|----------|
| FR-01 | Batch queue | Must |
| FR-03 | Recipe loading | Must |
| FR-17 | OrgaTEX write-back | Must |

## Domain Concepts

### Key Entities
| Entity | Description |
|--------|-------------|
| BatchSummary | Queue row |
| BatchDetail | Order, machine, shade, fabric |
| Recipe / RecipeComponent | Targets, range, material meta |
| ConsumptionPosting | Write-back payload + stored record |

### Key Operations
| Operation | Inputs | Outputs |
|-----------|--------|---------|
| listBatches | — | BatchSummary[] |
| getBatch | batchId | BatchDetail |
| getRecipe | batchId | Recipe |
| postConsumption | batchId, actuals | 200 + stored record / error |

## Dependencies

### Depends On
| Unit | Reason |
|------|--------|
| — | Foundation |

### Depended By
| Unit | Reason |
|------|--------|
| 004-weighing-station | Loads queue/recipe; posts consumption |
| 005-weighingms-ui | Indirect via API / weighing services |

### External Dependencies
| System | Purpose | Risk |
|--------|---------|------|
| OrgaTEX (conceptual) | Real MES | High — Dummy only in lab |
| Dummy OrgaTEX API | Training substitute | Low |

## Technical Context

- Express routes + TypeScript adapter  
- In-memory + optional JSON for consumption demo store  
- **Bolt type**: Simple Construction Bolt  

## Success Criteria

- [ ] Queue returns training batches including B-24187  
- [ ] Recipe returns five components with range/scale inputs  
- [ ] Consumption POST persists inspectable record  
- [ ] No invented “real” OrgaTEX schema claims in docs/code comments beyond training contract  

## Notes

Training HTTP shapes follow workbook Dummy contracts; replaceable behind adapter later.
