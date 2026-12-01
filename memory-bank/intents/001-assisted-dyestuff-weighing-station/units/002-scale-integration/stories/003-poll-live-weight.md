---
id: 003-poll-live-weight
unit: 002-scale-integration
intent: 001-assisted-dyestuff-weighing-station
status: complete
priority: must
created: 2026-10-29T08:52:00Z
assigned_bolt: 002-scale-integration
implemented: true
requirements: [FR-09]
---

# Story: 003-poll-live-weight

## User Story

**As a** Operator
**I want** read current net weight for a scale id
**So that** guided weighing can update Weighed now

## Unit
`002-scale-integration`

## Requirements
FR-09

## Acceptance Criteria

- [ ] **Given** selected scaleId, **When** GET /api/scales/:id/weight repeatedly, **Then** numeric weight+unit returned

## UI/UX Impact
S2 live cell updates via polling.

## API Dependencies
GET /api/scales/:id/weight

## Test Expectations
API contract test; poll smoke.

## Dependencies

### Requires
001-list-scales-and-status

### Enables
- (see unit story order)

## Out of Scope
- Implementation task breakdown (Bolt Plan / Construction)
