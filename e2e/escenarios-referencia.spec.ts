import { expect, test } from '@playwright/test'
import { FACTION_IDS } from '../src/game/types'
import { resolveScenario } from '../src/battle/scenarioForFaction'
import { cameraSnapshot, fiberModuleUrl } from './helpers/cameraSnapshot'
import sharp from 'sharp'

// Crear la referencia local con RUN_REFERENCIAS=1 y --update-snapshots.
// Comparar en la misma GPU sin esa opción. El sombreado depende del controlador.
test.skip(process.env.RUN_REFERENCIAS !== '1', 'Comparación visual local')
test.use({ viewport: { width: 1366, height: 768 } })

for (const faction of FACTION_IDS) {
  const scenario = resolveScenario('auto', faction)
  test(`referencia de ${scenario}`, async ({ page }) => {
    test.setTimeout(120_000)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.addInitScript((scenario) => {
      localStorage.setItem('cronicas-nexo-howto-visto', '1')
      localStorage.setItem('cronicas-nexo-preferences', JSON.stringify({
        state: { scenario, muted: true, reducedMotion: true, graphicsQuality: 'high' }, version: 7,
      }))
    }, scenario)
    const fiber = fiberModuleUrl(page)
    // El campo sigue la hora del reloj y las fiestas del calendario: sin fijarlas,
    // la misma escena sale distinta por la mañana, de noche o en Navidad.
    await page.goto('/battle?seed=1311657807&hora=13')
    const url = await fiber
    await page.getByRole('button', { name: /Conservar las diez/i }).click({ timeout: 45_000 })
    const canvas = page.getByTestId('battle-board').locator('canvas').first()
    await expect(canvas).toBeVisible({ timeout: 30_000 })
    // Dos capturas idénticas durante la carga daban por bueno un fondo vacío.
    await expect.poll(async () => (await cameraSnapshot(page, url)).rendering.calls,
      { timeout: 40_000 }).toBeGreaterThan(64)
    // Por estilo y no elemento a elemento: el rótulo del lugar y los avisos se
    // montan después de esta línea y volvían a salir en la foto.
    await page.addStyleTag({ content: `
      body * { visibility: hidden !important }
      [data-testid="battle-board"] canvas { visibility: visible !important }` })
    await page.waitForLoadState('networkidle')
    await expect.poll(async () => (await sharp(await canvas.screenshot()).stats()).entropy,
      { timeout: 20_000 }).toBeGreaterThan(5)
    await expect(canvas).toHaveScreenshot(`${scenario}.png`, {
      animations: 'disabled', maxDiffPixelRatio: 0.003, timeout: 30_000,
    })
  })
}
