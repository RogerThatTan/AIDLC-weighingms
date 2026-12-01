---
id: 005-no-hardcoded-scenario-data
unit: 005-weighingms-ui
intent: 001-assisted-dyestuff-weighing-station
status: complete
priority: must
created: 2026-10-29T08:52:00Z
assigned_bolt: null
implemented: true
requirements: [NFR-05, FR-01, FR-08, FR-12]
---

# Story: 005-no-hardcoded-scenario-data

## User Story

**As a** Developer/Operator
**I want** load batches, tolerances, and thresholds only from APIs/config
**So that** lab integrations stay real HTTP boundaries

## Unit
`005-weighingms-ui`

## Requirements
NFR-05, FR-01, FR-08, FR-12

## Acceptance Criteria

- [ ] **Given** UI source, **When** inspected/tested, **Then** no embedded batches[] or Yellow RGB 94±0.5 magic numbers in components

## UI/UX Impact
All three screens data-driven.

## API Dependencies
All /api reads

## Test Expectations
Static analysis or unit guardrails optional; manual review AC.

## Dependencies

### Requires
001-select-batch-screen

## Out of Scope
- Implementation task breakdown (Bolt Plan / Construction)
