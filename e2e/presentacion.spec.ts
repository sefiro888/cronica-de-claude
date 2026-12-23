import { expect, test } from '@playwright/test'

// `?presentacion` la fuerza: con el navegador automatizado no sale sola, para
// no tapar la portada en el resto de pruebas.
test('la presentación pide un gesto, se reproduce y se puede saltar', async ({ page }) => {
  await page.goto('/?presentacion')
  const dialog = page.getByTestId('presentacion')
  await expect(dialog).toHaveAttribute('data-stage', 'gate')
  await expect(page.getByRole('button', { name: 'Entrar', exact: true })).toBeFocused()
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
  await expect(dialog).toHaveAttribute('data-stage', 'film')
  await expect.poll(() => page.locator('video').evaluate((video: HTMLVideoElement) => video.currentTime), { timeout: 20000 }).toBeGreaterThan(0.3)
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
})

test('se puede apagar desde la portada y volver a ver desde Ajustes', async ({ page }) => {
  await page.goto('/?presentacion')
  await page.getByLabel('No mostrarla al abrir').check()
  await page.getByRole('button', { name: 'Ir directamente al juego' }).click()
  await expect(page.getByTestId('presentacion')).toHaveCount(0)
  await page.goto('/settings')
  await expect(page.getByRole('button', { name: 'Presentación al abrir' })).toHaveAttribute('aria-pressed', 'false')
  await page.getByRole('button', { name: 'Verla ahora' }).click()
  await expect(page.getByTestId('presentacion')).toHaveAttribute('data-stage', 'film')
  await page.getByRole('button', { name: /Saltar/ }).click()
  await expect(page.getByTestId('presentacion')).toHaveCount(0)
})

test('un enlace directo no la muestra', async ({ page }) => {
  await page.goto('/gallery')
  await expect(page.getByTestId('presentacion')).toHaveCount(0)
})
