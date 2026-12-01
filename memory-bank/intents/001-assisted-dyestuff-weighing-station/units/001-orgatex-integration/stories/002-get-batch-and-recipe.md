---
id: 002-get-batch-and-recipe
unit: 001-orgatex-integration
intent: 001-assisted-dyestuff-weighing-station
status: complete
priority: must
created: 2026-10-29T08:52:00Z
assigned_bolt: 001-orgatex-integration
implemented: true
requirements: [FR-03]
---

# Story: 002-get-batch-and-recipe

## User Story

**As a** Operator
**I want** load batch detail and five-component recipe for a selected batch
**So that** weighing can start with targets, ranges, lots, containers, tares

## Unit
`001-orgatex-integration`

## Requirements
FR-03

## Acceptance Criteria

- [ ] **Given** batch B-24187, **When** GET /api/batches/B-24187 and GET .../recipe, **Then** detail and five components (Blue→Soda) with target/unit/min-max-or-tol/lot/container/tare/scale inputs are returned
- [ ] **Given** unknown batchId, **When** GET detail/recipe, **Then** not-found error

## UI/UX Impact
S2 recipe rail + meta fields driven by recipe payload.

## API Dependencies
GET /api/batches/:id; GET /api/batches/:id/recipe

## Test Expectations
API tests for B-24187 seed; 404 path.

## Dependencies

### Requires
001-list-batch-queue

### Enables
- (see unit story order)

## Out of Scope
- Implementation task breakdown (Bolt Plan / Construction)
