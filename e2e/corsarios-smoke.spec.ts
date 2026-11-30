import { test, expect } from '@playwright/test';
for (const [width, height] of [[1920,1080],[1366,768]]) {
  test(`Corsarios se selecciona y llega a batalla a ${width}x${height}`, async ({ page }) => {
    test.setTimeout(90000);
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.setViewportSize({ width, height });
    await page.goto('/play');
    await page.getByRole('button', { name: /Corsarios de la Niebla · prueba/ }).click();
    await page.getByRole('button', { name: /Entrar al tablero/ }).click();
    await expect(page.getByTestId('battle-board')).toBeVisible({ timeout: 30000 });
    await expect(page.getByText('Marek', { exact: true }).first()).toBeVisible();
    if (process.env.RUN_SHOTS) {
      const guide = page.getByRole('button', { name: /Entendido, a jugar/i });
      if (await guide.isVisible()) await guide.click();
      const keep = page.getByRole('button', { name: /Conservar las diez/i });
      await keep.waitFor({ state: 'visible', timeout: 15000 });
      await keep.click();
      await page.waitForTimeout(4500);
      await page.screenshot({ path: `e2e/__shots__/puerto-corsarios-${width}x${height}.png` });
    }
    expect(errors).toEqual([]);
  });
}
