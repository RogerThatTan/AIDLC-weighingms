# Evidence classification (STEP 19–33)

Classification for the training evidence pack. Prefer this over treating every PNG as a live UI capture.

Folder layout: [`README.md`](README.md) (STEP **00** = chat/package **01**).

| Kind | Meaning |
|------|---------|
| **Rendered card** | Synthetic GDI/text summary card (companion `.txt` narrative + labelled PNG), not a browser viewport of the app |
| **Real browser / tool screenshot** | Live SpecsMD or app capture via Playwright / Cursor browser |
| **Real API / JSON** | Captured HTTP body or persisted store dump |
| **Real HTML report** | Playwright HTML reporter output |
| **Automated test log** | `npm test` / Playwright stdout captured to `.txt` |
| **Human / optional** | Video or live demo still required from operator |

## Inventory

| Artifact | Classification | Notes |
|----------|----------------|-------|
| `STEP-19-batch-selection/*` | Rendered card | Batch/network/test cards |
| `STEP-20-weighing/*` | Rendered card | Weigh screen |
| `STEP-21-scale-integration/*` | Rendered card | Scale switch |
| `STEP-22-tolerance/*` | Card + test log | underweight / within / overweight |
| `STEP-23-component-progression/*` | Human / optional | mp4 optional |
| `STEP-24-overshoot/*` | Rendered card + decision md | Option B |
| `STEP-25-confirmation/*` | Card + JSON | Persist sample |
| `STEP-26-orgatex-writeback/*` | Card + JSON | Real API payloads |
| `STEP-27-ticket/*` | Card + JSON | Ticket/printer |
| `STEP-28-ui-validation/*` | Mixed | Checklist vs prototype |
| `STEP-29-e2e/index.html` | **Real HTML report** | Playwright 1/1 |
| `STEP-30-failure-tests/*` | Test matrix | Failure AC |
| `STEP-31-final-project-status/*` | Analysis + card | BOM fix in `.md` §7 |
| `STEP-32-final-dashboard/*` | **Real browser screenshot** | SpecsMD **6 done** |
| `STEP-33-final-validation/*` | Gate card + text | APPROVE FINAL VALIDATION |
| `STEP-34-final-evidence/*` | Pointer | → `FINAL-EVIDENCE.md` |
| `STEP-35-final-demo/*` | **Real browser screenshots** | Live Parts 1–8 |
| `BOLT-002/` … `BOLT-006/` | Stage cards | Construction checkpoints |
| `CONSTRUCTION-COMPLETE/*` | Card | Bolts 001–006 |

## Trust rule for grading
Use **JSON, test logs, Playwright HTML, and STEP-32 dashboard PNG** as primary machine evidence. Treat STEP-19–27 UI PNGs as labelled training cards unless replaced with live captures.
