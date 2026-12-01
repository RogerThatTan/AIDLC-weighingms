# STEP 35 — Final Demonstration

Live product demo (`npm run dev` → http://127.0.0.1:5173). Not slide-based.

Operator: **R. Karim** · Batch: **B-24187**

| Part | Demo | Capture |
|------|------|---------|
| **1 Batch** | Queue from OrgaTEX Dummy; select B-24187 | `part1-batch-queue-B-24187.png` |
| **2 Recipe** | Five components on weigh rail | `part2-recipe-five-components.png` |
| **3 Scale** | Yellow RGB → **3 kg precision**; Sodium Sulphate → **32 kg floor** | `part3-yellow-rgb-3kg-scale.png`, `part3-sodium-sulphate-32kg-scale.png` (+ `.txt`) |
| **4 Tolerance** | Below band → Confirm blocked; Within → Confirm enabled | `part4-invalid-confirm-blocked.png`, `part4-within-confirm-enabled.png` |
| **5 Complete** | All five components; complete-batch gate | `part5-all-components-complete-gate.png` |
| **6 Integration** | OrgaTEX CONFIRMED + POST consumption + stored records | `part6-orgatex-confirmed.png`, `part6-orgatex-request-response.json` |
| **7 Ticket** | Print + ticket preview | `part7-ticket-preview.png` |
| **8 Automated test** | Playwright happy path | `part8-playwright.txt` (**1 passed**); HTML report `../STEP-29-playwright-report/` |

## Scale notes (Part 3)

```
Yellow RGB → SCALE SELECTED 3 kg precision (automatic · precision)
Sodium Sulphate → SCALE SELECTED 32 kg floor (automatic · floor)
```

## Tolerance notes (Part 4)

`underweight_confirm_enabled=false` when Below sim active.

## Re-run capture

```bash
npm run dev
# then
set PLAYWRIGHT_BROWSERS_PATH=0
set PLAYWRIGHT_BASE_URL=http://127.0.0.1:5173
node scripts/step35-demo.mjs
npx playwright test --reporter=list
```
