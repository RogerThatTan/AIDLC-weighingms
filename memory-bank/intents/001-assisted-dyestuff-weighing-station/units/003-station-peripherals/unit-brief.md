---
unit: 003-station-peripherals
intent: 001-assisted-dyestuff-weighing-station
phase: inception
status: complete
unit_type: backend
default_bolt_type: simple-construction-bolt
created: 2026-10-29T08:48:00Z
updated: 2026-10-29T08:48:00Z
---

# Unit Brief: Station Peripherals (Scanner + Printer)

## Purpose

Provide **scanner** and **printer** device boundaries via adapters and Dummy implementations, including ticket generation (`POST /api/tickets`).

## Scope

### In Scope
- `ScannerAdapter` + Dummy scan events (batch id / material code)  
- Material identity check support against expected component code  
- `PrinterAdapter` + Dummy `POST /api/tickets`  
- Ticket payload fields aligned to prototype (batch, order, machine, shade, date, operator, components tgt/act, barcode)  
- Peripheral failure responses  

### Out of Scope
- Ticket legal/layout ownership (unresolved Q18) — training fields only  
- Weighing domain confirm rules  
- Scale / OrgaTEX  

## Assigned Requirements

| FR | Requirement | Priority |
|----|-------------|----------|
| FR-04 | Component identification | Must |
| FR-18 | Ticket generation | Must |

## Dependencies

### Depends On
None. Ticket API accepts a **caller-supplied payload** (assembled by `004`). This unit does **not** depend on `004` and does not load weighing records.

### Depended By
| Unit | Reason |
|------|--------|
| 004-weighing-station | Identity verify; ticket after completion |
| 005-weighingms-ui | Preview / print actions |

### External Dependencies
| System | Purpose | Risk |
|--------|---------|------|
| Scanner / Printer (conceptual) | Devices | Moderate |
| Dummy Scanner / Printer | Training | Low |

## Technical Context

- Express + adapters; **Simple Construction Bolt**  

## Success Criteria

- [ ] Scan mismatch can be reported to caller  
- [ ] Ticket POST returns previewable payload  
- [ ] Printer failure is distinguishable from success  

## Notes

Covers workbook “Ticket & Printing” plus Scanner without creating screen-based units.
