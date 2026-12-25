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
    await page.goto('/battle?seed=1311657807')
    const url = await fiber
    await page.getByRole('button', { name: /Conservar las diez/i }).click({ timeout: 45_000 })
    const canvas = page.getByTestId('battle-board').locator('canvas').first()
    await expect(canvas).toBeVisible({ timeout: 30_000 })
    // Dos capturas idénticas durante la carga daban por bueno un fondo vacío.
    await expect.poll(async () => (await cameraSnapshot(page, url)).rendering.calls,
      { timeout: 40_000 }).toBeGreaterThan(64)
    await canvas.evaluate(element => {
      for (let node: Element = element; node.parentElement; node = node.parentElement) {
        for (const sibling of Array.from(node.parentElement.children)) {
          if (sibling !== node && sibling instanceof HTMLElement) sibling.style.visibility = 'hidden'
        }
      }
    })
    await page.waitForLoadState('networkidle')
    await expect.poll(async () => (await sharp(await canvas.screenshot()).stats()).entropy,
      { timeout: 20_000 }).toBeGreaterThan(5)
    await expect(canvas).toHaveScreenshot(`${scenario}.png`, {
      animations: 'disabled', maxDiffPixelRatio: 0.003, timeout: 30_000,
    })
  })
}
