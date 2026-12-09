import { expect, test, type Page } from '@playwright/test'
import type { GameAction } from '../src/game'
import type { useMatchStore as MatchStoreHook } from '../src/store/match'
import { matchStoreUrl } from './helpers/matchStoreUrl'

/**
 * Crónica navegable: la tecla C la abre, agrupa por turno, las flechas
 * recorren las jugadas sin mover el cursor del tablero y los filtros separan
 * las jugadas propias de las del rival. Usa la lección 1 como partida corta.
 */
const send = (page: Page, module: string, action: GameAction) => page.evaluate(async ({ module, action }) => {
  const { useMatchStore } = await import(/* @vite-ignore */ module) as { useMatchStore: typeof MatchStoreHook }
  return useMatchStore.getState().dispatch(action)
}, { module, action })

for (const [width, height] of [[1920, 1080], [1366, 768]] as const) {
  test(`crónica con teclado y filtros a ${width} × ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.addInitScript(() => {
      localStorage.setItem('cronicas-nexo-howto-visto', '1')
      localStorage.setItem('cronicas-nexo-preferences', JSON.stringify({ state: { muted: true, graphicsQuality: 'medium' }, version: 7 }))
    })
    const module = matchStoreUrl(page)
    await page.goto('/battle?leccion=primeros-pasos')
    await expect(page.getByTestId('battle-board')).toBeVisible({ timeout: 25000 })
    const url = await module
    expect(await send(page, url, { type: 'play-resource', playerId: 'player', cardInstanceId: 'leccion-mano-0' })).toBe(true)
    expect(await send(page, url, { type: 'attack-nexus', playerId: 'player', attackerId: 'leccion-lancera' })).toBe(true)
    // Las cinemáticas capturan Escape para saltarse: se espera a que acabe el golpe.
    await expect.poll(() => page.evaluate(async (module) => {
      const { useMatchStore } = await import(/* @vite-ignore */ module) as { useMatchStore: typeof MatchStoreHook }
      const state = useMatchStore.getState()
      return state.pendingAnimations.length === 0 && !state.currentEvent
    }, url), { timeout: 20000 }).toBe(true)

    const toggle = page.getByRole('button', { name: 'Crónica de batalla' })
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await page.locator('body').press('c')
    await expect(toggle).toHaveAttribute('aria-expanded', 'true')
    const list = page.getByRole('list', { name: /Jugadas/ })
    await expect(list).toContainText('Turno 3')
    const plays = list.locator('li[tabindex]')
    await expect(plays.first()).toBeFocused()
    expect(await plays.count()).toBeGreaterThanOrEqual(3)
    await page.keyboard.press('ArrowDown')
    await expect(plays.nth(1)).toBeFocused()
    await page.keyboard.press('End')
    await expect(plays.last()).toBeFocused()

    await page.getByRole('button', { name: 'Rival', exact: true }).click()
    await expect(list).toContainText('Aún no hay jugadas de este bando')
    await page.getByRole('button', { name: 'Tú', exact: true }).click()
    await expect(list.locator('li[data-by="player"]')).toHaveCount(2)
    await expect(list.locator('li[data-by="info"]')).toHaveCount(0)

    await list.locator('li[tabindex]').first().focus()
    await page.keyboard.press('Escape')
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
  })
}
