---
id: 002-print-ticket-from-supplied-payload
unit: 003-station-peripherals
intent: 001-assisted-dyestuff-weighing-station
status: complete
priority: must
created: 2026-10-29T08:52:00Z
assigned_bolt: 003-station-peripherals
implemented: true
requirements: [FR-18]
---

# Story: 002-print-ticket-from-supplied-payload

## User Story

**As a** Operator
**I want** print/preview a ticket from a complete payload supplied by the caller
**So that** 003 does not load weighing session data

## Unit
`003-station-peripherals`

## Requirements
FR-18

## Acceptance Criteria

- [ ] **Given** a full ticket DTO (batch, components target/actual, operator, etc.), **When** POST /api/tickets, **Then** 200 with previewable ticket
- [ ] **Given** 003 implementation, **When** printing, **Then** it does not call 004 or read weighing JSON itself

## UI/UX Impact
S3 ticket card/preview from response.

## API Dependencies
POST /api/tickets

## Test Expectations
API test with fixture payload; architectural test/doc that 003 has no 004 import.

## Dependencies

### Requires
None

### Enables
- (see unit story order)

## Out of Scope
- Implementation task breakdown (Bolt Plan / Construction)
