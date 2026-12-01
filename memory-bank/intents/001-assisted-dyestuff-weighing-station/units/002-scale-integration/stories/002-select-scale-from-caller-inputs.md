---
id: 002-select-scale-from-caller-inputs
unit: 002-scale-integration
intent: 001-assisted-dyestuff-weighing-station
status: complete
priority: must
created: 2026-10-29T08:52:00Z
assigned_bolt: 002-scale-integration
implemented: true
requirements: [FR-08]
---

# Story: 002-select-scale-from-caller-inputs

## User Story

**As a** System
**I want** select precision vs floor using configurable threshold and caller-supplied target+unit
**So that** 002 has no recipe fetch dependency

## Unit
`002-scale-integration`

## Requirements
FR-08

## Acceptance Criteria

- [ ] **Given** precisionMaxKg=3 (config), **When** selectScale(target=94, unit=g), **Then** precision scale (0.094 kg ≤ 3)
- [ ] **Given** same config, **When** selectScale(target=24, unit=kg), **Then** floor scale
- [ ] **Given** target=3 unit=kg, **When** selectScale, **Then** precision (exact boundary lab rule)
- [ ] **Given** only threshold config available to 002, **When** selecting, **Then** 002 does not call OrgaTEX/recipe APIs

## UI/UX Impact
Scale badge text comes from selection result passed through weighing/UI.

## API Dependencies
Internal/API selectScale({target,unit}); config precisionMaxKg

## Test Expectations
Unit tests for g/kg and boundary; assert no orgatex client usage.

## Dependencies

### Requires
001-list-scales-and-status

### Enables
- (see unit story order)

## Out of Scope
- Implementation task breakdown (Bolt Plan / Construction)
