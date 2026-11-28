import { test, expect } from '@playwright/test';

for (const [width, height] of [[1920, 1080], [1366, 768]]) {
  test(`Centauros se selecciona y llega a batalla a ${width}x${height}`, async ({ page }) => {
    test.setTimeout(90000);
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.setViewportSize({ width, height });
    await page.goto('/play');
    await page.getByRole('button', { name: /Centauros de las Llanuras · prueba/ }).click();
    await page.getByRole('button', { name: /Entrar al tablero/ }).click();
    await expect(page.getByTestId('battle-board')).toBeVisible({ timeout: 30000 });
    await expect(page.getByText('Sairon', { exact: true }).first()).toBeVisible();
    expect(errors).toEqual([]);
  });
}
