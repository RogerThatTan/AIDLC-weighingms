---
id: 001-select-batch-start-session
unit: 004-weighing-station
intent: 001-assisted-dyestuff-weighing-station
status: complete
priority: must
created: 2026-10-29T08:52:00Z
assigned_bolt: null
implemented: true
requirements: [FR-02, FR-05, FR-06, FR-19]
---

# Story: 001-select-batch-start-session

## User Story

**As a** Operator
**I want** select a batch and start a weighing session with recipe loaded
**So that** I can weigh that batch's components

## Unit
`004-weighing-station`

## Requirements
FR-02, FR-05, FR-06, FR-19

## Acceptance Criteria

- [ ] **Given** queue available, **When** I select B-24187, **Then** session starts with recipe components, operator identity, and lot/container/tare fields available from recipe data
- [ ] **Given** OrgaTEX detail/recipe fails, **When** selecting, **Then** session does not start and error is surfaced

## UI/UX Impact
Navigates S1→S2 with crumb context.

## API Dependencies
Uses 001 batch/recipe APIs; session API as designed

## Test Expectations
Integration test select B-24187; failure path.

## Dependencies

### Requires
None (depends on 001 APIs existing)

## Out of Scope
- Implementation task breakdown (Bolt Plan / Construction)
