---
id: 009-surface-integration-failures
unit: 004-weighing-station
intent: 001-assisted-dyestuff-weighing-station
status: complete
priority: must
created: 2026-10-29T08:52:00Z
assigned_bolt: null
implemented: true
requirements: [FR-20]
---

# Story: 009-surface-integration-failures

## User Story

**As a** Operator
**I want** see safe errors when OrgaTEX/scale/scanner/printer fail
**So that** I never get a false success

## Unit
`004-weighing-station`

## Requirements
FR-20

## Acceptance Criteria

- [ ] **Given** each adapter failure mode, **When** corresponding action runs, **Then** error surfaced and success UI suppressed

## UI/UX Impact
Error states on S1–S3.

## API Dependencies
001/002/003 error contracts

## Test Expectations
Failure matrix tests.

## Dependencies

### Requires
001-select-batch-start-session

## Out of Scope
- Implementation task breakdown (Bolt Plan / Construction)
