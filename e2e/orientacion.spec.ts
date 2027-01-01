import { expect, test } from '@playwright/test'
import { STARTER_DECKS, createMatch, CARD_BY_ID, type MatchState } from '../src/game'

for (const [width, height] of [[1920, 1080], [1366, 768], [975, 810]] as const) {
  test(`cede el turno directamente con frente fijo a ${width} × ${height}`, async ({ page }) => {
    const base = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 128)
    const match: MatchState = { ...base, turn: 5, phase: 'main', terrain: [], animations: [], board: [
      { instanceId: 'propia', cardId: 'sabueso-brasa', owner: 'player', position: { x: 3, y: 4 }, currentHealth: 1,
        attackModifier: 0, movedThisTurn: true, attackedThisTurn: true, enteredOnTurn: 1, statuses: [] },
      { instanceId: 'enemiga', cardId: 'oso-forestal', owner: 'ai', position: { x: 3, y: 2 }, currentHealth: CARD_BY_ID['oso-forestal']!.health!,
        attackModifier: 0, movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 1, statuses: [] },
    ], players: { player: { ...base.players.player, mulliganTaken: true }, ai: { ...base.players.ai, mulliganTaken: true } } }
    await page.setViewportSize({ width, height })
    await page.addInitScript(saved => {
      localStorage.setItem('cronicas-nexo-howto-visto', '1')
      localStorage.setItem('cronicas-nexo-preferences', JSON.stringify({ state: {
        selectedDeckId: 'furia-caldera', muted: true, scenario: 'aether-citadel', graphicsQuality: 'medium',
        reducedMotion: true, confirmEndTurn: false,
      }, version: 7 }))
      localStorage.setItem('cronicas-nexo-match', JSON.stringify({ state: { match: saved, history: [], matchLog: [],
        healthHistory: [], startedAtMs: Date.now(), elapsedSeconds: 0 }, version: 2 }))
    }, match)
    await page.goto('/battle')
    await expect(page.getByTestId('battle-board')).toBeVisible({ timeout: 25000 })
    await expect(page.getByTestId('battle-intro')).toBeHidden({ timeout: 20000 })
    await expect(page.getByRole('button', { name: /Mirar al/ })).toHaveCount(0)
    // Todas miran siempre al rival: la letra del frente ya no decía nada y se quitó.
    await expect(page.getByTestId('ficha-propia')).toBeVisible()
    await expect(page.getByTestId('ficha-propia').getByLabel(/^Frente/)).toHaveCount(0)
    await page.screenshot({ path: `e2e/__shots__/frente-fijo-${width}x${height}.png` })
    await page.getByRole('button', { name: 'Finalizar turno', exact: true }).click()
    await expect(page.getByRole('dialog', { name: 'Revisa tu defensa' })).toHaveCount(0)
    await expect.poll(() => page.evaluate(() => {
      const saved = JSON.parse(localStorage.getItem('cronicas-nexo-match')!) as { state: { history: unknown[] } }
      return saved.state.history.length
    })).toBeGreaterThan(0)
  })
}
