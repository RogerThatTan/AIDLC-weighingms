---
bolt: 005-weighing-station
created: 2026-10-29T10:23:00Z
status: accepted
superseded_by: null
validation: checkpoint-adr
approved_at: 2026-10-29T10:25:00Z
---

# ADR-001: Completion ordering A — write-back before print

## Context

Workbook STEP 26 (OrgaTEX consumption) precedes STEP 27 (ticket print). Stories 007–008 and FR-16/17/18 require batch completion, write-back, and ticket generation without false success (FR-20). Partial failures must not leave ambiguous “done” states or print tickets for batches never accepted by OrgaTEX.

## Decision

Adopt **Ordering A**:

```text
complete (gate) → OrgaTEX write-back → print
```

### Explicit states and retry rules

| Situation | `writeBackStatus` | `printStatus` | Allowed actions |
|-----------|-------------------|---------------|-----------------|
| Before complete | `not_started` | `not_started` | Complete when 5/5 |
| Write-back in flight / failed | `pending` or `failed` | must stay `not_started` (no print) | **Retry write-back only** |
| Write-back succeeded | `succeeded` | `not_started` / `pending` / `failed` / `succeeded` | Print / retry print |
| Print failed after successful write-back | `succeeded` (unchanged) | `failed` | **Retry print only** — consumption stays written |

- Session reaches `status: completed` only after write-back **succeeded** (with `completionReady` set when the gate passes).
- API must never set `orgatexConfirmed` / UI “Written to OrgaTEX CONFIRMED” unless `writeBackStatus === succeeded`.
- Print endpoint returns `WRITEBACK_REQUIRED` if write-back is not succeeded.

## Rationale

Matches workbook sequence and human Model approval; prevents tickets for unposted consumption; makes FR-20 failure surfaces unambiguous.

### Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|--------------|
| B — Single atomic complete+print | Fewer clicks | Harder partial-failure semantics | Rejected by APPROVE MODEL (Ordering A) |
| Print before write-back | Faster ticket | OrgaTEX may never see batch | Violates STEP 26→27 and FR-17 primacy |

## Consequences

### Positive

- Clear STEP 26 then STEP 27 evidence path  
- Print never runs on failed/pending write-back  

### Negative

- Two operator (or API) steps after last confirm  
- UI (006) must surface both statuses  

### Risks

- Operator abandons after write-back before print — mitigated by durable session state + retry print  

## Related

- **Stories**: 007-complete-batch-summary-and-writeback, 008-assemble-ticket-payload-and-print, 009-surface-integration-failures  
- **Design**: `ddd-02-technical-design.md`  
- **Previous ADRs**: bolt 004 ADR-003 (ports), ADR-004 (session snapshot)  
