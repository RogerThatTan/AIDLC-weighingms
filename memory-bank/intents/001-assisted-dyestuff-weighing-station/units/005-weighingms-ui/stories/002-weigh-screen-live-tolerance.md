---
id: 002-weigh-screen-live-tolerance
unit: 005-weighingms-ui
intent: 001-assisted-dyestuff-weighing-station
status: complete
priority: must
created: 2026-10-29T08:52:00Z
assigned_bolt: null
implemented: true
requirements: [FR-07, FR-09, FR-10, FR-11, FR-12, FR-13, FR-14, NFR-02, NFR-05]
---

# Story: 002-weigh-screen-live-tolerance

## User Story

**As a** Operator
**I want** see live weight, remaining, target, min/max band, and confirm gating
**So that** I can dispense into range safely

## Unit
`005-weighingms-ui`

## Requirements
FR-07, FR-09, FR-10, FR-11, FR-12, FR-13, FR-14, NFR-02, NFR-05

## Acceptance Criteria

- [ ] **Given** S2 active component, **When** polling weight, **Then** Weighed now updates ≤500ms interval config
- [ ] **Given** under/within/over, **When** rendering, **Then** status/confirm match domain states; Re-tare calls tare API

## UI/UX Impact
Prototype S2 readout/bar/actions.

## API Dependencies
Weight/tare APIs; session evaluate/confirm

## Test Expectations
Playwright + unit for confirm disabled outside range.

## Dependencies

### Requires
001-select-batch-screen

## Out of Scope
- Implementation task breakdown (Bolt Plan / Construction)
