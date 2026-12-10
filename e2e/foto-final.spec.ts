import { expect, test } from '@playwright/test'
import { CARD_BY_ID, STARTER_DECKS, createMatch, type BoardPiece, type MatchState, type PlayerId } from '../src/game'
import { matchStoreUrl } from './helpers/matchStoreUrl'

const piece = (instanceId: string, cardId: string, owner: PlayerId, x: number, y: number): BoardPiece => ({
  instanceId, cardId, owner, position: { x, y }, currentHealth: CARD_BY_ID[cardId]!.health ?? 1,
  attackModifier: 0, movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 0, statuses: [],
})

// V88: al acabar se fotografía el tablero y la foto sale en el resumen.
for (const [width, height] of [[1920, 1080], [1366, 768]] as const) {
  test(`el resumen muestra la foto del desenlace a ${width} × ${height}`, async ({ page }) => {
    const base = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 42)
    const match: MatchState = {
      ...base, turn: 6, phase: 'main', terrain: [],
      board: [piece('a', 'heraldo-de-la-ruina', 'player', 2, 5), piece('c', 'clerigo-luz', 'ai', 5, 2)],
      players: { player: { ...base.players.player, mulliganTaken: true }, ai: { ...base.players.ai, mulliganTaken: true } },
    }
    await page.setViewportSize({ width, height })
    await page.addInitScript((saved) => {
      localStorage.setItem('cronicas-nexo-howto-visto', '1')
      localStorage.setItem('cronicas-nexo-preferences', JSON.stringify({ state: { scenario: 'aether-citadel', graphicsQuality: 'medium', muted: true }, version: 7 }))
      localStorage.setItem('cronicas-nexo-match', JSON.stringify({ state: { match: saved, history: [], matchLog: [], healthHistory: [], startedAtMs: Date.now(), elapsedSeconds: 0 }, version: 2 }))
    }, match)
    const module = matchStoreUrl(page)
    await page.goto('/battle')
    await expect(page.getByTestId('battle-board')).toBeVisible({ timeout: 25000 })
    const url = await module
    await page.waitForTimeout(4000)
    await page.evaluate(async (module) => {
      const { useMatchStore } = await import(/* @vite-ignore */ module) as { useMatchStore: { getState: () => { match: Record<string, unknown> }; setState: (patch: unknown) => void } }
      const state = useMatchStore.getState()
      useMatchStore.setState({ match: { ...state.match, winner: 'player' } })
    }, url)
    const photo = page.getByRole('img', { name: 'El tablero en el desenlace' })
    await expect(photo).toBeVisible({ timeout: 10000 })
    // La foto no es un lienzo vacío: el JPEG de una escena tiene cierto peso.
    expect((await photo.getAttribute('src'))!.length).toBeGreaterThan(8000)
    await expect(page.getByRole('button', { name: 'Volver al inicio' })).toBeInViewport()
    if (process.env.RUN_SHOTS) await page.waitForTimeout(900)
    if (process.env.RUN_SHOTS) await page.screenshot({ path: `e2e/__shots__/foto-final-${width}x${height}.png` })
  })
}

// Mejora 75: tras una derrota sale un consejo concreto y el resumen sigue cabiendo.
test('la derrota muestra un consejo concreto sin sacar los botones de pantalla a 1366 × 768', async ({ page }) => {
  const base = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 42)
  const match: MatchState = {
    ...base, turn: 6, phase: 'main', terrain: [],
    board: [piece('a', 'heraldo-de-la-ruina', 'player', 2, 5), piece('c', 'clerigo-luz', 'ai', 5, 2)],
    players: { player: { ...base.players.player, mulliganTaken: true }, ai: { ...base.players.ai, mulliganTaken: true } },
  }
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.addInitScript((saved) => {
    localStorage.setItem('cronicas-nexo-howto-visto', '1')
    localStorage.setItem('cronicas-nexo-preferences', JSON.stringify({ state: { scenario: 'aether-citadel', graphicsQuality: 'medium', muted: true }, version: 7 }))
    localStorage.setItem('cronicas-nexo-match', JSON.stringify({ state: { match: saved, history: [], matchLog: [], healthHistory: [], startedAtMs: Date.now(), elapsedSeconds: 0 }, version: 2 }))
  }, match)
  const module = matchStoreUrl(page)
  await page.goto('/battle')
  await expect(page.getByTestId('battle-board')).toBeVisible({ timeout: 25000 })
  const url = await module
  await page.waitForTimeout(3000)
  await page.evaluate(async (module) => {
    const { useMatchStore } = await import(/* @vite-ignore */ module) as { useMatchStore: { getState: () => { match: Record<string, unknown> }; setState: (patch: unknown) => void } }
    const state = useMatchStore.getState()
    useMatchStore.setState({ match: { ...state.match, winner: 'ai' } })
  }, url)
  await expect(page.getByTestId('defeat-advice')).toContainText('muy pronto', { timeout: 10000 })
  await expect(page.getByRole('button', { name: 'Volver al inicio' })).toBeInViewport()
  // Mejora 145: la encuesta va debajo y se guarda solo en este navegador.
  await page.getByTestId('match-survey').getByRole('button', { name: /Regular/ }).click()
  await expect(page.getByTestId('match-survey')).toContainText('Gracias')
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('cronicas-nexo-encuesta') ?? '{}'))
  expect(saved.state.entries).toEqual([expect.objectContaining({ seed: 42, answer: 'regular', won: false })])
})
