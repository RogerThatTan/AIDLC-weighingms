---
step: 24
bolt: 004-weighing-station
status: decided
selected_option: B
decided_at: 2026-10-29T10:06:00Z
---

# STEP 24 — Overshoot decision

## Observed problem

The operator can dispense above the component **max** (overshoot / overweight). The supplied prototype shows a surplus panel and suggests recalculating remaining component targets. That recalculation is a **business question**, not an FCI-approved production rule. Silently copying the prototype would invent policy.

## Business rule (approved for this training build)

**Option B — Block + recover + explicit “compensation disabled” panel.**

1. When live net weight is **overweight** (`actual > max`):
   - Show a distinct overweight / surplus state (educational surplus vs target and/or vs max is allowed).
   - Show an explicit panel/message that **recipe compensation / remaining-target recalculation is disabled** for this training implementation.
   - **Normal Confirm remains disabled.**
2. **Recovery:** the operator **removes surplus** (material out of the container / off the pan) until the live weight returns **within range** (`min ≤ actual ≤ max`). Confirm then enables under normal FR-13 rules.
3. **Re-tare restriction (amended on Design approval):** Re-tare is allowed **only when net weight is near zero** (empty container / container swap). Otherwise reject with a clear message. This prevents hiding **both overshoot and underweight** by resetting the net weight.
4. **Quit** abandons the current attempt and leaves the **component unconfirmed** (progress unchanged: still current/outstanding as appropriate; no WeighingRecord for that attempt).
5. **No automatic recipe recalculation** of remaining components.
6. **Supervisor authorised out-of-tolerance exception** remains **UNRESOLVED** and **out of scope** — do not implement; keep on the unresolved list.

## Implementation (Design / later Implement)

- Domain: `OvershootPolicy` Option B; `ConfirmPolicy` denies overweight/underweight; `TareGuard` allows tare only when net is near zero.
- Application: weigh-screen commands — evaluate weight, attempt tare (may fail), quit component attempt, confirm when within range.
- UI (bolt 006): surplus + “compensation disabled” copy; Confirm disabled when overweight; Re-tare control disabled/error when overweight; Quit does not complete component.
- Persistence: no overweight confirm records in normal flow; `WeighingRecord.weighingResult` / status retained for within_range confirms.

## Test

- Actual > max → result `overweight`; Confirm disabled; compensation panel present (or API flag for UI).
- Tare while net not near zero (including overweight or mid-underweight pour) → rejected with clear message; net not zeroed to fake a good state.
- Reduce weight to within band → Confirm enabled; confirm persists `weighingResult: within_range`.
- Quit while overweight → component remains unconfirmed; no completed progression.
- Assert **no** remaining-target recalculation side effects.
- Evidence later: `STEP-24-overshoot-test.png` / UI evidence when Implement+UI land — decision recorded now.
