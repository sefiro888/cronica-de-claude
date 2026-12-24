import { expect, test } from '@playwright/test'

const PREFS = { muted: true, graphicsQuality: 'medium' }

for (const [width, height] of [[1920, 1080], [1366, 768]] as const) {
  test(`las puertas de los seis modos caben en la primera pantalla y llevan a su sitio a ${width} × ${height}`, async ({ page }) => {
    test.setTimeout(150_000)
    await page.setViewportSize({ width, height })
    await page.addInitScript((state) => localStorage.setItem('cronicas-nexo-preferences', JSON.stringify({ state, version: 7 })), PREFS)
    for (const [mode, url, heading] of [
      ['escaramuza', /\/play$/, 'Selecciona tu mazo'], ['torre', /\/tower$/, 'Torre del Nexo'], ['liga', /\/liga$/, 'Liga del Nexo'],
      ['aprender', /\/aprender$/, 'Aprender'], ['atlas', /\/atlas$/, 'Atlas de escenarios'], ['coleccion', /\/album$/, /./],
    ] as const) {
      await page.goto('/')
      const gate = page.getByRole('navigation', { name: 'Modos de juego' }).locator(`[data-mode="${mode}"]`)
      await expect(gate).toBeInViewport({ ratio: 0.95 })
      await gate.click()
      await expect(page).toHaveURL(url)
      await expect(page.getByRole('heading', { level: 1, name: heading }).first()).toBeVisible({ timeout: 25_000 })
    }
  })
}

test('la pintura de la portada cobra vida, y se queda quieta con movimiento reducido', async ({ page }) => {
  await page.addInitScript((state) => localStorage.setItem('cronicas-nexo-preferences', JSON.stringify({ state, version: 7 })), PREFS)
  await page.goto('/')
  const painting = page.locator('[data-painting="nexo-convergencia-v1"]')
  await expect(painting).toHaveAttribute('data-alive', 'true', { timeout: 20_000 })
  // Dos fotogramas distintos: hay movimiento de verdad, no solo un lienzo.
  const frame = () => painting.locator('canvas').evaluate((canvas: HTMLCanvasElement) => new Promise<string>((resolve) => {
    requestAnimationFrame(() => resolve(canvas.toDataURL('image/jpeg', 0.6)))
  }))
  const first = await frame()
  await page.waitForTimeout(700)
  expect(await frame()).not.toBe(first)

  await page.evaluate((state) => localStorage.setItem('cronicas-nexo-preferences', JSON.stringify({ state: { ...state, reducedMotion: true }, version: 7 })), PREFS)
  await page.addInitScript((state) => localStorage.setItem('cronicas-nexo-preferences', JSON.stringify({ state: { ...state, reducedMotion: true }, version: 7 })), PREFS)
  await page.reload()
  await expect(painting.locator('img')).toHaveJSProperty('complete', true)
  await page.waitForTimeout(800)
  await expect(painting).not.toHaveAttribute('data-alive', 'true')
})
