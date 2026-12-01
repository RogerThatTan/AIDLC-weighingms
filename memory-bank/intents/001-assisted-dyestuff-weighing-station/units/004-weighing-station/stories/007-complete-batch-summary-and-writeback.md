---
id: 007-complete-batch-summary-and-writeback
unit: 004-weighing-station
intent: 001-assisted-dyestuff-weighing-station
status: complete
priority: must
created: 2026-10-29T08:52:00Z
assigned_bolt: null
implemented: true
requirements: [FR-16, FR-17, FR-21]
---

# Story: 007-complete-batch-summary-and-writeback

## User Story

**As a** Operator
**I want** complete the batch when all components done, see summary, and post consumption
**So that** batch is closed with OrgaTEX Dummy write-back

## Unit
`004-weighing-station`

## Requirements
FR-16, FR-17, FR-21

## Acceptance Criteria

- [ ] **Given** outstanding components remain, **When** complete attempted, **Then** blocked
- [ ] **Given** 5/5 complete, **When** complete batch, **Then** summary lists required/actual/final status per component and POST consumption via 001

## UI/UX Impact
S3 summary rows; OrgaTEX confirmed on success.

## API Dependencies
001 POST consumption; summary DTO

## Test Expectations
E2E/domain: incomplete block; complete posts.

## Dependencies

### Requires
005-confirm-and-persist-weighing

## Out of Scope
- Implementation task breakdown (Bolt Plan / Construction)
