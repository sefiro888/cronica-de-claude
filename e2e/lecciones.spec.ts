import { expect, test, type Page } from '@playwright/test'
import type { GameAction } from '../src/game'
import type { useMatchStore as MatchStoreHook } from '../src/store/match'
import { matchStoreUrl } from './helpers/matchStoreUrl'

/**
 * Tutorial jugable: se entra desde «Jugar», el panel muestra las metas de la
 * lección y se tachan solas cuando el motor confirma la jugada. Al ganar, el
 * panel ofrece la lección siguiente en vez del diálogo de resultado.
 */
const send = (page: Page, module: string, action: GameAction) => page.evaluate(async ({ module, action }) => {
  const { useMatchStore } = await import(/* @vite-ignore */ module) as { useMatchStore: typeof MatchStoreHook }
  return useMatchStore.getState().dispatch(action)
}, { module, action })

for (const [width, height] of [[1920, 1080], [1366, 768]] as const) {
  test(`lección 1 del tutorial de principio a fin a ${width} × ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.addInitScript(() => {
      localStorage.setItem('cronicas-nexo-howto-visto', '1')
      localStorage.setItem('cronicas-nexo-preferences', JSON.stringify({ state: { muted: true, graphicsQuality: 'medium' }, version: 7 }))
    })
    const module = matchStoreUrl(page)
    await page.goto('/play')
    const lessons = page.getByRole('region', { name: 'Aprende a jugar' })
    await expect(lessons.getByRole('link').filter({ hasNotText: 'Jugar la guía' })).toHaveCount(3)
    await lessons.getByRole('link', { name: /Primeros pasos/ }).click()
    await expect(page.getByTestId('battle-board')).toBeVisible({ timeout: 25000 })
    const url = await module
    const panel = page.getByRole('complementary', { name: /Lección 1/ })
    await expect(panel).toBeVisible()
    await expect(panel.locator('li[data-done]')).toHaveCount(0)
    // El panel no puede tapar la mano ni el botón de turno.
    const box = (await panel.boundingBox())!
    const end = await page.getByRole('button', { name: "Finalizar turno" }).first().boundingBox()
    if (end) expect(box.y + box.height <= end.y || box.x + box.width <= end.x || end.x + end.width <= box.x).toBe(true)

    expect(await send(page, url, { type: 'play-resource', playerId: 'player', cardInstanceId: 'leccion-mano-0' })).toBe(true)
    await expect(panel.locator('li[data-done]')).toHaveCount(1)
    expect(await send(page, url, { type: 'play-card', playerId: 'player', cardInstanceId: 'leccion-mano-1', position: { x: 1, y: 7 } })).toBe(true)
    expect(await send(page, url, { type: 'attack-nexus', playerId: 'player', attackerId: 'leccion-lancera' })).toBe(true)
    await expect(panel.locator('li[data-done]')).toHaveCount(3)

    // Rematar el Nexo: se deja con 1 de Vida y se golpea de nuevo en el turno siguiente.
    await page.evaluate(async (module) => {
      const { useMatchStore } = await import(/* @vite-ignore */ module) as { useMatchStore: typeof MatchStoreHook }
      const store = useMatchStore.getState()
      const match = store.match!
      store.replaceMatch({
        ...match,
        board: match.board.map((unit) => unit.instanceId === 'leccion-lancera' ? { ...unit, attackedThisTurn: false } : unit),
        players: { ...match.players, ai: { ...match.players.ai, nexusHealth: 1 } },
      })
    }, url)
    expect(await send(page, url, { type: 'attack-nexus', playerId: 'player', attackerId: 'leccion-lancera' })).toBe(true)
    await expect(panel.locator('li[data-done]')).toHaveCount(4, { timeout: 15000 })
    await expect(panel.getByRole('link', { name: /Siguiente: El choque/ })).toBeVisible({ timeout: 20000 })
    await expect(page.getByRole('dialog', { name: /Victoria|Derrota/ })).toHaveCount(0)
    expect(await page.evaluate(() => localStorage.getItem('cronicas-nexo-lecciones'))).toContain('primeros-pasos')
  })
}
