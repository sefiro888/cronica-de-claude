import { expect, test } from '@playwright/test'
import type { MatchState } from '../src/game'
import type { useMatchStore as MatchStoreHook } from '../src/store/match'
import { matchStoreUrl } from './helpers/matchStoreUrl'

/**
 * «Rematar» (11 dic.): el propietario lo pulsaba y no pasaba nada. La escena
 * del golpe de gracia reiniciaba su temporizador con cada redibujado. Ahora
 * al pulsarlo sale la escena y después el ataque al Nexo se hace solo.
 */
test('pulsar Rematar derriba el Nexo rival', async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 900 })
  await page.addInitScript(() => {
    localStorage.setItem('cronicas-nexo-howto-visto', '1')
    localStorage.setItem('cronicas-nexo-preferences', JSON.stringify({ state: { muted: true, graphicsQuality: 'medium' }, version: 7 }))
  })
  const module = matchStoreUrl(page)
  await page.goto('/battle?leccion=primeros-pasos')
  await expect(page.getByTestId('battle-board')).toBeVisible({ timeout: 25000 })
  const url = await module
  await page.evaluate(async (url) => {
    const { useMatchStore } = await import(/* @vite-ignore */ url) as { useMatchStore: typeof MatchStoreHook }
    const store = useMatchStore.getState()
    const m = store.match! as MatchState
    store.replaceMatch({ ...m, players: { ...m.players, ai: { ...m.players.ai, nexusHealth: 1 } } })
  }, url)
  const button = page.getByTestId('rematar')
  await expect(button).toBeVisible({ timeout: 10000 })
  if (process.env.SHOTS_DIR) {
    await page.waitForTimeout(700)
    // Captura por recorte: el botón nunca deja de animarse, y la del
    // elemento espera a que esté quieto.
    const box = (await button.boundingBox())!
    await page.screenshot({ path: `${process.env.SHOTS_DIR}/rematar.png`, animations: 'allow', clip: { x: box.x - 30, y: box.y - 30, width: box.width + 60, height: box.height + 60 } })
  }
  // Mientras dura la escena, el ratón y los redibujados no deben cortarla.
  // force: el botón late sin parar y Playwright esperaría a verlo quieto.
  await button.click({ force: true })
  await expect(page.getByText('¡Golpe de gracia!')).toBeVisible()
  for (let step = 0; step < 8; step++) {
    await page.mouse.move(400 + step * 60, 300 + step * 20)
    await page.waitForTimeout(150)
  }
  await expect.poll(() => page.evaluate(async (url) => {
    const { useMatchStore } = await import(/* @vite-ignore */ url) as { useMatchStore: typeof MatchStoreHook }
    return useMatchStore.getState().match?.players.ai.nexusHealth
  }, url), { timeout: 8000 }).toBe(0)
})
