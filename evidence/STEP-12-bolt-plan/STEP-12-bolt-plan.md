# STEP 12 — Bolt Plan (WeighingMS)

Intent: `001-assisted-dyestuff-weighing-station`  
Status: **APPROVED** — **INCEPTION COMPLETE**  
Construction: **not started**

## Clarification — project scaffolding owner

| Concern | Owner |
|---------|--------|
| `package.json` | **Bolt `001-orgatex-integration`** |
| Vite + TypeScript | **Bolt `001-orgatex-integration`** |
| Express server | **Bolt `001-orgatex-integration`** |
| Vite `/api` proxy | **Bolt `001-orgatex-integration`** |
| `npm run dev` via concurrently | **Bolt `001-orgatex-integration`** |
| Vitest setup | **Bolt `001-orgatex-integration`** |
| Playwright setup | **Bolt `001-orgatex-integration`** |

No prior bolt owned scaffolding; it is **added to Bolt 001**. Bolts 002–006 extend this scaffold only.

## Execution sequence

```text
001-orgatex-integration  ─┐   (also owns scaffolding)
002-scale-integration    ─┼─► 004-weighing-station ─► 005-weighing-station ─► 006-weighingms-ui
003-station-peripherals  ─┘
```

Note: Although 002/003 are parallelizable with 001’s *feature* work after scaffold exists, **scaffold must land in 001 first** before other bolts assume `npm run dev` / `/api`.

## Bolts

| Bolt ID | Unit | Type | Stories | Dependencies | Expected outcome | Test expectations |
|---------|------|------|---------|--------------|------------------|-------------------|
| `001-orgatex-integration` | `001-orgatex-integration` | Simple | 001–003 + **scaffolding** | None | Scaffold + Dummy OrgaTEX APIs | Scaffold smoke; API seed/write-back/failures |
| `002-scale-integration` | `002-scale-integration` | Simple | 001–005 | Scaffold via 001 | Scale APIs + rule + simulator | g/kg; poll/tare; sim; no recipe fetch |
| `003-station-peripherals` | `003-station-peripherals` | Simple | 001–003 | Scaffold via 001 | Scanner + printer; payload-in | match/mismatch; print; no 004 import |
| `004-weighing-station` | `004-weighing-station` | **DDD** | 001–006 | 001,002,003 | Domain session, states, persist | 93.4–94.6; JSON reload; progression |
| `005-weighing-station` | `004-weighing-station` | **DDD** | 007–009 | 004 | Summary, write-back, ticket assemble | complete→POST→print; failures |
| `006-weighingms-ui` | `005-weighingms-ui` | Simple | 001–005 | 005 | Full HMI | Playwright e2e; no hard-coded data |

## Artifacts

```text
memory-bank/bolts/
├── 001-orgatex-integration/bolt.md   ← owns scaffolding
├── 002-scale-integration/bolt.md
├── 003-station-peripherals/bolt.md
├── 004-weighing-station/bolt.md
├── 005-weighing-station/bolt.md
└── 006-weighingms-ui/bolt.md
```

## Checkpoint 4 — Inception complete

- [x] Intent approved  
- [x] Requirements approved  
- [x] UI/UX analyzed  
- [x] System context approved  
- [x] Units approved  
- [x] Stories confirmed  
- [x] Bolt plan approved (scaffolding → Bolt 001)  

**Decision:** APPROVE BOLT PLAN  
**Status:** **INCEPTION COMPLETE**  
**Construction:** not started — await instruction  
