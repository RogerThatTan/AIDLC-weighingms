---
id: 003-component-rail-and-scale-badge
unit: 005-weighingms-ui
intent: 001-assisted-dyestuff-weighing-station
status: complete
priority: must
created: 2026-10-29T08:52:00Z
assigned_bolt: null
implemented: true
requirements: [FR-08, FR-15, NFR-05]
---

# Story: 003-component-rail-and-scale-badge

## User Story

**As a** Operator
**I want** see completed/current/outstanding and automatic scale badge
**So that** I follow the five-component recipe with correct scale

## Unit
`005-weighingms-ui`

## Requirements
FR-08, FR-15, NFR-05

## Acceptance Criteria

- [ ] **Given** recipe session, **When** on S2, **Then** rail shows five components with state labels
- [ ] **Given** switch Yellow→Sodium Sulphate, **When** UI updates, **Then** scale badge moves precision→floor from API selection (not UI hard-code)

## UI/UX Impact
Prototype rail + scale badge.

## API Dependencies
Session + scale selection results

## Test Expectations
UI test scale switch.

## Dependencies

### Requires
002-weigh-screen-live-tolerance

## Out of Scope
- Implementation task breakdown (Bolt Plan / Construction)
