---
bolt: 005-weighing-station
created: 2026-10-29T10:23:00Z
status: accepted
superseded_by: null
validation: checkpoint-adr
approved_at: 2026-10-29T10:25:00Z
---

# ADR-002: Idempotent write-back and print retries

## Context

Retries are required when OrgaTEX write-back or Dummy Printer fails (FR-20). A naive retry would duplicate consumption records in `consumption.json` or confuse ticket/consumption linkage. Model approval requires: retried write-back or print must **never** create a duplicate consumption record.

## Decision

1. **Stable idempotency key** per weighing session, e.g. `consumptionIdempotencyKey = sessionId` (or `sessionId:consumption`), stored on the session snapshot **before** the first write-back attempt.  
2. **Session flags as source of truth:**  
   - If `writeBackStatus === succeeded` and `consumptionId` is set → return existing result; **do not** call `OrgaTexPort.postConsumption` again.  
   - If retrying after `failed`/`pending`, call post with the **same** key; infrastructure/adapter must return the existing consumption id if one already exists for that key (no second append).  
3. **Print retries** never invoke consumption. If `printStatus === succeeded` and `ticketId` set → return existing ticket/preview; else call `PrinterPort` again. A new ticket id from 003 on reprint is allowed; consumption remains singular.  
4. Client cannot supply a new idempotency key to force a second write-back for the same session.

## Rationale

Session-scoped key + short-circuit on succeeded status is simple, testable, and aligns with existing JSON stores without requiring a full external idempotency service.

### Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|--------------|
| Always POST; dedupe only in OrgaTEX Dummy by batchId | Less session state | Multiple sessions on same batch could collide; weaker FR-22 story | Prefer session-scoped key |
| UUID per attempt | Unique requests | Defeats idempotency on retry | Rejected |

## Consequences

### Positive

- Safe STEP 26 retries; one consumption row per session  
- Print failures isolated from stock write-back  

### Negative

- Dummy adapter may need light idempotency support keyed by payload field  
- Tests must assert consumption count === 1 after N retries  

### Risks

- Crash after OrgaTEX success but before session flag update — mitigate by checking store for existing key on retry before append (Implement).  

## Related

- **Stories**: 007, 008, 009  
- **ADR-001**: Ordering A / failure states (when retries apply)  
- **Bolt 001**: `ConsumptionStore` / write-back failure fixtures  
