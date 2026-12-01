---
id: 005-confirm-and-persist-weighing
unit: 004-weighing-station
intent: 001-assisted-dyestuff-weighing-station
status: complete
priority: must
created: 2026-10-29T08:52:00Z
assigned_bolt: null
implemented: true
requirements: [FR-13, FR-22]
---

# Story: 005-confirm-and-persist-weighing

## User Story

**As a** Operator
**I want** confirm a within-range weighing and persist the record including status
**So that** traceability survives refresh

## Unit
`004-weighing-station`

## Requirements
FR-13, FR-22

## Acceptance Criteria

- [ ] **Given** within_range, **When** confirm, **Then** record stores actualWeight, weighingResult/status, operator, component, lot, container, tare, scale, timestamp, batchId, target, min, max
- [ ] **Given** underweight or overweight, **When** confirm attempted, **Then** rejected
- [ ] **Given** confirmed records, **When** process reloads JSON, **Then** records are reviewable

## UI/UX Impact
OK enabled only in-range; progress advances.

## API Dependencies
Persistence JSON+memory; uses 002 scale id/tare snapshot

## Test Expectations
Persist + reload tests; reject OOT confirm.

## Dependencies

### Requires
004-evaluate-result-states

## Out of Scope
- Implementation task breakdown (Bolt Plan / Construction)
