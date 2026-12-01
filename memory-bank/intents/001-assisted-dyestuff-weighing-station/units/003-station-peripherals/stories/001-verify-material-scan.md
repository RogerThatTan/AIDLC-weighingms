---
id: 001-verify-material-scan
unit: 003-station-peripherals
intent: 001-assisted-dyestuff-weighing-station
status: complete
priority: must
created: 2026-10-29T08:52:00Z
assigned_bolt: 003-station-peripherals
implemented: true
requirements: [FR-04]
---

# Story: 001-verify-material-scan

## User Story

**As a** Operator
**I want** submit a scanned material code against an expected component code
**So that** wrong dyestuff is not silently accepted

## Unit
`003-station-peripherals`

## Requirements
FR-04

## Acceptance Criteria

- [ ] **Given** expected code DYE-4471, **When** scan matches, **Then** verify success
- [ ] **Given** mismatch, **When** scan verify, **Then** error (no silent ok)

## UI/UX Impact
S2 identity path; error visible in UI when wired.

## API Dependencies
Dummy Scanner verify API

## Test Expectations
API tests match/mismatch.

## Dependencies

### Requires
None

### Enables
- (see unit story order)

## Out of Scope
- Implementation task breakdown (Bolt Plan / Construction)
