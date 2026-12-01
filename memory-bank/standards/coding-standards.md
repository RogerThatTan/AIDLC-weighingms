# Coding Standards

## Overview

Standards for the WeighingMS monorepo (React/Vite UI + Express Dummy APIs). Prefer clear adapter boundaries, config-driven weighing rules, and tests that cover both UI logic and API behavior.

## Code Formatting

**Tool**: Prettier  
**Key Settings**:
- Indentation: 2 spaces
- Semicolons: yes
- Quotes: single (TS/JS), consistent with Prettier defaults otherwise
- Trailing commas: ES5 / Prettier default

**Enforcement**: Format on save / CI when tooling is added. Do not bikeshed formatting in reviews.

## Linting

**Tool**: ESLint with TypeScript (`typescript-eslint`)  
**Base Config**: recommended + type-aware rules where practical  
**Strictness**: balanced → prefer `strict` TypeScript (`strict: true`); avoid `any` (use `unknown`)

**Key Rules**:
- No unused locals/params (error)
- No `any` without explicit justification
- React Hooks rules of hooks enabled
- UI must not embed scale thresholds or tolerances as magic numbers — read from API/config

## Naming Conventions

| Element | Convention | Example |
|---------|------------|---------|
| Variables / functions | camelCase | `pollScaleWeight`, `isSettled` |
| React components | PascalCase | `WeighingStage`, `BatchQueue` |
| Hooks | camelCase + `use` | `useScalePoll`, `useBatchQueue` |
| Types / interfaces | PascalCase (no `I` prefix) | `OrgaTexAdapter`, `WeighingRecord` |
| Constants | UPPER_SNAKE | `SCALE_POLL_MS` |
| CSS Modules files | ComponentName.module.css | `WeighingStage.module.css` |
| Adapter interfaces | PascalCase + role | `ScaleAdapter`, `PrinterAdapter` |

**File Naming**:
- Components: PascalCase `.tsx`
- Utilities / server modules: kebab-case `.ts`
- Tests: co-located `*.test.ts` / `*.test.tsx` (API: `*.test.ts` with Vitest; E2E under `e2e/`)

## File Organization

**Pattern**: Feature-based UI + layered Dummy API server in one repo

**Structure** (target shape — adjust names during Construction, keep separation):
```text
/
  src/                    # React UI (Vite)
    features/
    shared/
    styles/               # CSS variables / --hmi tokens
  server/                 # Express Dummy APIs
    adapters/             # OrgaTEX, scale, scanner, printer interfaces + dummy impls
    routes/
    store/                # in-memory + JSON file persistence
    config/               # thresholds, tolerances, poll intervals (not UI hard-codes)
  e2e/                    # Playwright
```

**Conventions**:
- Tests: unit/API co-located or under matching folders; E2E in `e2e/`
- Types: co-located with feature/adapter; shared contracts in a clear shared module if both sides need them
- CSS: CSS Modules per component; global `--hmi*` tokens from the mockup live in a shared stylesheet — do not invent a parallel palette
- Index/barrel files: optional; prefer explicit imports if barrels obscure boundaries

## Testing Strategy

**Framework**:
- **Vitest** — unit tests (UI logic, adapters, config)
- **supertest** — Express Dummy API HTTP tests
- **Playwright** — E2E operator flows (queue → weigh → confirm/print)

**Coverage Target**: Critical weighing paths and Dummy API contracts must be tested; no hard % gate at project-init.

**Test Types**:

| Type | Tool | When to Use |
|------|------|-------------|
| Unit | Vitest | Pure logic, adapters, tolerance/threshold helpers |
| API | Vitest + supertest | Dummy OrgaTEX/scale/scanner/printer routes, persistence |
| E2E | Playwright | Full operator workflow against `npm run dev` stack |

**Conventions**:
- Test naming: `it('should ...')` / descriptive behavior
- Structure: Arrange–Act–Assert
- Mock strategy: mock at adapter boundaries; prefer exercising Dummy APIs over mocking inside UI for integration-style Vitest/supertest tests
- Do not hard-code production thresholds in tests as the only source of truth — load from the same config/Dummy data the app uses where practical

## Error Handling

**Pattern**: throw domain/HTTP errors on the server; map to JSON error responses. UI surfaces operator-safe messages; log technical detail on the server.

**API Errors**: consistent JSON `{ error: { code, message } }` (refine in api-conventions later if added). Meaningful HTTP status codes (4xx client, 5xx server).

**UI**: guard weighing confirmations when scale disconnected / out of tolerance per product rules; never silently ignore Dummy API failures during critical steps.

## Logging

**Tool**: `console` (structured enough for lab) or lightweight logger later  
**Format**: text in lab; include route and error message for API failures

**Levels**:

| Level | Usage |
|-------|-------|
| error | Failed Dummy API ops, persistence failures |
| warn | Retries, disconnected peripherals |
| info | Server start, significant weighing lifecycle events |
| debug | Poll payloads (dev only; avoid flooding) |

**Rules**:
- Always log: unhandled Express errors, failed JSON persistence writes
- Never log: secrets, raw operator credentials/PINs if introduced

## Weighing-specific rules (must follow)

1. **Adapters only** — UI talks to OrgaTEX/scale/scanner/printer through adapter interfaces / `/api` routes, not ad-hoc hard-coded fake data in components.
2. **Config-driven rules** — scale selection thresholds and component tolerances come from config or Dummy OrgaTEX payloads.
3. **Polling** — live weight uses simple polling; document interval in config.
4. **Persistence** — confirmed weighings saved via Express (memory + JSON file), not `localStorage` as system of record.
