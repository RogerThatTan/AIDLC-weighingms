---
bolt: 004-weighing-station
created: 2026-10-29T10:09:00Z
status: accepted
superseded_by: null
---

# ADR-003: Hexagonal ports for OrgaTEX / Scale / Scanner

## Context

Bolts 001–003 already ship Dummy HTTP adapters. The weighing domain (004) must orchestrate batch/recipe load, scale selection/weight/tare, and optional scan verify without embedding Dummy HTTP or UI concerns in domain policies, and without creating a circular dependency on bolt 005/006.

## Decision

Implement **hexagonal architecture**: domain + application use-cases depend on **ports** (`OrgaTexPort`, `ScalePort`, `ScannerPort`, session/record repositories). Infrastructure adapters wrap existing Dummy integrations. Presentation for 004 is an Express `/api/sessions*` API; React HMI stays bolt 006.

## Rationale

Preserves testability of tolerance/confirm/progression/overshoot rules; keeps caller-supplied scale selection (`target`+`unit` only); allows swapping Dummy for future real adapters at the port boundary (NFR-06 theme).

### Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|--------------|
| Domain calls Express routes internally | Fast to wire | Tight coupling, hard unit tests | Rejected |
| UI calls Dummy APIs only, no domain API | Less server code | Duplicates FR rules in React | Violates domain ownership for 004 |
| Shared kernel importing Dummy classes | Convenient | Breaks portability | Rejected |

## Consequences

### Positive

- Domain table tests without HTTP  
- Clear dependency direction 004 → ports → 001/002/003 adapters  

### Negative

- Extra adapter/mapping layer  

### Risks

- Port drift from Dummy DTOs — mitigate with thin mappers and contract tests  

## Related

- **Stories**: 001–006  
- **Standards**: adapter boundary / Dummy training contracts  
- **Previous ADRs**: none  
