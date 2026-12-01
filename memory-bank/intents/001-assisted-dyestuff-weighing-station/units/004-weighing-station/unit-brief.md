---
unit: 004-weighing-station
intent: 001-assisted-dyestuff-weighing-station
phase: inception
status: complete
unit_type: backend
default_bolt_type: ddd-construction-bolt
created: 2026-10-29T08:48:00Z
updated: 2026-10-29T08:48:00Z
---

# Unit Brief: Weighing Station (Domain)

## Purpose

Own the **weighing domain and application core**: batch selection orchestration, live result classification, confirmation with persistence, component progression, batch completion, summaries, record review, operator attribution, and safe failure orchestration. This is **not** “the Weigh screen” — it is the capability behind Select → Weigh → Complete.

## Scope

### In Scope
- Start session from selected batch + loaded recipe  
- Track completed / current / outstanding components  
- Classify weight → underweight | within_range | overweight using min/target/max from recipe data  
- Confirm within_range; persist full record including status (memory + JSON)  
- Overweight detect/block; no silent compensation  
- Batch completion gate; completed-batch summary  
- Review records after refresh  
- Operator on records  
- Surface adapter failures to API consumers  
- Pass component `target`+`unit` into `002` scale selection  
- Assemble ticket payload (batch, components target/actual, operator, …) and call `003` to print  

### Out of Scope
- Dummy transport details (owned by 001–003)  
- React rendering (005)  
- Authorised OOT exception (unresolved)  
- Surplus recalculation (unresolved / STEP 24)  

## Assigned Requirements

| FR | Requirement | Priority |
|----|-------------|----------|
| FR-02 | Batch selection | Must |
| FR-05 | Dyestuff lot | Must |
| FR-06 | Container | Must |
| FR-10 | Target quantity | Must |
| FR-11 | Remaining quantity | Must |
| FR-12 | Tolerance / result states | Must |
| FR-13 | Confirmation | Must |
| FR-14 | Overweight | Must |
| FR-15 | Component progression | Must |
| FR-16 | Batch completion | Must |
| FR-19 | Operator traceability | Must |
| FR-20 | Failure handling orchestration | Must |
| FR-21 | Completed-batch summary | Must |
| FR-22 | Review after refresh | Must |

## Domain Concepts

| Entity | Description |
|--------|-------------|
| WeighingSession | Batch + operator + component states |
| WeighingRecord | Persisted confirm with status |
| ResultState | underweight / within_range / overweight |
| BatchSummaryView | Per-component required/actual/final status |

## Dependencies

### Depends On
| Unit | Reason |
|------|--------|
| 001-orgatex-integration | Queue/recipe/consumption |
| 002-scale-integration | Weight, tare, scale choice |
| 003-station-peripherals | Scan verify, tickets |

### Depended By
| Unit | Reason |
|------|--------|
| 005-weighingms-ui | Consumes weighing APIs / session endpoints |

## Technical Context

- TypeScript domain services; Express application API over adapters  
- Persistence: in-memory + JSON file  
- **Bolt type**: **DDD Construction Bolt**  

## Success Criteria

- [ ] Yellow RGB band demo (93.4 no … 94.6 no)  
- [ ] Five-component progression with locked completed  
- [ ] Records survive refresh  
- [ ] Incomplete batch cannot complete  
- [ ] Consumption + ticket invoked at completion via adapters  

## Notes

Highest domain complexity unit; integrations stay thin and separate.
