---
id: 001-list-batch-queue
unit: 001-orgatex-integration
intent: 001-assisted-dyestuff-weighing-station
status: complete
priority: must
created: 2026-10-29T08:52:00Z
assigned_bolt: 001-orgatex-integration
implemented: true
requirements: [FR-01]
---

# Story: 001-list-batch-queue

## User Story

**As a** Operator
**I want** retrieve the station batch queue from Dummy OrgaTEX
**So that** I can see released batches including B-24187

## Unit
`001-orgatex-integration`

## Requirements
FR-01

## Acceptance Criteria

- [ ] **Given** Dummy OrgaTEX is up, **When** GET /api/batches, **Then** queue includes B-24187, B-24188, B-24190, B-24191 with order/machine/shade/comp/status
- [ ] **Given** OrgaTEX Dummy is down, **When** GET /api/batches, **Then** a clear error is returned (no empty silent 200 with fake success)

## UI/UX Impact
S1 queue table populated from API (no hard-coded array in UI).

## API Dependencies
GET /api/batches

## Test Expectations
API test: seeded queue shape; failure path returns non-success.

## Dependencies

### Requires
None

### Enables
- (see unit story order)

## Out of Scope
- Implementation task breakdown (Bolt Plan / Construction)
