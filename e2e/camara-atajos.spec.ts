import { expect, test } from '@playwright/test'
import { cameraSnapshot, fiberModuleUrl } from './helpers/cameraSnapshot'
import { matchStoreUrl } from './helpers/matchStoreUrl'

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

test('Z acerca la cámara a la ficha elegida y vuelve', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.addInitScript(() => {
    localStorage.setItem('cronicas-nexo-howto-visto', '1')
    localStorage.setItem('cronicas-nexo-preferences', JSON.stringify({ state: { muted: true, graphicsQuality: 'medium' }, version: 7 }))
  })
  const fiber = fiberModuleUrl(page)
  const store = matchStoreUrl(page)
  await page.goto('/battle?leccion=primeros-pasos')
  await expect(page.getByTestId('battle-board')).toBeVisible({ timeout: 25000 })
  const url = await fiber
  const start = (await cameraSnapshot(page, url)).position
  await page.evaluate(async (path) => {
    const { useMatchStore } = await import(/* @vite-ignore */ path) as { useMatchStore: { getState: () => { selectPiece: (id?: string) => void } } }
    useMatchStore.getState().selectPiece('leccion-lancera')
  }, await store)
  await page.locator('body').press('z')
  const distance = async () => {
    const now = (await cameraSnapshot(page, url)).position
    return Math.hypot(now[0] - start[0], now[1] - start[1], now[2] - start[2])
  }
  await expect.poll(distance).toBeGreaterThan(1)
  await page.locator('body').press('z')
  await expect.poll(distance).toBeLessThan(0.05)
})
