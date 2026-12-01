---
id: 004-confirm-print-screen
unit: 005-weighingms-ui
intent: 001-assisted-dyestuff-weighing-station
status: complete
priority: must
created: 2026-10-29T08:52:00Z
assigned_bolt: null
implemented: true
requirements: [FR-16, FR-17, FR-18, FR-21, NFR-05]
---

# Story: 004-confirm-print-screen

## User Story

**As a** Operator
**I want** see batch summary, OrgaTEX write-back status, and ticket preview
**So that** I finish the batch like the prototype S3

## Unit
`005-weighingms-ui`

## Requirements
FR-16, FR-17, FR-18, FR-21, NFR-05

## Acceptance Criteria

- [ ] **Given** batch complete, **When** opening S3, **Then** summary shows required/actual/status and write-back state
- [ ] **Given** print, **When** success, **Then** ticket preview shows prototype fields

## UI/UX Impact
Prototype S3 + ticket.

## API Dependencies
004 complete/summary/print APIs

## Test Expectations
Playwright happy-path to ticket.

## Dependencies

### Requires
003-component-rail-and-scale-badge

## Out of Scope
- Implementation task breakdown (Bolt Plan / Construction)
