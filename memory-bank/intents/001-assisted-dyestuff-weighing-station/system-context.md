---
intent: 001-assisted-dyestuff-weighing-station
phase: inception
status: context-approved
created: 2026-10-29T08:44:00Z
updated: 2026-10-29T08:47:00Z
artifact: system-context
validation: approved
approved_at: 2026-10-29T08:47:00Z
---

# Assisted Dyestuff Weighing Station — System Context

> **AI-DLC status**: **SYSTEM CONTEXT APPROVED**.  
> Units / Stories / Bolts **not** started until instructed.  
> Conceptual systems (OrgaTEX, Scale, Scanner, Printer) are distinct from lab **Dummy** substitutes.

## System Overview

**WeighingMS** is the station application under construction: a React HMI + Express Dummy API layer that guides operators through recipe weighing.  

**OrgaTEX** remains the production MES that owns batch queue, recipes, and accepted consumption — WeighingMS does **not** replace it.  

In the **lab / training product**, OrgaTEX and devices are represented by **Dummy APIs** behind **adapter interfaces**. Dummy contracts are training-only and are **not** real SETEX/vendor protocols.

---

## Actors

### Human actors

| Actor | Type | Role |
|-------|------|------|
| **Operator** | Human | Primary user of the station HMI: select batch, weigh components, confirm in-range weights, request print |
| **Supervisor** | Human | Privileged actor for override / exception paths (authority and OOT exception policy remain partly unresolved) |

### System / device actors (conceptual)

| Actor | Type | Role |
|-------|------|------|
| **WeighingMS** | System (this product) | Guided weighing station; owns session UX, local weighing records, adapter orchestration |
| **OrgaTEX** | External system (conceptual) | MES: batch queue, recipe, consumption acceptance |
| **Scale** | Device (conceptual) | Precision and/or floor scale indicators: status, live weight, tare |
| **Scanner** | Device (conceptual) | Batch / material identity input |
| **Printer** | Device (conceptual) | Weighing ticket / label output |

### Training substitutes (lab only)

| Substitute | Stands in for | Implementation |
|------------|---------------|----------------|
| **Dummy OrgaTEX API** | OrgaTEX | Express routes + `OrgaTexAdapter` (training HTTP) |
| **Dummy Scale API** | Scale | Express routes + `ScaleAdapter` (polling + simulator) |
| **Dummy Scanner** | Scanner | Express/API + `ScannerAdapter` |
| **Dummy Printer** | Printer | Express `POST /api/tickets` + `PrinterAdapter` |

---

## Ownership

| Concern | Owner (conceptual) | Lab / V1 |
|---------|--------------------|----------|
| Batch scheduling & release | **OrgaTEX** | Dummy OrgaTEX seed data |
| Recipe / component targets & tolerances (min/target/max) | **OrgaTEX** (source of truth) | Dummy OrgaTEX / config |
| Scale-selection threshold config | Config / OrgaTEX master (FCI boundary unresolved) | Shared config + Dummy data |
| Live weight & tare physics | **Scale** device | Dummy Scale simulator |
| Scan events | **Scanner** | Dummy Scanner |
| Ticket rendering/print | **Printer** (+ content rules TBD) | Dummy Printer + preview |
| Guided UX, confirm gate, progression | **WeighingMS** | React + Zustand |
| Confirmed weighing records | **WeighingMS** (local durable store) | Express in-memory + JSON file |
| Posted consumption | Accepted by **OrgaTEX**; initiated by WeighingMS | Dummy OrgaTEX POST store |
| Operator session identity (lab) | **WeighingMS** (lab-simple) | Seed / local session |

---

## Integration boundaries

```text
                    ┌─────────────┐
                    │  Operator   │
                    │ Supervisor  │
                    └──────┬──────┘
                           │ HMI (browser)
                           v
                 ┌─────────────────────┐
                 │     WeighingMS      │
                 │  UI + domain +      │
                 │  adapters           │
                 └──────────┬──────────┘
                            │ adapter interfaces (lab: Dummy HTTP)
        ┌───────────────────┼───────────────────┐
        v                   v                   v
 ┌──────────────┐   ┌──────────────┐   ┌──────────────┐
 │ OrgaTEX      │   │ Scale        │   │ Scanner /    │
 │ (conceptual) │   │ (conceptual) │   │ Printer      │
 └──────▲───────┘   └──────▲───────┘   └──────▲───────┘
        │                  │                  │
        │     TRAINING SUBSTITUTES            │
        v                  v                  v
 ┌──────────────┐   ┌──────────────┐   ┌──────────────┐
 │ Dummy        │   │ Dummy Scale  │   │ Dummy        │
 │ OrgaTEX API  │   │ API          │   │ Scanner /    │
 │              │   │              │   │ Printer      │
 └──────────────┘   └──────────────┘   └──────────────┘
```

**Boundary rules:**
- UI talks to WeighingMS backend/`/api` only — **not** to invented real OrgaTEX URLs.
- All external I/O crosses **adapter interfaces**; Dummy implementations are swappable later.
- Thresholds/tolerances cross the OrgaTEX/config boundary into WeighingMS — **never hard-coded in UI**.
- Real device protocols are **out of scope** for V1 lab.

---

## Inbound data

| From (conceptual) | Via (lab) | Into WeighingMS | Purpose |
|-------------------|-----------|-----------------|---------|
| Operator / Supervisor | HMI | Commands (select, confirm, retare, quit, print, override request) | Drive session |
| OrgaTEX | Dummy OrgaTEX `GET /api/batches`, `.../:id`, `.../recipe` | Queue, batch context, recipe (targets, min/max or tol, lots, containers, tares, scale inputs) | FR-01…FR-08, FR-10–12 |
| Scale | Dummy Scale `GET .../weight`, `.../status` | Live net weight, readiness | FR-09, FR-12 |
| Scale | Dummy Scale `POST .../tare` response | Tare acknowledgement | FR-07 |
| Scanner | Dummy Scanner events | Batch id / material code scans | FR-02, FR-04 |
| (Persistence reload) | JSON file → memory | Prior weighing records | FR-22 |

---

## Outbound data

| From WeighingMS | To (conceptual) | Via (lab) | Payload theme |
|-----------------|-----------------|-----------|---------------|
| Confirmed weighings | Local store | JSON file + memory | actual, status/result, operator, lot, container, tare, scale, timestamps, min/target/max (FR-13) |
| Batch consumption | OrgaTEX | Dummy `POST /api/batches/:id/consumption` | Component actuals / traceability (FR-17) — **training contract** |
| Ticket | Printer | Dummy `POST /api/tickets` | Ticket fields for preview/print (FR-18) |
| UI feedback | Operator | HMI | Zones, summary, errors (FR-12, FR-20, FR-21) |

---

## Failure boundaries

| Failure | Boundary | Expected WeighingMS behaviour (FR-20) |
|---------|----------|----------------------------------------|
| Dummy OrgaTEX unreachable / 5xx on queue or recipe | OrgaTEX adapter | Visible error; do not enter weigh with empty silent data |
| Consumption POST fails | OrgaTEX write boundary | Do not show write-back success; keep local records |
| Scale unavailable / weight error | Scale adapter | Show fault; Confirm not enabled from fake-ok state |
| Scanner unavailable / mismatch | Scanner adapter | Visible error; no silent wrong-material confirm |
| Printer failure | Printer adapter | Error; ticket not marked printed |
| Underweight / overweight | Domain (WeighingMS) | Confirm disabled (normal flow); OOT authorised exception unresolved |
| Incomplete batch | Domain | Complete Batch blocked |
| Browser refresh | Persistence boundary | Records reload via API/JSON (FR-22) |

Failures of **real** OrgaTEX/devices are the same *logical* boundaries; only transports differ when Dummy is replaced.

---

## Context diagram

```mermaid
C4Context
    title System Context — WeighingMS (conceptual vs training)

    Person(operator, "Operator", "Primary station user")
    Person(supervisor, "Supervisor", "Override / privileged actions")

    System(weighingms, "WeighingMS", "Assisted dyestuff weighing station (UI + adapters + local records)")

    System_Ext(orgatex, "OrgaTEX MES", "Owns batch queue, recipes, consumption acceptance")
    System_Ext(scale, "Weighing Scale(s)", "Precision + floor indicators")
    System_Ext(scanner, "Barcode Scanner", "Batch / material identity")
    System_Ext(printer, "Ticket Printer", "Weighing ticket / label")

    System_Ext(dummyOrg, "Dummy OrgaTEX API", "Training substitute")
    System_Ext(dummyScale, "Dummy Scale API", "Training substitute + simulator")
    System_Ext(dummyScan, "Dummy Scanner", "Training substitute")
    System_Ext(dummyPrint, "Dummy Printer", "Training substitute")

    Rel(operator, weighingms, "Uses HMI")
    Rel(supervisor, weighingms, "Override / approve paths")

    Rel(weighingms, orgatex, "Queue/recipe in; consumption out (conceptual)")
    Rel(weighingms, scale, "Poll weight / tare (conceptual)")
    Rel(weighingms, scanner, "Scan events (conceptual)")
    Rel(weighingms, printer, "Print ticket (conceptual)")

    Rel(weighingms, dummyOrg, "Lab: HTTP training contract")
    Rel(weighingms, dummyScale, "Lab: poll + simulate")
    Rel(weighingms, dummyScan, "Lab: scan events")
    Rel(weighingms, dummyPrint, "Lab: POST /api/tickets")
```

---

## External integrations (summary)

| Integration | Direction | Protocol (lab) | Risk if real contract differs |
|-------------|---------|----------------|-------------------------------|
| OrgaTEX ↔ WeighingMS | Both | Dummy REST `/api/batches…` | High (A-01, A-02 unresolved) |
| Scale ↔ WeighingMS | Both (read weight/status; write tare) | Dummy REST + polling | High (A-05); lab uses poll not stream |
| Scanner → WeighingMS | Inbound | Dummy events/API | Moderate |
| Printer ← WeighingMS | Outbound | Dummy REST `/api/tickets` | Low–moderate (A-04) |

---

## High-level constraints

- Do not invent real OrgaTEX/SETEX schemas.  
- Dummy ≠ production; adapters isolate substitution.  
- OrgaTEX ownership of recipes/scheduling preserved.  
- No dispensing-machine control.  
- Approved tech/data stack: React+Vite, Express Dummy APIs, Zustand, JSON persistence, polling.

## Key NFR goals (from approved requirements)

- Demonstrable via `npm run dev`  
- Poll ≤ 500 ms for live weight feel  
- Decimal/fixed-point weight math  
- Records survive refresh  
- Safe visible failures at every integration boundary  

---

## Human validation — System Context

- [x] Human actors Operator + Supervisor are correct  
- [x] WeighingMS vs OrgaTEX ownership is correct  
- [x] Devices Scale / Scanner / Printer are correct  
- [x] Dummy substitutes are clearly training-only  
- [x] Inbound / outbound / failure boundaries are adequate  
- [x] No real vendor contracts were invented  

**Decision:** APPROVE SYSTEM CONTEXT  
**Approved at:** 2026-10-29T08:47:00Z  
**Next:** STEP 10 — Decompose into Units (only when instructed).
