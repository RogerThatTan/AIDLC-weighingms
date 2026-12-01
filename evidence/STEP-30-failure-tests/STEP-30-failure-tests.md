# STEP-30 — Failure / edge scenario matrix

| Scenario | Expected | Actual (source) | Pass |
|----------|----------|-----------------|------|
| Scale unavailable / FAULT | Safe failure; no fake within_range | Training panel Scale FAULT + scale API 503; UI error banner | ✅ |
| OrgaTEX unavailable / write-back fail | Defined behaviour; no CONFIRMED | `B-FAIL-WRITEBACK` / force flag → WRITEBACK_FAILED; UI retry; print blocked | ✅ |
| Printer unavailable | Defined behaviour; no false printed | Printer FAULT → PRINT_FAILED; consumption unchanged | ✅ |
| Over tolerance | Cannot confirm | `confirmEnabled=false`; Option B panel | ✅ |
| Under tolerance | Cannot confirm | `confirmEnabled=false` | ✅ |
| Re-tare | Allowed only near zero; else blocked | TARE_BLOCKED_NOT_EMPTY when not empty | ✅ |
| Quit | Safe exit; unconfirmed | quit-attempt; no record / no advance | ✅ |
| Incomplete batch | Cannot complete | BATCH_INCOMPLETE 409 | ✅ |

Sources: `completion.api.test.ts`, `sessions.api.test.ts`, `policies.test.ts`, TrainingPanel + WeighScreen UI, Playwright happy path (success path only).
