---
id: 004-tare-scale
unit: 002-scale-integration
intent: 001-assisted-dyestuff-weighing-station
status: complete
priority: must
created: 2026-10-29T08:52:00Z
assigned_bolt: 002-scale-integration
implemented: true
requirements: [FR-07]
---

# Story: 004-tare-scale

## User Story

**As a** Operator
**I want** tare the selected scale
**So that** net weight path resets for the component

## Unit
`002-scale-integration`

## Requirements
FR-07

## Acceptance Criteria

- [ ] **Given** active scale, **When** POST /api/scales/:id/tare, **Then** success and subsequent weight reflects tared net path

## UI/UX Impact
Re-tare control on S2.

## API Dependencies
POST /api/scales/:id/tare

## Test Expectations
API test tare then weight.

## Dependencies

### Requires
003-poll-live-weight

### Enables
- (see unit story order)

## Out of Scope
- Implementation task breakdown (Bolt Plan / Construction)
