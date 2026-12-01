---
id: 004-evaluate-result-states
unit: 004-weighing-station
intent: 001-assisted-dyestuff-weighing-station
status: complete
priority: must
created: 2026-10-29T08:52:00Z
assigned_bolt: null
implemented: true
requirements: [FR-10, FR-11, FR-12]
---

# Story: 004-evaluate-result-states

## User Story

**As a** Operator
**I want** classify live net weight against min/target/max
**So that** Confirm is only allowed when within range

## Unit
`004-weighing-station`

## Requirements
FR-10, FR-11, FR-12

## Acceptance Criteria

- [ ] **Given** Yellow RGB min 93.5 target 94.0 max 94.5, **When** weight is 93.4/93.5/94.0/94.5/94.6, **Then** states under/within/within/within/over and remaining computed vs target
- [ ] **Given** min/target/max from recipe data, **When** evaluating, **Then** no hard-coded band in domain constants for that demo

## UI/UX Impact
S2 status line, band, remaining, confirm enablement.

## API Dependencies
Reads weight from 002; range from session recipe

## Test Expectations
Table-driven domain tests for five weights.

## Dependencies

### Requires
002-pass-target-to-scale-selection, 003-track-component-progress-states

## Out of Scope
- Implementation task breakdown (Bolt Plan / Construction)
