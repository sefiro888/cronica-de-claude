import { expect, test } from '@playwright/test'
import type { MatchState } from '../src/game'
import type { useMatchStore as MatchStoreHook } from '../src/store/match'
import { matchStoreUrl } from './helpers/matchStoreUrl'

/**
 * Liga contra la IA (11 dic.): se empieza temporada, el resto de la jornada
 * se simula solo, se juega el partido propio y al ganarlo la Liga pasa a la
 * jornada 2 con el resultado anotado.
 */
test('jugar y ganar la jornada 1 de la Liga', async ({ page }) => {
  test.setTimeout(90_000)
  await page.setViewportSize({ width: 1600, height: 900 })
  await page.addInitScript(() => {
    localStorage.setItem('cronicas-nexo-howto-visto', '1')
    localStorage.setItem('cronicas-nexo-preferences', JSON.stringify({ state: { muted: true, graphicsQuality: 'medium' }, version: 7 }))
  })
  // El store de partidas ya se carga con la Liga: se escucha desde el principio.
  const module = matchStoreUrl(page)
  await page.goto('/liga')
  await page.getByTestId('empezar-liga').click()
  const play = page.getByTestId('jugar-liga')
  await expect(play).toBeEnabled({ timeout: 20000 })
  await expect(page.getByText('Jornada 1 de 25')).toBeVisible()
  if (process.env.SHOTS_DIR) await page.screenshot({ path: `${process.env.SHOTS_DIR}/liga-jornada.png`, fullPage: true })

  await play.click()
  await expect(page.getByTestId('battle-board')).toBeVisible({ timeout: 25000 })
  const url = await module
  await page.evaluate(async (url) => {
    const { useMatchStore } = await import(/* @vite-ignore */ url) as { useMatchStore: typeof MatchStoreHook }
    const store = useMatchStore.getState()
    const m = store.match! as MatchState
    store.replaceMatch({ ...m, phase: 'finished', winner: 'player', players: { ...m.players, ai: { ...m.players.ai, nexusHealth: 0 } } })
  }, url)
  const back = page.getByTestId('volver-liga')
  await expect(back).toBeVisible({ timeout: 15000 })
  await back.click()
  await expect(page).toHaveURL(/\/liga$/)
  await expect(page.getByText('Jornada 2 de 25')).toBeVisible({ timeout: 20000 })
  const mine = page.getByTestId('clasificacion-liga').locator('tr[data-me]')
  await expect(mine.locator('td').nth(6)).toHaveText('3')
  if (process.env.SHOTS_DIR) await page.screenshot({ path: `${process.env.SHOTS_DIR}/liga-jornada2.png`, fullPage: true })
})
