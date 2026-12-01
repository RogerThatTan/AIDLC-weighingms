# STEP-28 — UI/UX Validation

Compare:

- Original: `docs/customize-weighing-station.html`
- Implementation: `npm run dev` → http://localhost:5173

## Checklist

| Screen | Prototype | Implementation | Notes |
|--------|-----------|----------------|-------|
| 1 · Select batch | Queue table | API-driven table + operator | No hard-coded batches[] |
| 2 · Weigh | Live / remaining / target / bar / rail | Same from evaluation API | Option B panel; override disabled |
| 3 · Confirm & print | Summary + ticket | Summary + OrgaTEX CONFIRMED + preview | Ordering A |

Place additional annotated screenshots in this folder as needed during human review.
