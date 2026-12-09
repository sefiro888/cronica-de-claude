import { expect, test } from '@playwright/test'
import type { RootState } from '@react-three/fiber'
import type { useMatchStore as MatchStoreHook } from '../src/store/match'
import { fiberModuleUrl } from './helpers/cameraSnapshot'
import { matchStoreUrl } from './helpers/matchStoreUrl'

// Un ataque nada más cargar (por ejemplo, al reanudar una partida en el turno
// de la IA) dejaba el lienzo en blanco: la baja pedía una textura aún sin
// cargar y la suspensión desmontaba la raíz de R3F.
test('un ataque durante la carga no deja el tablero en blanco', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.addInitScript(() => {
    localStorage.setItem('cronicas-nexo-howto-visto', '1')
    localStorage.setItem('cronicas-nexo-preferences', JSON.stringify({ state: { muted: true, graphicsQuality: 'medium', presentationPace: 'fast' }, version: 7 }))
  })
  const module = matchStoreUrl(page)
  const fiber = fiberModuleUrl(page)
  await page.goto('/battle?leccion=el-choque')
  await expect(page.getByTestId('battle-board')).toBeVisible({ timeout: 25000 })
  const url = await module
  const ok = await page.evaluate(async (module) => {
    const { useMatchStore } = await import(/* @vite-ignore */ module) as { useMatchStore: typeof MatchStoreHook }
    return useMatchStore.getState().dispatch({ type: 'attack-piece', playerId: 'player', attackerId: 'leccion-heraldo', defenderId: 'leccion-rival-1' })
  }, url)
  expect(ok).toBe(true)
  const fiberUrl = await fiber
  const rootAlive = () => page.evaluate(async (fiberUrl) => {
    const { _roots } = await import(/* @vite-ignore */ fiberUrl) as { _roots: ReadonlyMap<HTMLCanvasElement, { store: { getState: () => RootState } }> }
    const canvas = document.querySelector<HTMLCanvasElement>('[data-testid="battle-board"] canvas')
    return Boolean(canvas && _roots.get(canvas)?.store.getState().scene.getObjectByName('battle-view'))
  }, fiberUrl)
  // La baja se resuelve en pocos segundos; la raíz debe seguir viva después.
  await page.waitForTimeout(6000)
  expect(await rootAlive()).toBe(true)
})
