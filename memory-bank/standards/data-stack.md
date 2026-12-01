# Data Stack

## Overview

WeighingMS V1 (lab) persists weighing records on the Express Dummy API side using in-memory state plus a JSON file. No native database modules (no SQLite native bindings, no PostgreSQL drivers, etc.).

## Database

**None (native DB modules forbidden for V1 lab).**

Persistence model:
- **In-memory** store for active session / live Dummy API state (batches, scale readings, queue)
- **JSON file** on the Express server for durable weighing records across process restarts within the lab demo

Rationale: Matches the lab constraint (no native DB modules), keeps Dummy APIs simple to run with `npm run dev`, and still allows demonstrable persistence of weighing history.

## ORM / Database Client

**None.**

Use plain TypeScript types + `fs`/`path` (or equivalent Node APIs) to read/write the JSON file. No Prisma, TypeORM, better-sqlite3, or other DB clients.

## Domain data sources (Dummy)

| Concern | Source of truth in V1 |
|---------|------------------------|
| Batch queue, recipes, components, tolerances, scale-selection thresholds | Dummy OrgaTEX API / config data |
| Live weight | Dummy Scale API (polled by UI) |
| Scan events | Dummy Scanner API |
| Ticket print | Dummy Printer API |
| Confirmed weighing records | Express in-memory + JSON file |

## Decision Relationships

- Aligns with tech-stack Dummy APIs and adapter interfaces: persistence lives behind the Express/adapters boundary, not in the React UI.
- Scale thresholds and tolerances remain in Dummy OrgaTEX/config data (see tech-stack), not in the UI and not in a relational schema for V1.
