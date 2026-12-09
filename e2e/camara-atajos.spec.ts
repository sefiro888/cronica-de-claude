import { expect, test } from '@playwright/test'
import { cameraSnapshot, fiberModuleUrl } from './helpers/cameraSnapshot'

/**
 * Atajos de cámara: V sube a la vista desde arriba y vuelve; Mayús+F1 guarda
 * la vista y F1 la recupera tras moverse. Usa la lección 1 como partida corta.
 */
test('vista cenital y vistas guardadas con el teclado', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.addInitScript(() => {
    localStorage.setItem('cronicas-nexo-howto-visto', '1')
    localStorage.setItem('cronicas-nexo-preferences', JSON.stringify({ state: { muted: true, graphicsQuality: 'medium' }, version: 7 }))
    localStorage.removeItem('cronicas-nexo-vistas-camara')
  })
  const fiber = fiberModuleUrl(page)
  await page.goto('/battle?leccion=primeros-pasos')
  await expect(page.getByTestId('battle-board')).toBeVisible({ timeout: 25000 })
  const url = await fiber
  const height = async () => (await cameraSnapshot(page, url)).position[1]
  const start = await height()

  await page.locator('body').press('v')
  await expect.poll(height).toBeGreaterThan(start + 0.5)
  await page.locator('body').press('v')
  await expect.poll(async () => Math.abs(await height() - start)).toBeLessThan(0.05)

  await page.locator('body').press('Shift+F1')
  await page.locator('body').press('v')
  await expect.poll(height).toBeGreaterThan(start + 0.5)
  await page.locator('body').press('F1')
  await expect.poll(async () => Math.abs(await height() - start)).toBeLessThan(0.05)
})
