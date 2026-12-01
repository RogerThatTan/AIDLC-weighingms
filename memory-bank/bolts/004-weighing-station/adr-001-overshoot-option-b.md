---
bolt: 004-weighing-station
created: 2026-10-29T10:09:00Z
status: accepted
superseded_by: null
---

# ADR-001: Overshoot training rule — Option B

## Context

Workbook STEP 24 and FR-14 require an explicit training rule for overweight/overshoot. The prototype suggests surplus compensation / remaining-target recalculation, which is not an FCI-approved business rule. Authorised supervisor exception for out-of-tolerance confirm remains unresolved.

## Decision

Adopt **Option B**: block normal Confirm when overweight; show surplus educationally; show an explicit **“compensation disabled”** panel; recovery is by removing surplus until within range; **no automatic recipe recalculation**; Quit leaves the component unconfirmed; supervisor OOT exception stays out of scope.

## Rationale

Option B matches FR-14 and story 006 without inventing FCI compensation policy, while remaining visually honest versus the prototype’s surplus panel.

### Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|--------------|
| A — Block + recover only | Simplest | Weaker prototype fidelity | Superseded by human choice of B |
| C — Manual compensation demo | Closest to prototype narrative | Extra scope/policy risk | Not selected; not required by FR-14 AC |

## Consequences

### Positive

- Clear training semantics for Confirm enablement  
- No silent adoption of undeclared compensation math  

### Negative

- UI must carry explicit “compensation disabled” copy (bolt 006)  
- Diverges from prototype’s “new targets” behaviour  

### Risks

- Operators may expect compensation — mitigated by explicit disabled messaging  

## Related

- **Stories**: 006-handle-overweight-block, 004-evaluate-result-states, 005-confirm-and-persist-weighing  
- **Evidence**: `evidence/STEP-24-overshoot/STEP-24-overshoot-decision.md`  
- **Previous ADRs**: none  
