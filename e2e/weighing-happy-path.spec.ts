import { test, expect } from '@playwright/test';

/**
 * Full B-24187 happy path: Select → weigh 5/5 → OrgaTEX CONFIRMED → print ticket.
 * Requires training UI (Vite DEV or VITE_TRAINING=true) for weight simulator.
 */
test.describe('B-24187 end-to-end weighing', () => {
  test('select → weigh all components → write-back → print', async ({ page }) => {
    test.setTimeout(120_000);

    await page.goto('/');

    await expect(page.getByTestId('select-batch-screen')).toBeVisible();
    await expect(page.getByTestId('training-panel')).toBeVisible();

    await page.getByTestId('operator-input').fill('R. Karim');
    await page.getByTestId('batch-row-B-24187').click();
    await page.getByTestId('start-weighing').click();

    await expect(page.getByTestId('weigh-screen')).toBeVisible({ timeout: 15_000 });

    for (let i = 0; i < 5; i++) {
      await expect(page.getByTestId('lab-sim-within')).toBeEnabled({ timeout: 10_000 });
      await page.getByTestId('lab-sim-within').click();
      await expect(page.getByTestId('confirm-btn')).toBeEnabled({ timeout: 10_000 });
      await page.getByTestId('confirm-btn').click();

      if (i < 4) {
        await expect(page.getByTestId('weigh-screen')).toBeVisible();
        await expect(page.getByTestId('confirm-btn')).toBeDisabled({ timeout: 10_000 });
      }
    }

    await expect(page.getByTestId('complete-gate')).toBeVisible({ timeout: 15_000 });
    await page.getByTestId('complete-batch').click();

    await expect(page.getByTestId('confirm-print-screen')).toBeVisible({ timeout: 15_000 });
    await expect(page.getByTestId('orgatex-status')).toContainText(/CONFIRMED/i);

    await page.getByTestId('print-ticket').click();
    await expect(page.getByTestId('ticket-preview')).toContainText(/B-24187|BATCH|ticket/i, {
      timeout: 10_000,
    });
  });
});
