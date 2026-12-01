/**
 * STEP 35 — Final Demonstration (automated capture of live product)
 * Parts 1–8 → evidence/STEP-35-final-demo/
 */
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'fs';
import { join } from 'path';

const OUT = 'evidence/STEP-35-final-demo';
const BASE = process.env.PLAYWRIGHT_BASE_URL ?? 'http://localhost:5173';
mkdirSync(OUT, { recursive: true });

const shots = [];
async function shot(page, name) {
  const path = join(OUT, `${name}.png`);
  await page.screenshot({ path, fullPage: true });
  shots.push(name);
  console.log('shot', name);
}

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });

const orgatexPosts = [];
page.on('request', (req) => {
  if (req.method() === 'POST' && req.url().includes('/consumption')) {
    orgatexPosts.push({ url: req.url(), body: req.postData() ?? '' });
  }
});
page.on('response', async (res) => {
  if (res.request().method() === 'POST' && res.url().includes('/consumption')) {
    try {
      const body = await res.text();
      orgatexPosts.push({ url: res.url(), status: res.status(), response: body });
    } catch {
      /* ignore */
    }
  }
});

await page.goto(BASE, { waitUntil: 'domcontentloaded', timeout: 60_000 });
await page.getByTestId('select-batch-screen').waitFor({ timeout: 30_000 });

// Part 1 — Batch queue + select B-24187
await page.getByTestId('operator-input').fill('R. Karim');
await page.getByTestId('batch-row-B-24187').click();
await shot(page, 'part1-batch-queue-B-24187');
await page.getByTestId('start-weighing').click();
await page.getByTestId('weigh-screen').waitFor({ timeout: 15_000 });

// Part 2 — Recipe (five components on weigh rail)
await page.waitForTimeout(800);
await shot(page, 'part2-recipe-five-components');

// Helper: confirm within range
async function confirmWithin() {
  await page.getByTestId('lab-sim-within').click();
  await page.getByTestId('confirm-btn').waitFor({ state: 'visible' });
  await expectEnabled(page.getByTestId('confirm-btn'));
  await page.getByTestId('confirm-btn').click();
}

async function expectEnabled(locator) {
  await locator.waitFor({ timeout: 10_000 });
  for (let i = 0; i < 40; i++) {
    if (await locator.isEnabled()) return;
    await page.waitForTimeout(250);
  }
  throw new Error('confirm still disabled');
}

// Complete Blue RSPL + Red RB quickly to reach Yellow RGB
await confirmWithin(); // Blue
await page.getByTestId('weigh-screen').waitFor();
await confirmWithin(); // Red
await page.getByTestId('weigh-screen').waitFor();

// Part 3 — Scale: Yellow RGB should be 3 kg precision
await page.waitForTimeout(600);
const yellowName = await page.getByTestId('component-name').innerText();
const yellowScale = await page.getByTestId('scale-badge').innerText();
writeFileSync(
  join(OUT, 'part3-yellow-scale.txt'),
  `component=${yellowName.trim()}\nscale=\n${yellowScale.trim()}\n`,
);
await shot(page, 'part3-yellow-rgb-3kg-scale');
await confirmWithin(); // Yellow RGB

await page.getByTestId('weigh-screen').waitFor();
await page.waitForTimeout(600);
const sodiumName = await page.getByTestId('component-name').innerText();
const sodiumScale = await page.getByTestId('scale-badge').innerText();
writeFileSync(
  join(OUT, 'part3-sodium-scale.txt'),
  `component=${sodiumName.trim()}\nscale=\n${sodiumScale.trim()}\n`,
);
await shot(page, 'part3-sodium-sulphate-32kg-scale');

// Part 4 — Tolerance: invalid then valid (on Sodium or stay — workbook says show invalid then reach)
await page.getByTestId('lab-sim-below').click();
await page.waitForTimeout(700);
const blocked = !(await page.getByTestId('confirm-btn').isEnabled());
writeFileSync(join(OUT, 'part4-tolerance.txt'), `underweight_confirm_enabled=${!blocked}\n`);
await shot(page, 'part4-invalid-confirm-blocked');

await page.getByTestId('lab-sim-within').click();
await expectEnabled(page.getByTestId('confirm-btn'));
await shot(page, 'part4-within-confirm-enabled');
await page.getByTestId('confirm-btn').click(); // Sodium

await page.getByTestId('weigh-screen').waitFor();
await confirmWithin(); // Soda Ash

// Part 5 — Complete all five
await page.getByTestId('complete-gate').waitFor({ timeout: 15_000 });
await shot(page, 'part5-all-components-complete-gate');
await page.getByTestId('complete-batch').click();

// Part 6 — Integration
await page.getByTestId('confirm-print-screen').waitFor({ timeout: 15_000 });
await page.getByTestId('orgatex-status').filter({ hasText: /CONFIRMED/i }).waitFor({ timeout: 15_000 });
await shot(page, 'part6-orgatex-confirmed');

const consumption = await page.request.get(`${BASE.replace(/\/$/, '')}/api/batches/B-24187/consumption`);
const consumptionJson = await consumption.json();
writeFileSync(join(OUT, 'part6-orgatex-request-response.json'), JSON.stringify({ orgatexPosts, stored: consumptionJson }, null, 2));
await shot(page, 'part6-summary-stored-transaction');

// Part 7 — Ticket
await page.getByTestId('print-ticket').click();
await page.getByTestId('ticket-preview').waitFor({ timeout: 10_000 });
await shot(page, 'part7-ticket-preview');

await browser.close();

writeFileSync(
  join(OUT, 'README.md'),
  `# STEP 35 — Final Demonstration

Live product demo against \`${BASE}\` (not slides).

| Part | Capture |
|------|---------|
| 1 Batch | \`part1-batch-queue-B-24187.png\` |
| 2 Recipe | \`part2-recipe-five-components.png\` |
| 3 Scale | \`part3-yellow-rgb-3kg-scale.png\`, \`part3-sodium-sulphate-32kg-scale.png\` + txt |
| 4 Tolerance | \`part4-invalid-confirm-blocked.png\`, \`part4-within-confirm-enabled.png\` |
| 5 Complete | \`part5-all-components-complete-gate.png\` |
| 6 Integration | \`part6-orgatex-confirmed.png\`, \`part6-orgatex-request-response.json\` |
| 7 Ticket | \`part7-ticket-preview.png\` |
| 8 Automated test | See \`part8-playwright.txt\` / STEP-29 HTML report |

Shots: ${shots.join(', ')}
`,
);

console.log('STEP 35 parts 1–7 done');
