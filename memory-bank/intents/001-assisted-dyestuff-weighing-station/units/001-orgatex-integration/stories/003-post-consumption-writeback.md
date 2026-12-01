---
id: 003-post-consumption-writeback
unit: 001-orgatex-integration
intent: 001-assisted-dyestuff-weighing-station
status: complete
priority: must
created: 2026-10-29T08:52:00Z
assigned_bolt: 001-orgatex-integration
implemented: true
requirements: [FR-17]
---

# Story: 003-post-consumption-writeback

## User Story

**As a** System
**I want** accept actual consumption for a completed batch
**So that** OrgaTEX Dummy stores training write-back for demo

## Unit
`001-orgatex-integration`

## Requirements
FR-17

## Acceptance Criteria

- [ ] **Given** valid consumption payload for B-24187, **When** POST /api/batches/B-24187/consumption, **Then** 200 and record is inspectable
- [ ] **Given** Dummy OrgaTEX failure, **When** POST consumption, **Then** error (no false success)

## UI/UX Impact
S3 shows Written to OrgaTEX only when caller reports success.

## API Dependencies
POST /api/batches/:id/consumption

## Test Expectations
API test persist + failure.

## Dependencies

### Requires
002-get-batch-and-recipe

### Enables
- (see unit story order)

## Out of Scope
- Implementation task breakdown (Bolt Plan / Construction)
