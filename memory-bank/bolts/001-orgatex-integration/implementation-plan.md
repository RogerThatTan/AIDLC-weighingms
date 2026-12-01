---
stage: plan
bolt: 001-orgatex-integration
unit: 001-orgatex-integration
created: 2026-10-29T09:11:00Z
status: approved
validation: checkpoint-5
approved_at: 2026-10-29T09:13:00Z
approval_notes:
  - dedicated-seed-file
  - recipe-component-fields
  - training-writeback-failure
  - gitignore-runtime-consumption
---

# Implementation Plan: 001-orgatex-integration

## Objective

1. Create the **shared project scaffolding** for WeighingMS (this bolt owns it).  
2. Deliver the **Dummy OrgaTEX** integration boundary: adapter + training HTTP APIs for batch queue, batch detail, recipe, and consumption write-back (stories 001–003).

**Do not implement in this stage.** This document is the Plan only.

---

## 1. What will change?

- Greenfield app structure appears in the repo (today mostly docs/memory-bank/evidence).  
- A runnable monorepo will support `npm run dev` (Vite React UI shell + Express API via concurrently).  
- Express will expose Dummy OrgaTEX routes under `/api/batches…`.  
- An `OrgaTexAdapter` interface + Dummy implementation will own training data (B-24187 seed) and consumption persistence (in-memory + JSON file).  
- Vitest (API/unit) and Playwright (tooling scaffold) will be configured.  
- **Out of this bolt’s implement scope:** Scale/Scanner/Printer routes (bolts 002–003), weighing domain (004–005), full HMI screens (006). UI may be a minimal placeholder page proving proxy works.

---

## 2. Which files will be created/modified?

### Scaffolding (owned by this bolt)

| Path | Action | Purpose |
|------|--------|---------|
| `package.json` | Create | Scripts: `dev` (concurrently), `test`, `test:e2e`; deps |
| `package-lock.json` | Create | Lockfile after npm install |
| `tsconfig.json` / `tsconfig.node.json` / `tsconfig.app.json` | Create | Strict TypeScript |
| `vite.config.ts` | Create | React plugin + **proxy `/api` → Express** |
| `index.html` | Create | Vite entry |
| `src/main.tsx` | Create | Minimal React mount |
| `src/App.tsx` | Create | Placeholder shell (not full HMI) |
| `src/vite-env.d.ts` | Create | Vite types |
| `server/index.ts` (or `src/server/index.ts`) | Create | Express listen + mount routers |
| `.gitignore` | Create/update | node_modules, dist, data dumps if needed |
| `vitest.config.ts` | Create | Unit/API test runner |
| `playwright.config.ts` | Create | E2E toolchain scaffold |
| `tests/` or `server/**/*.test.ts` | Create | OrgaTEX API tests |
| `e2e/.gitkeep` or smoke spec | Create | Playwright ready (full e2e later in 006) |
| `data/consumption.json` (or similar) | Create on first write | Durable consumption store |

### OrgaTEX integration

| Path | Action | Purpose |
|------|--------|---------|
| `server/adapters/orgatex/OrgaTexAdapter.ts` | Create | Interface |
| `server/adapters/orgatex/DummyOrgaTexAdapter.ts` | Create | Training implementation + seed |
| `server/adapters/orgatex/types.ts` | Create | BatchSummary, BatchDetail, Recipe, Consumption DTOs |
| `server/adapters/orgatex/seed.ts` | Create | B-24187 / queue siblings / five components |
| `server/routes/batches.ts` | Create | REST handlers → adapter |
| `server/storage/consumptionStore.ts` | Create | Memory + JSON file persistence |

Exact folder names may be `server/` at repo root or `src/server/` — prefer **`server/`** at root + `src/` for Vite UI to keep Express out of the browser bundle.

### Modified (docs/tracking only in Plan stage)

| Path | Action |
|------|--------|
| `memory-bank/bolts/001-orgatex-integration/bolt.md` | Status/stage notes after Plan approval |
| `…/construction-log.md` | Log Plan completion when approved |

**Not created in this bolt:** scale/scanner/printer routes, weighing domain services, full S1–S3 UI.

---

## 3. Which requirements and stories are being implemented?

### Stories (this bolt)

| Story | Title |
|-------|-------|
| `001-list-batch-queue` | List batch queue |
| `002-get-batch-and-recipe` | Get batch detail and recipe |
| `003-post-consumption-writeback` | Post consumption write-back |

Plus **scaffolding deliverable** (bolt clarification; not a numbered story).

### Requirements

| ID | Coverage in this bolt |
|----|------------------------|
| **FR-01** | `GET /api/batches` returns training queue |
| **FR-03** | `GET /api/batches/:id/recipe` returns five-component recipe with targets/range/lot/container/tare/scale inputs |
| **FR-17** | `POST /api/batches/:id/consumption` stores inspectable record |
| **NFR-01** (partial) | `npm run dev` runnable after scaffold |
| **NFR-04** (partial) | Consumption JSON file durability |
| **NFR-06** (partial) | `OrgaTexAdapter` boundary |

Supporting: batch detail `GET /api/batches/:id` (needed by FR-02 later; provided here as OrgaTEX read API).

---

## 4. Which APIs are involved?

Training-only Dummy OrgaTEX contracts (not real SETEX):

| Method | Path | Purpose |
|--------|------|---------|
| `GET` | `/api/batches` | Queue list (B-24187, B-24188, B-24190, B-24191, …) |
| `GET` | `/api/batches/:batchId` | Batch detail (order, machine, shade, fabric, …) |
| `GET` | `/api/batches/:batchId/recipe` | Recipe components (min/target/max or tol, lots, containers, tares, units) |
| `POST` | `/api/batches/:batchId/consumption` | Write-back actuals; persist + return confirmation |

**Adapter:** `OrgaTexAdapter.listBatches | getBatch | getRecipe | postConsumption`  
**Failure:** Unavailable/not-found → non-success HTTP (no silent empty 200 for hard failures).

Browser calls go to same origin `/api/*` via Vite proxy → Express.

---

## 5. How will this be tested?

| Layer | What | Tool |
|-------|------|------|
| Scaffold smoke | `npm run dev` starts; `GET http://localhost:<vite>/api/batches` (proxied) or direct Express port returns 200 | Manual + optional script |
| API contract | Queue shape includes required batches; recipe has 5 components in order; consumption POST persists and survives reload from JSON | **Vitest** + supertest (or fetch against app) |
| Negative | Unknown batchId → 404; forced adapter failure → error status | Vitest |
| Playwright | Config exists; optional smoke navigate to app shell (full weighing e2e deferred to bolt 006) | Playwright |

Acceptance criteria snapshot:

- [ ] `npm run dev` runs UI + API via concurrently  
- [ ] Vite proxies `/api` to Express  
- [ ] `GET /api/batches` returns seeded queue including B-24187…B-24191  
- [ ] `GET /api/batches/B-24187` and `.../recipe` return training detail + five components  
- [ ] `POST /api/batches/B-24187/consumption` returns 200 and record is re-readable after reload  
- [ ] Dummy adapter is the only OrgaTEX implementation; no invented “real” SETEX schema claims  
- [ ] Vitest suite for above passes; Playwright config present  

---

## Dependencies

| Dependency | Why |
|------------|-----|
| Node 18+ / npm | Runtime |
| Express, concurrently, Vite, React 18, TypeScript | Approved tech stack |
| Vitest, Playwright, (supertest) | Approved test stack |
| Seed scenario from prototype / requirements | B-24187 training data |
| None of bolts 002–006 | This bolt is first |

---

## Technical approach (high level)

1. Initialize npm package + TS + Vite React minimal app + Express server.  
2. Wire `concurrently` `"dev": "…vite… & …tsx watch server…"`.  
3. Proxy `/api` → `http://127.0.0.1:<apiPort>`.  
4. Define DTOs + seed (Teal 4C five components with min/target/max).  
5. Implement `DummyOrgaTexAdapter` + routes.  
6. Persist consumption to JSON under `data/`.  
7. Add Vitest API tests; add Playwright config.  

**Constraints:** No real OrgaTEX contracts; no scale/scanner/printer in this bolt; no full HMI.

---

## Checkpoint 5 — Approve the Bolt Plan

Review questions:

1. Does this plan implement the stories (queue / recipe / consumption + scaffolding)?  
2. Does it respect architecture (adapter, Dummy only, `/api` proxy)?  
3. Does it use the agreed APIs?  
4. Does it preserve UI/UX path (scaffold only; full HMI later)?  
5. Can it be tested as above?  

When satisfied, reply: **APPROVE PLAN**  
Then proceed to Implement stage only when instructed.

**Do not start Implement until approved.**
