---
id: 002-pass-target-to-scale-selection
unit: 004-weighing-station
intent: 001-assisted-dyestuff-weighing-station
status: complete
priority: must
created: 2026-10-29T08:52:00Z
assigned_bolt: null
implemented: true
requirements: [FR-08, FR-10]
---

# Story: 002-pass-target-to-scale-selection

## User Story

**As a** System
**I want** pass current component target+unit into scale selection
**So that** correct scale is chosen without 002 reading recipe

## Unit
`004-weighing-station`

## Requirements
FR-08, FR-10

## Acceptance Criteria

- [ ] **Given** active Yellow RGB 94 g, **When** session requests scale selection, **Then** 002 is invoked with target/unit only and precision scale returned
- [ ] **Given** Sodium Sulphate 24 kg, **When** selecting scale, **Then** floor scale returned

## UI/UX Impact
S2 scale badge updates per component.

## API Dependencies
002 selectScale({target,unit})

## Test Expectations
Unit test session→scale selection inputs.

## Dependencies

### Requires
001-select-batch-start-session

## Out of Scope
- Implementation task breakdown (Bolt Plan / Construction)
