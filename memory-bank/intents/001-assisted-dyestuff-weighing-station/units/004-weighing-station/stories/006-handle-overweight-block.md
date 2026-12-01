---
id: 006-handle-overweight-block
unit: 004-weighing-station
intent: 001-assisted-dyestuff-weighing-station
status: complete
priority: must
created: 2026-10-29T08:52:00Z
assigned_bolt: null
implemented: true
requirements: [FR-14]
---

# Story: 006-handle-overweight-block

## User Story

**As a** Operator
**I want** see overweight state and be blocked from normal confirm
**So that** overshoot cannot silently pass

## Unit
`004-weighing-station`

## Requirements
FR-14

## Acceptance Criteria

- [ ] **Given** actual > max, **When** viewing state, **Then** overweight indicated and confirm disabled
- [ ] **Given** overweight, **When** system runs, **Then** no automatic recipe recalculation

## UI/UX Impact
S2 surplus/over UI cues.

## API Dependencies
Domain only; optional 002 simulator over mode

## Test Expectations
Domain test overweight ⇒ confirm false.

## Dependencies

### Requires
004-evaluate-result-states

## Out of Scope
- Implementation task breakdown (Bolt Plan / Construction)
