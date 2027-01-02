import { test, expect } from '@playwright/test'
import { STARTER_DECKS, createMatch } from '../src/game'

for (const [width, height] of [[1920, 1080], [1366, 768]]) {
  test(`Goblins vuelve al escenario 3D a ${width} × ${height}`, async ({ page }) => {
    test.setTimeout(90_000)
    await page.setViewportSize({ width, height })
    await page.goto('/play')
    await page.getByRole('button', { name: /El Gremio de la Chispa/ }).click()
    await page.getByRole('button', { name: /Entrar al tablero/ }).click()
    const board = page.getByTestId('battle-board')
    await expect(board.locator('canvas')).toBeVisible({ timeout: 30_000 })
    await expect(board).not.toHaveAttribute('data-layout', 'goblin-illustrated')
    if (process.env.RUN_SHOTS) {
      const guide = page.getByRole('button', { name: /Entendido, a jugar/i })
      if (await guide.isVisible()) await guide.click()
      const keep = page.getByRole('button', { name: /Conservar las diez/i })
      await keep.waitFor({ state: 'visible', timeout: 15_000 })
      await keep.click()
      await page.waitForTimeout(1500)
      await page.screenshot({ path: `e2e/__shots__/desguace-goblin-3d-${width}x${height}.png` })
    }
  })
}

test('una partida guardada en el prototipo ilustrado vuelve al tablero 3D', async ({ page }) => {
  const goblins = STARTER_DECKS.find((deck) => deck.faction === 'goblins')!
  // Ese tablero ya no existe en las reglas: se guarda como lo dejaría una partida de entonces, con su abismo.
  const match = { ...createMatch(goblins, STARTER_DECKS[1]!, 91), boardLayout: 'goblin-illustrated', terrain: [{ kind: 'water', position: { x: 7, y: 1 } }] }
  await page.addInitScript((saved) => {
    localStorage.setItem('cronicas-nexo-howto-visto', '1')
    localStorage.setItem('cronicas-nexo-preferences', JSON.stringify({ state: {
      selectedDeckId: 'gremio-chispa', scenario: 'desguace-goblin', muted: true,
      graphicsQuality: 'medium', reducedMotion: true, confirmEndTurn: false,
    }, version: 7 }))
    localStorage.setItem('cronicas-nexo-match', JSON.stringify({ state: {
      match: saved, history: [], matchLog: [], healthHistory: [], startedAtMs: Date.now(), elapsedSeconds: 0,
    }, version: 2 }))
  }, match)
  await page.goto('/battle')
  await expect(page.getByTestId('battle-board').locator('canvas')).toBeVisible({ timeout: 30_000 })
  await expect(page.getByTestId('battle-board')).not.toHaveAttribute('data-layout', 'goblin-illustrated')
  const guide = page.getByRole('button', { name: /Entendido, a jugar/i })
  if (await guide.isVisible()) await guide.click()
  await page.getByRole('button', { name: /Conservar las diez/i }).click()
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('cronicas-nexo-match')!).state.match)
  expect(saved.boardLayout).toBe('standard')
  expect(saved.terrain.some((tile: { kind: string }) => tile.kind === 'water')).toBe(false)
})
