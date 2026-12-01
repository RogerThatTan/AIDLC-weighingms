---
stage: plan
bolt: 006-weighingms-ui
unit: 005-weighingms-ui
created: 2026-10-29T10:33:00Z
status: approved
validation: checkpoint-plan
approved_at: 2026-10-29T10:35:00Z
workbook: STEP-19 through STEP-28
requires_bolts: [005-weighing-station]
approval_notes:
  - supervisor-override-disabled-or-hidden
  - weigh-shows-band-states-progress
  - option-b-compensation-disabled-panel
  - fr20-failures-visible-no-false-success
  - workbook-order-evidence-exact-filenames
---

# Implementation Plan: 006-weighingms-ui

## Objective

Replace the scaffold shell with the **operator HMI** (prototype screens S1–S3) that consumes **only** existing `/api` endpoints from bolts 001–005. Demonstrate full B-24187 Select → Weigh → Complete → Write-back CONFIRMED → Print flow with live tolerance gating, component rail, scale badge, and no hard-coded scenario data (NFR-05).

**Do not implement in this stage.** Plan only.

**Hard constraints**
- Extends existing Vite/React/Zustand/CSS Modules stack — **does not** recreate monorepo.
- UI never embeds `batches[]`, Yellow RGB `94±0.5`, or scale class rules; all from API/session evaluation.
- Domain math stays on server (004/005); UI renders flags (`confirmEnabled`, `resultState`, `progress`, `orgatexConfirmed`).
- Ordering A UX: after last confirm → complete/write-back → then print (STEP 26 then 27).
- Supervisor Override control may appear disabled/out-of-scope (unresolved) — no fake override path.
- Option B: show compensation-disabled messaging when overweight.

---

## 1. What will change?

- `src/App.tsx` becomes a screen router (S1 / S2 / S3) driven by session state.
- New UI modules: API client, Zustand store, Select / Weigh / Confirm&Print screens, shared chrome (rail, scale badge, tolerance bar).
- Poll evaluation ≤500 ms while on Weigh screen (NFR-02).
- Playwright e2e happy path B-24187 + Vitest/React tests for confirm gating and no-hardcode guard.
- Workbook evidence STEPs 19–21, 26–28 UI shots (where not already covered by API evidence).

**Out of scope:** Changing Dummy adapters/domain policies; real OrgaTEX/devices; authorised OOT exception; FCI ticket legal layout beyond Dummy preview.

---

## 2. Which files will be created/modified?

### Create (indicative)

| Path | Purpose |
|------|---------|
| `src/api/client.ts` | Typed `fetch` helpers for batches, sessions, scales, tickets |
| `src/store/weighingStore.ts` | Zustand: screen, sessionId, evaluation, summary, errors |
| `src/screens/SelectBatchScreen.tsx` (+ CSS module) | S1 queue from `GET /api/batches` |
| `src/screens/WeighScreen.tsx` (+ CSS module) | S2 live weigh, rail, scale badge, actions |
| `src/screens/ConfirmPrintScreen.tsx` (+ CSS module) | S3 summary, OrgaTEX status, print/preview |
| `src/components/ComponentRail.tsx` | completed / current / outstanding |
| `src/components/ScaleBadge.tsx` | label/class from session/select-scale response |
| `src/components/ToleranceBar.tsx` | visual band from evaluation `band` + net |
| `src/components/StatusBanner.tsx` | resultState + Option B messages / FR-20 errors |
| `src/App.tsx` | Replace scaffold; compose screens |
| `src/**/*.test.ts(x)` | Confirm disabled outside range; optional hardcode scan |
| `e2e/weighing-happy-path.spec.ts` | Playwright Select→…→ticket |

### Modify

| Path | Purpose |
|------|---------|
| `src/styles.css` / modules | Station look aligned to prototype atmosphere (not copy of prototype JS) |
| `src/main.tsx` | Unchanged unless providers needed |
| `playwright.config.ts` | Base URL / webServer if not already sufficient |
| `package.json` | Only if a small UI test helper is required (prefer existing Vitest) |

**Not created:** New Express routes (reuse 001–005); duplicate domain tolerance math in UI.

---

## 3. Which requirements and stories are being implemented?

### Stories

| Story | Title | Workbook |
|-------|-------|----------|
| `001-select-batch-screen` | S1 queue + start session | STEP 19 |
| `002-weigh-screen-live-tolerance` | Live weight, remaining, confirm/tare/quit | STEP 20–22, 24–25 (UI) |
| `003-component-rail-and-scale-badge` | Rail + precision→floor badge | STEP 21, 23 |
| `004-confirm-print-screen` | Summary, CONFIRMED, ticket preview | STEP 26–27 UI |
| `005-no-hardcoded-scenario-data` | API-only scenario data | NFR-05 / STEP 19 Do not |

### Requirements (training set)

FR-01, FR-02, FR-07–FR-18, FR-21, NFR-02, NFR-05 (+ surface FR-20 errors from APIs). Domain FR-12–16 already enforced server-side; UI must respect `confirmEnabled` / HTTP errors.

---

## 4. Which APIs are involved?

| UI action | API |
|-----------|-----|
| Load queue | `GET /api/batches` |
| Optional detail | `GET /api/batches/:id` / recipe (or rely on session start) |
| Start weigh | `POST /api/sessions` `{ batchId, operator }` |
| Scale | `POST /api/sessions/:id/select-scale` |
| Poll | `GET /api/sessions/:id/evaluation` (≤500 ms) |
| Tare / Confirm / Quit | `POST …/tare` · `…/confirm` · `…/quit-attempt` |
| Simulator (lab/dev only) | Existing `POST /api/scales/:id/simulator` — **dev/test harness**, not operator-hardcoded targets |
| Complete / WB | `POST …/complete` (+ `…/writeback` retry) |
| Summary | `GET …/summary` or session GET |
| Print | `POST …/print` |

Vite proxy `/api` → Express (already configured).

---

## 5. How will it be tested?

1. **Component/unit:** Confirm button disabled when `confirmEnabled === false`; Option B message visible when overweight.  
2. **Guard:** Grep/test fails if UI sources contain hard-coded `B-24187` recipe numbers or `batches = [...]` scenario arrays (operator string / labels OK).  
3. **Playwright e2e:** Select B-24187 → weigh all five (simulator or test hooks) → complete → see CONFIRMED → print → ticket preview.  
4. **STEP 28:** Manual compare vs `docs/customize-weighing-station.html` (evidence folder).  
5. Regression: existing `npm test` API suite remains green.

Evidence targets: `STEP-19-*`, `STEP-20-weigh-screen.png`, `STEP-21-scale-switch.png`, `STEP-26-ui.png`, `STEP-27-ticket.png`, `STEP-28-ui-validation/`, `BOLT-006-*`.

---

## 6. Plan questions for human (non-blocking defaults)

1. **Operator entry:** Default propose a simple required text field on S1 (e.g. prefilled `R. Karim` for demo but editable) — **not** hard-coded into weigh logic.  
2. **Simulator controls:** Visible only in `import.meta.env.DEV` (or a `?lab=1` flag) so production-like UI stays clean.  
3. **Screen chrome:** Functional fidelity to prototype over pixel-perfect clone; CSS Modules + existing brand shell.

---

## Checkpoint — Approve Implementation Plan

Review:

1. Does this plan cover S1–S3 + API-only data + Ordering A complete/print?  
2. Are server APIs reused without new domain duplication?  
3. Are Playwright + confirm-gating tests sufficient?  

## APPROVE PLAN — recorded notes (2026-10-29T10:35:00Z)

1. **Supervisor Override** — hide or show **disabled** labelled *“not available in this training build”*; do **not** implement override (exception unresolved).  
2. **Weigh screen** shows **min / target / max**, **underweight / within_range / overweight**, and **completed / current / outstanding**.  
3. **Overweight** shows Option B **“compensation disabled”** panel; Confirm disabled.  
4. **Failures** (scale / OrgaTEX / printer) visible in UI; **no false success**.  
5. **Workbook order** with exact evidence filenames before advancing:  
   STEP-19-batch-screen.png, STEP-19-network.png, STEP-19-test.png →  
   STEP-20-weigh-screen.png →  
   STEP-21-scale-switch.png, STEP-21-scale-api.png →  
   STEP-22-tolerance-tests.txt, STEP-22-tolerance-ui.png →  
   STEP-23-five-component-demo.mp4 →  
   STEP-24-overshoot-decision.md, STEP-24-overshoot-test.png, STEP-24-overshoot-ui.png →  
   STEP-25-confirmation.png, STEP-25-transaction.json →  
   STEP-26-ui.png, STEP-26-request.png, STEP-26-response.png, STEP-26-data.png →  
   STEP-27-ticket.png, STEP-27-printer-api.png, STEP-27-ticket-test.png →  
   STEP-28-ui-validation/  
6. **Human-only evidence** called out at Implement checkpoint (e.g. `.mp4` screen recordings).

**APPROVE PLAN** recorded → Implement stage.
