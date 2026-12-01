---
last_updated: 2026-10-29T10:28:00Z
total_decisions: 7
---

# Decision Index

This index tracks all Architecture Decision Records (ADRs) created during Construction bolts.
Use this to find relevant prior decisions when working on related features.

## How to Use

**For Agents**: Scan the "Read when" fields below to identify decisions relevant to your current task. Before implementing new features, check if existing ADRs constrain or guide your approach. Load the full ADR for matching entries.

**For Humans**: Browse decisions chronologically or search for keywords. Each entry links to the full ADR with complete context, alternatives considered, and consequences.

---

## Decisions

### ADR-003: Completed-batch summary persistence (FR-21 / FR-22)
- **Status**: accepted
- **Date**: 2026-10-29
- **Bolt**: 005-weighing-station
- **Path**: `bolts/005-weighing-station/adr-003-completed-summary-persistence.md`
- **Summary**: Summary required/actual/final status built from WeighingRecords; cached on session snapshot and rebuildable on refresh with write-back/print flags.
- **Read when**: Implementing complete/summary APIs, FR-21/22 refresh, or STEP 26 data evidence

### ADR-002: Idempotent write-back and print retries
- **Status**: accepted
- **Date**: 2026-10-29
- **Bolt**: 005-weighing-station
- **Path**: `bolts/005-weighing-station/adr-002-idempotent-retries.md`
- **Summary**: Session idempotency key + succeeded short-circuit; retries must never duplicate consumption; print retries never re-post consumption.
- **Read when**: Implementing complete/writeback/print retries or consumption dedupe

### ADR-001: Completion ordering A — write-back before print
- **Status**: accepted
- **Date**: 2026-10-29
- **Bolt**: 005-weighing-station
- **Path**: `bolts/005-weighing-station/adr-001-ordering-a-writeback-print.md`
- **Summary**: complete → OrgaTEX write-back → print; pending/failed write-back blocks print; print failure after success retries print only.
- **Read when**: Implementing batch complete, STEP 26/27 flow, or FR-20 completion errors

### ADR-004: JSON persistence for weighing records + required session snapshot
- **Status**: accepted
- **Date**: 2026-10-29
- **Bolt**: 004-weighing-station (weighing-station)
- **Path**: `bolts/004-weighing-station/adr-004-json-session-snapshot.md`
- **Summary**: Mid-batch refresh must restore progress and records under FR-22/NFR-04. Persist gitignored `weighing-records.json` and required `sessions.json` snapshots hydrated to memory.
- **Read when**: Implementing session resume, confirm persistence, FR-22 refresh, or runtime JSON stores for weighing

### ADR-003: Hexagonal ports for OrgaTEX / Scale / Scanner
- **Status**: accepted
- **Date**: 2026-10-29
- **Bolt**: 004-weighing-station (weighing-station)
- **Path**: `bolts/004-weighing-station/adr-003-hexagonal-ports.md`
- **Summary**: Weighing domain must use Dummy integrations without coupling to HTTP/UI. Depend on OrgaTexPort/ScalePort/ScannerPort and repository ports; adapt bolts 001–003 behind infrastructure.
- **Read when**: Wiring weighing use-cases to Dummy APIs, designing ports/adapters, or testing domain without Express

### ADR-002: TareGuard — tare only when net near zero
- **Status**: accepted
- **Date**: 2026-10-29
- **Bolt**: 004-weighing-station (weighing-station)
- **Path**: `bolts/004-weighing-station/adr-002-tare-guard-near-zero.md`
- **Summary**: Re-tare could hide overshoot or underweight. Allow tare only when net is near zero; otherwise reject with a clear error and do not call scale tare.
- **Read when**: Implementing tare, Confirm integrity, overshoot recovery, or scale guard rules

### ADR-001: Overshoot training rule — Option B
- **Status**: accepted
- **Date**: 2026-10-29
- **Bolt**: 004-weighing-station (weighing-station)
- **Path**: `bolts/004-weighing-station/adr-001-overshoot-option-b.md`
- **Summary**: Prototype compensation is not an approved FCI rule. Use Option B: block Confirm when overweight, show compensation-disabled panel, recover by removing surplus, no auto recalc, supervisor exception out of scope.
- **Read when**: Implementing overweight UI/domain policy, STEP 24 overshoot, or confirm enablement rules
