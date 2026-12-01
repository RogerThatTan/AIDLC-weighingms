---
id: 005-weight-simulator-modes
unit: 002-scale-integration
intent: 001-assisted-dyestuff-weighing-station
status: complete
priority: must
created: 2026-10-29T08:52:00Z
assigned_bolt: 002-scale-integration
implemented: true
requirements: [FR-09, FR-12 (training support)]
---

# Story: 005-weight-simulator-modes

## User Story

**As a** Trainer/System
**I want** simulate gradual rise, below range, within range, and over range on the selected scale
**So that** tolerance and overshoot can be demonstrated

## Unit
`002-scale-integration`

## Requirements
FR-09, FR-12 (training support)

## Acceptance Criteria

- [ ] **Given** selected scale and component range context supplied to simulator, **When** run below/in/over modes, **Then** polled weights enter the corresponding regions
- [ ] **Given** precision vs floor scale selected, **When** simulating, **Then** behaviour/capacity is appropriate to that scale

## UI/UX Impact
Harness/demo controls may trigger simulator; product UI still polls weight API.

## API Dependencies
Simulator control endpoints or test hooks + weight GET

## Test Expectations
Automated tests for under/in/over landings.

## Dependencies

### Requires
003-poll-live-weight

### Enables
- (see unit story order)

## Out of Scope
- Implementation task breakdown (Bolt Plan / Construction)
