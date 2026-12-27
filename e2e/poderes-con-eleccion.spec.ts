import { expect, test, type Page } from '@playwright/test'
import { CARD_BY_ID, STARTER_DECKS, createMatch, type BoardPiece, type FactionId, type MatchState } from '../src/game'

// Zeph y Márnak gastaban su único poder sin que pasara nada: ahora preguntan a quién se lo das y lo cumplen.
const CASES = [
  { faction: 'void', commanderId: 'zeph-sin-orilla', power: /Marea sin Orilla/i, unit: 'basilisco-caos', title: 'Elige quién vuelve a la carga' },
  { faction: 'nature', commanderId: 'marnak-raiz-profunda', power: /Raíz que Sostiene/i, unit: 'oso-forestal', title: 'Elige a quién sostiene la raíz' },
] as const satisfies readonly { faction: FactionId; commanderId: string; power: RegExp; unit: string; title: string }[]

const saved = (page: Page) => page.evaluate(() => (JSON.parse(localStorage.getItem('cronicas-nexo-match') ?? '{}') as { state?: { match?: MatchState } }).state?.match)

for (const [width, height] of [[1920, 1080], [1366, 768], [975, 810]] as const) {
  for (const { faction, commanderId, power, unit, title } of CASES) {
    test(`${commanderId}: el poder pregunta a quién y lo cumple a ${width} × ${height}`, async ({ page }) => {
      const deck = STARTER_DECKS.find((candidate) => candidate.faction === faction)!
      const source = deck.cards.find(({ cardId }) => CARD_BY_ID[cardId]?.type === 'mana')!.cardId
      const base = createMatch({ ...deck, commanderId }, STARTER_DECKS[0]!, 42)
      const board: BoardPiece[] = [2, 5].map((x, index) => ({
        instanceId: `mia-${index}`, cardId: unit, owner: 'player', position: { x, y: 5 }, currentHealth: CARD_BY_ID[unit]!.health!,
        attackModifier: 0, enteredOnTurn: 0, movedThisTurn: true, attackedThisTurn: true, statuses: [],
      }))
      const match: MatchState = { ...base, turn: 5, activePlayer: 'player', terrain: [], board, players: { ...base.players, player: {
        ...base.players.player, mulliganTaken: true, nexusHealth: 20,
        resources: Array.from({ length: 6 }, (_, n) => ({ instanceId: `r-${n}`, cardId: source, faction, exhausted: false })),
      } } }
      await page.setViewportSize({ width, height })
      await page.addInitScript(({ match, deckId, leader }) => {
        localStorage.setItem('cronicas-nexo-howto-visto', '1')
        localStorage.setItem('cronicas-nexo-preferences', JSON.stringify({ state: { selectedDeckId: deckId, commanderByDeck: { [deckId]: leader }, muted: true, reducedMotion: true, graphicsQuality: 'medium', confirmEndTurn: false }, version: 7 }))
        localStorage.setItem('cronicas-nexo-match', JSON.stringify({ state: { match, history: [], matchLog: [], healthHistory: [], startedAtMs: Date.now(), elapsedSeconds: 0 }, version: 2 }))
      }, { match, deckId: deck.id, leader: commanderId })
      await page.goto('/battle')
      await expect(page.getByTestId('battle-board')).toBeVisible({ timeout: 25000 })
      await page.getByRole('button', { name: /Saltar guía/i }).click({ timeout: 2000 }).catch(() => {})
      await page.getByRole('button', { name: power }).click()
      const bar = page.getByRole('group', { name: 'Elección táctica' })
      await expect(bar).toContainText(title, { timeout: 15000 })
      if (process.env.RUN_SHOTS) { await page.waitForTimeout(700); await page.screenshot({ path: `e2e/__shots__/poder-${faction}-${width}x${height}.png` }) }
      await bar.getByRole('button', { name: new RegExp(`^${CARD_BY_ID[unit]!.name}`) }).first().click()
      await expect(bar).toBeHidden()
      const after = (await saved(page))!
      const chosen = after.board.filter((piece) => faction === 'void' ? !piece.attackedThisTurn && !piece.movedThisTurn : piece.attackModifier === 2)
      expect(chosen).toHaveLength(1)
      expect(after.players.player.commanderPowerUsed).toBe(true)
      if (faction === 'nature') expect(after.players.player.nexusHealth).toBe(25)
    })
  }
}
