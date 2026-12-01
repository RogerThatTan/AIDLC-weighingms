---
id: 001-list-scales-and-status
unit: 002-scale-integration
intent: 001-assisted-dyestuff-weighing-station
status: complete
priority: must
created: 2026-10-29T08:52:00Z
assigned_bolt: 002-scale-integration
implemented: true
requirements: [FR-09]
---

# Story: 001-list-scales-and-status

## User Story

**As a** System
**I want** list precision and floor scales with readiness
**So that** the station can choose and poll a healthy scale

## Unit
`002-scale-integration`

## Requirements
FR-09

## Acceptance Criteria

- [ ] **Given** Dummy Scale up, **When** GET /api/scales, **Then** precision and floor scales are listed with status

## UI/UX Impact
Strip/scale badge can reflect READY/fault from API.

## API Dependencies
GET /api/scales; GET /api/scales/:id/status

## Test Expectations
API test two scales.

## Dependencies

### Requires
None

### Enables
- (see unit story order)

## Out of Scope
- Implementation task breakdown (Bolt Plan / Construction)
