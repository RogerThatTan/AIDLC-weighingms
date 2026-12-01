---
id: 008-assemble-ticket-payload-and-print
unit: 004-weighing-station
intent: 001-assisted-dyestuff-weighing-station
status: complete
priority: must
created: 2026-10-29T08:52:00Z
assigned_bolt: null
implemented: true
requirements: [FR-18, FR-21]
---

# Story: 008-assemble-ticket-payload-and-print

## User Story

**As a** Operator
**I want** build the ticket payload from session records and submit it to peripherals
**So that** 003 prints without depending on 004

## Unit
`004-weighing-station`

## Requirements
FR-18, FR-21

## Acceptance Criteria

- [ ] **Given** completed batch, **When** print requested, **Then** 004 builds payload (batch, components target/actual, operator, …) and calls 003 POST /api/tickets
- [ ] **Given** this flow, **When** inspecting 003, **Then** 003 only receives payload (no reverse dependency)

## UI/UX Impact
S3 ticket preview from print response.

## API Dependencies
003 POST /api/tickets

## Test Expectations
Integration test payload fields; dependency direction.

## Dependencies

### Requires
007-complete-batch-summary-and-writeback

## Out of Scope
- Implementation task breakdown (Bolt Plan / Construction)
