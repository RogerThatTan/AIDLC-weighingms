# STEP-29-playwright-report

Real Playwright **HTML** report.

- Open: `evidence/STEP-29-e2e/index.html` (self-contained HTML, ~520 KB)
- Spec: `e2e/weighing-happy-path.spec.ts`
- Result: **1 passed** — B-24187 Select → Weigh×5 → OrgaTEX CONFIRMED → print

Regenerate:

```bash
npx playwright test --reporter=html
```

(Configured `reporter` HTML `outputFolder` in `playwright.config.ts` → this directory.)

## Human video (optional)

`STEP-29-e2e-video.mp4` is **not** in this folder — record manually if required.
