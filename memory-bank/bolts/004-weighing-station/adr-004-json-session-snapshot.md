---
bolt: 004-weighing-station
created: 2026-10-29T10:09:00Z
status: accepted
superseded_by: null
---

# ADR-004: JSON persistence for weighing records + required session snapshot

## Context

FR-13/FR-22 and NFR-04 require confirmed weighings to survive refresh/reload. A mid-batch browser or process refresh must restore **current component**, **progress** (completed/current/outstanding), and **completed records**. Ephemeral memory-only sessions would break training demos.

## Decision

Persist **both**:

1. `data/weighing-records.json` — append-only confirmed records including `operator` and `weighingResult`  
2. `data/sessions.json` — **required** session snapshots (not optional)

Both are **runtime gitignored** files. In-memory caches hydrate from these files on startup. Session start and every confirm/quit/scale-select that changes progress updates the snapshot.

## Rationale

Matches the approved memory+JSON data stack used for consumption/tickets; satisfies mid-batch resume without introducing a database for the training app.

### Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|--------------|
| Memory-only sessions | Simple | Fails FR-22 mid-batch refresh | Rejected on Design amendment |
| SQLite/Postgres | Stronger queries | Out of approved training stack | Rejected for V1 lab |
| Records only, rebuild session from records | Fewer files | Ambiguous current/outstanding without extra state | Insufficient alone |

## Consequences

### Positive

- Refresh restores operator session context and progress  
- Confirm audit trail durable  

### Negative

- Two JSON files to keep consistent; Implement must write snapshot on state changes  

### Risks

- Partial write corruption — mitigate with write-temp-and-rename or single-threaded Express access in training  

## Related

- **Stories**: 001-select-batch-start-session, 005-confirm-and-persist-weighing  
- **Requirements**: FR-19, FR-22, NFR-04  
- **Previous ADRs**: ADR-003  
