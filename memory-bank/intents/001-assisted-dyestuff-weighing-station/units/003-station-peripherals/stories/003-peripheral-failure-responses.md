---
id: 003-peripheral-failure-responses
unit: 003-station-peripherals
intent: 001-assisted-dyestuff-weighing-station
status: complete
priority: should
created: 2026-10-29T08:52:00Z
assigned_bolt: 003-station-peripherals
implemented: true
requirements: [FR-20]
---

# Story: 003-peripheral-failure-responses

## User Story

**As a** Operator
**I want** receive clear failures when scanner/printer Dummy is unavailable
**So that** UI can show safe errors

## Unit
`003-station-peripherals`

## Requirements
FR-20

## Acceptance Criteria

- [ ] **Given** printer down, **When** POST /api/tickets, **Then** error not success
- [ ] **Given** scanner down, **When** verify, **Then** error

## UI/UX Impact
S3/S2 error toasts/status.

## API Dependencies
Scanner/Printer error paths

## Test Expectations
API failure tests.

## Dependencies

### Requires
001-verify-material-scan, 002-print-ticket-from-supplied-payload

### Enables
- (see unit story order)

## Out of Scope
- Implementation task breakdown (Bolt Plan / Construction)
