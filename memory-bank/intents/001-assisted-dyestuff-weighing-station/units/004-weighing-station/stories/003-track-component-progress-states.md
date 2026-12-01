---
id: 003-track-component-progress-states
unit: 004-weighing-station
intent: 001-assisted-dyestuff-weighing-station
status: complete
priority: must
created: 2026-10-29T08:52:00Z
assigned_bolt: null
implemented: true
requirements: [FR-15]
---

# Story: 003-track-component-progress-states

## User Story

**As a** Operator
**I want** see and advance completed, current, and outstanding components
**So that** I know weighing progress across the recipe

## Unit
`004-weighing-station`

## Requirements
FR-15

## Acceptance Criteria

- [ ] **Given** a session, **When** viewing progress, **Then** each component is completed, current, or outstanding
- [ ] **Given** a completed component, **When** I try to reopen it, **Then** it remains locked

## UI/UX Impact
S2 recipe rail states + N of 5.

## API Dependencies
Session state API

## Test Expectations
Domain tests for state machine.

## Dependencies

### Requires
001-select-batch-start-session

## Out of Scope
- Implementation task breakdown (Bolt Plan / Construction)
