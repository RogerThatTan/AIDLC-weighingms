---
bolt: 005-weighing-station
created: 2026-10-29T10:23:00Z
status: accepted
superseded_by: null
validation: checkpoint-adr
approved_at: 2026-10-29T10:25:00Z
---

# ADR-003: Completed-batch summary persistence (FR-21 / FR-22)

## Context

FR-21 requires a completed-batch summary listing required, actual, and final status per component. FR-22 / NFR-04 require review after refresh. Bolt 004 already mandates gitignored session + weighing-record JSON snapshots. Completion/write-back/print state must survive refresh alongside that summary.

## Decision

1. **Source of truth for line items:** `WeighingRecord`s persisted for the session (actual, `weighingResult`, component identity) joined with session recipe lines (required target/min/max/unit).  
2. **`BatchSummaryBuilder`** produces summary DTO for API (`GET …/summary`, complete/write-back responses).  
3. **Persist on session snapshot** (extend `sessions.json`):  
   - Cached `summary` (optional but written at complete/write-back time)  
   - `writeBackStatus`, `printStatus`, `consumptionId`, `ticketId`, `consumptionIdempotencyKey`, `completionReady`, `completedAt`  
4. **On load/refresh:** if cached summary missing, **rebuild** from records + session components — never from hard-coded demo data.  
5. Summary endpoints must not invent actuals; incomplete components yield no “batch complete” success path (gate remains ADR-001).

## Rationale

Reuses bolt 004 ADR-004 persistence; keeps FR-21 honest to confirmed weighings; supports STEP 26 UI “CONFIRMED” only when write-back flags say so after reload.

### Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|--------------|
| Summary only ephemeral in memory | Less disk | Breaks FR-22 mid-complete | Rejected |
| Store summary only in consumption.json | One file | Couples UI summary to OrgaTEX store; weak before write-back | Rejected |

## Consequences

### Positive

- Refresh-safe STEP 26/27 status and FR-21 rows  
- Single builder for tests and API  

### Negative

- Session schema grows; migrations = recreate training data files  

### Risks

- Stale cached summary if records edited out-of-band — training system does not support editing confirmed records; rebuild-on-GET mitigates  

## Related

- **Stories**: 007 (summary + write-back), FR-21, FR-22  
- **Previous**: bolt 004 `adr-004-json-session-snapshot.md`  
- **Evidence targets**: `STEP-26-data.png`, session reload tests  
