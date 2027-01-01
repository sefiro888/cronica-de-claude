import { expect, test, type Page } from '@playwright/test'
import type { MatchState } from '../src/game'
import { matchStoreUrl } from './helpers/matchStoreUrl'

/** H11 y H12: la revancha con los mazos cambiados y la serie de tres, contra la IA. */
const shot = async (page: Page, name: string) => {
  if (!process.env.SHOTS_DIR) return
  for (const [width, height] of [[1920, 1080], [975, 810]] as const) {
    await page.setViewportSize({ width, height })
    await page.screenshot({ path: `${process.env.SHOTS_DIR}/${name}-${width}.png`, fullPage: name.startsWith('serie') })
  }
}
const finish = (page: Page, url: string, winner: 'player' | 'ai') => page.evaluate(async ({ url, winner }) => {
  const { useMatchStore } = await import(/* @vite-ignore */ url)
  const store = useMatchStore.getState()
  const loser = winner === 'player' ? 'ai' : 'player'
  store.replaceMatch({ ...store.match, phase: 'finished', winner, players: { ...store.match.players, [loser]: { ...store.match.players[loser], nexusHealth: 0 } } })
}, { url, winner })
const seats = (page: Page) => page.evaluate(() => {
  const { match } = (JSON.parse(localStorage.getItem('cronicas-nexo-match')!) as { state: { match: MatchState } }).state
  return { own: match.players.player.commanderId, foe: match.players.ai.commanderId }
})
test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.addInitScript(() => {
    localStorage.setItem('cronicas-nexo-howto-visto', '1')
    if (!localStorage.getItem('cronicas-nexo-preferences')) localStorage.setItem('cronicas-nexo-preferences', JSON.stringify({ state: { selectedDeckId: 'furia-caldera', muted: true, graphicsQuality: 'low', reducedMotion: true }, version: 7 }))
  })
})

test('H11: la revancha cambia los mazos y aguanta una recarga', async ({ page }) => {
  test.setTimeout(90_000)
  const module = matchStoreUrl(page)
  await page.goto('/battle')
  const url = await module
  await expect(page.getByTestId('battle-board')).toBeVisible({ timeout: 25000 })
  const before = await seats(page)
  await finish(page, url, 'player')
  const swap = page.getByTestId('cambiar-mazos')
  await expect(swap).toBeVisible({ timeout: 15000 })
  await shot(page, 'cambio')
  await swap.click()
  await expect.poll(() => seats(page)).toEqual({ own: before.foe, foe: before.own })
  await page.reload()
  await expect(page.getByTestId('battle-board')).toBeVisible({ timeout: 25000 })
  expect(await seats(page)).toEqual({ own: before.foe, foe: before.own })
})

test('H12: se prohíbe uno, no se repite el que gana y la serie acaba con los dos', async ({ page }) => {
  test.setTimeout(150_000)
  await page.goto('/serie')
  for (const name of ['Furia', 'Arcano', 'Naturaleza']) await page.getByRole('button', { name: new RegExp(`Llevar .* · ${name}`) }).click()
  await expect(page.getByTestId('trio-elegidos')).toContainText('3 de 3')
  await shot(page, 'serie-elegir')
  await page.getByRole('button', { name: 'Empezar la serie' }).click()
  await page.getByLabel('Los tres mazos del rival').getByRole('button').first().click()
  await expect(page.getByText('Prohibido', { exact: true })).toHaveCount(2)
  await shot(page, 'serie-prohibir')
  for (const [index, result] of (['player', 'ai', 'player'] as const).entries()) {
    await page.getByLabel('Tus tres mazos').getByRole('button').first().click()
    const module = matchStoreUrl(page)
    await page.reload()
    await page.getByTestId('jugar-serie').click()
    const url = await module
    await expect(page.getByTestId('battle-board')).toBeVisible({ timeout: 25000 })
    await finish(page, url, result)
    await page.getByTestId('volver-serie').click({ timeout: 15000 })
    await expect(page.getByTestId('serie').locator('ol li')).toHaveCount(index + 1)
    if (index === 0) await expect(page.getByLabel('Tus tres mazos').getByRole('button')).toHaveCount(1)
  }
  await expect(page.getByRole('heading', { name: '¡La serie es tuya!' })).toBeVisible()
  await shot(page, 'serie-fin')
})
