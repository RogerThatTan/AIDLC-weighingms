---
id: 001-select-batch-screen
unit: 005-weighingms-ui
intent: 001-assisted-dyestuff-weighing-station
status: complete
priority: must
created: 2026-10-29T08:52:00Z
assigned_bolt: null
implemented: true
requirements: [FR-01, FR-02, NFR-05]
---

# Story: 001-select-batch-screen

## User Story

**As a** Operator
**I want** use S1 to view queue and select B-24187
**So that** I enter weighing for that batch

## Unit
`005-weighingms-ui`

## Requirements
FR-01, FR-02, NFR-05

## Acceptance Criteria

- [ ] **Given** API queue, **When** opening S1, **Then** rows render from GET /api/batches (not hard-coded)
- [ ] **Given** I select B-24187, **When** confirmed, **Then** session start APIs run and S2 opens

## UI/UX Impact
Prototype S1 layout/behaviour.

## API Dependencies
GET /api/batches; session start from 004

## Test Expectations
UI/component test + Playwright select path.

## Dependencies

### Requires
None

## Out of Scope
- Implementation task breakdown (Bolt Plan / Construction)
