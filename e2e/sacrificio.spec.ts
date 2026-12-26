import { expect, test } from '@playwright/test'
import { STARTER_DECKS, createMatch, type BoardPiece } from '../src/game'

// Quinto Sol: con una carta de Sacrificio en la mano se elige a quién se entrega, y cae esa y no otra.
const piece = (instanceId: string, cardId: string, x: number, y: number, currentHealth: number, owner: 'player' | 'ai' = 'player'): BoardPiece => ({
  instanceId, cardId, owner, position: { x, y }, currentHealth, attackModifier: 0, movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 0, statuses: [],
})

for (const [width, height] of [[1920, 1080], [1366, 768], [975, 810]] as const) {
  test(`el jugador elige a quién sacrifica a ${width} × ${height}`, async ({ page }) => {
    const sol = STARTER_DECKS.find((deck) => deck.faction === 'sol')!, base = createMatch(sol, STARTER_DECKS[1]!, 42)
    const board = [piece('herida', 'monolito-viviente', 2, 5, 1), piece('jaguar', 'guerrero-jaguar', 4, 5, 4), piece('tributo', 'cargador-de-tributo', 5, 6, 2),
      piece('rival', 'golem-azur', 3, 2, 5, 'ai')]
    const match = { ...base, turn: 5, activePlayer: 'player', terrain: [], board, players: { ...base.players, player: { ...base.players.player, mulliganTaken: true,
      hand: [{ instanceId: 'corazon', cardId: 'corazon-ofrecido' }, { instanceId: 'fuente', cardId: base.players.player.deck.find(({ cardId }) => cardId.includes('fuente'))!.cardId }],
      resources: [1, 2, 3].map((n) => ({ instanceId: `esencia-${n}`, cardId: 'fuente-sol', faction: 'sol', exhausted: false })) } } }
    await page.setViewportSize({ width, height })
    await page.addInitScript((saved) => {
      localStorage.setItem('cronicas-nexo-howto-visto', '1')
      localStorage.setItem('cronicas-nexo-preferences', JSON.stringify({ state: { selectedDeckId: 'alimentar-sol', muted: true, graphicsQuality: 'medium', reducedMotion: true, confirmEndTurn: false }, version: 7 }))
      localStorage.setItem('cronicas-nexo-match', JSON.stringify({ state: { match: saved, history: [], matchLog: [], healthHistory: [], startedAtMs: Date.now(), elapsedSeconds: 0 }, version: 2 }))
    }, match)
    await page.goto('/battle')
    await expect(page.getByTestId('battle-board')).toBeVisible({ timeout: 25000 })
    await page.getByRole('button', { name: /Saltar guía/i }).click({ timeout: 2000 }).catch(() => {})
    await page.getByRole('button', { name: /Corazón Ofrecido/ }).first().click()
    const group = page.getByRole('group', { name: 'A quién sacrificas' })
    if (process.env.RUN_SHOTS) { await page.waitForTimeout(900); await page.screenshot({ path: `e2e/__shots__/sacrificio-inicio-${width}x${height}.png` }) }
    // Sin desplazar nada: la pregunta y el botón se salían del panel en las pantallas bajas.
    await expect(group.getByRole('button', { name: /Guerrero Jaguar/ })).toBeInViewport({ ratio: 1 })
    await expect(page.getByRole('button', { name: 'Resolver carta' })).toBeInViewport({ ratio: 1 })
    await expect(group.getByRole('button', { name: /Monolito Viviente/ })).toHaveAttribute('aria-pressed', 'true')
    await group.getByRole('button', { name: /Cargador de Tributo/ }).click()
    await expect(group.getByRole('button', { name: /Cargador de Tributo/ })).toHaveAttribute('aria-pressed', 'true')
    if (process.env.RUN_SHOTS) { await page.waitForTimeout(1200); await page.screenshot({ path: `e2e/__shots__/sacrificio-${width}x${height}.png` }) }
    await page.getByRole('button', { name: 'Resolver carta' }).click()
    await expect.poll(() => page.evaluate(() => {
      const saved = JSON.parse(localStorage.getItem('cronicas-nexo-match') ?? '{}') as { state?: { match?: { board: { instanceId: string }[] } } }
      return saved.state?.match?.board.map(({ instanceId }) => instanceId).filter((id) => id !== 'rival').sort()
    })).toEqual(['herida', 'jaguar'])
  })
}
