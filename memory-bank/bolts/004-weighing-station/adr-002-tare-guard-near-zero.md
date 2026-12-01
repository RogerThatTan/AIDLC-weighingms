---
bolt: 004-weighing-station
created: 2026-10-29T10:09:00Z
status: accepted
superseded_by: null
---

# ADR-002: TareGuard — tare only when net near zero

## Context

Re-tare could be abused to zero a non-empty pan and hide an invalid weighing state (overshoot above max or underweight mid-pour), then Confirm falsely.

An earlier draft blocked tare only when `actual > max`. Design approval tightened the rule to cover underweight hide paths as well.

## Decision

**TareGuard:** allow ScalePort.tare **only when net weight is near zero** (empty container / container-swap intent). Otherwise reject with a clear domain/API error (`TARE_BLOCKED_NOT_EMPTY`) and do not call the scale tare. Near-zero epsilon is a documented training constant (scale-class aware if needed).

## Rationale

Near-zero gating is the only simple rule that prevents both overshoot and underweight “tare to hide” without implementing unresolved supervisor overrides.

### Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|--------------|
| Block tare only when overweight | Simpler | Still allows tare to erase underweight pour | Rejected on Design amendment |
| Always allow tare | Matches naive scale UX | Hides OOT states | Unsafe for training integrity |
| Soft-disable in UI only | Easy | Client could bypass | Must enforce in domain/API |

## Consequences

### Positive

- Protects Confirm integrity for under and over states  
- Aligns tare with empty-container / swap workflow  

### Negative

- Operators must empty/remove material before re-tare; stricter than prototype Re-tare button  

### Risks

- Epsilon mis-tune — mitigate with configurable constant + tests on both scales  

## Related

- **Stories**: 005-confirm-and-persist-weighing, 006-handle-overweight-block  
- **Standards**: weighing integrity / FR-13 confirm path  
- **Previous ADRs**: ADR-001  
