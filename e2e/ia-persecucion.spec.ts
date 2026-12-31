import { expect, test } from '@playwright/test'
import { STARTER_DECKS, commanderCardId, createMatch, type MatchState } from '../src/game'

for (const [width, height] of [[975, 810], [1366, 768], [1920, 1080]] as const) {
  test(`la IA vuelve a por el comandante desplegado a ${width} × ${height}`, async ({ page }) => {
    test.setTimeout(90000)
    const errors: string[] = []
    page.on('pageerror', error => errors.push(error.message))
    const own = STARTER_DECKS.find(deck => deck.faction === 'genios')!
    const rival = STARTER_DECKS.find(deck => deck.faction === 'fury')!
    const base = createMatch(own, rival, 731, { commanderTrial: true })
    const match: MatchState = { ...base, turn: 10, activePlayer: 'ai', terrain: [], animations: [], board: [
      { instanceId: 'commander-player', cardId: commanderCardId(base.players.player.commanderId), commander: true, owner: 'player', position: { x: 3, y: 1 },
        currentHealth: 35, attackModifier: 0, movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 1, statuses: [] },
      { instanceId: 'perseguidora', cardId: 'genios-ifrit-encadenado', owner: 'ai', position: { x: 3, y: 7 },
        currentHealth: 4, attackModifier: 0, movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 1, statuses: [] },
    ], players: {
      player: { ...base.players.player, hand: [], resources: [], commanderPowerUsed: true, mulliganTaken: true },
      ai: { ...base.players.ai, hand: [], resources: [], commanderPowerUsed: true, mulliganTaken: true },
    } }
    await page.setViewportSize({ width, height })
    await page.addInitScript(saved => {
      localStorage.setItem('cronicas-nexo-howto-visto', '1')
      localStorage.setItem('cronicas-nexo-preferences', JSON.stringify({ state: {
        selectedDeckId: 'corte-de-las-lamparas', scenario: 'auto', muted: true, graphicsQuality: 'medium', reducedMotion: true, confirmEndTurn: false, aiDifficulty: 'normal',
      }, version: 7 }))
      localStorage.setItem('cronicas-nexo-match', JSON.stringify({ state: { match: saved, history: [], matchLog: [], healthHistory: [], startedAtMs: Date.now(), elapsedSeconds: 0 }, version: 2 }))
    }, match)
    await page.goto('/battle')
    await expect(page.getByTestId('battle-board').locator('canvas')).toBeVisible({ timeout: 30000 })
    const savedMatch = () => page.evaluate(() => (JSON.parse(localStorage.getItem('cronicas-nexo-match')!) as { state: { match: MatchState } }).state.match)
    await expect.poll(async () => (await savedMatch()).activePlayer, { timeout: 45000 }).toBe('player')
    const after = await savedMatch()
    expect(after.board.find(piece => piece.instanceId === 'perseguidora')!.position.y).toBeLessThan(7)
    expect(after.board.find(piece => piece.commander)!.currentHealth).toBe(after.players.player.nexusHealth)
    await expect(page.getByRole('button', { name: 'Finalizar turno', exact: true })).toBeInViewport()
    await page.screenshot({ path: `e2e/__shots__/ia-persigue-${width}.png` })
    expect(errors).toEqual([])
  })
}
