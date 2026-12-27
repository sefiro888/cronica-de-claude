import { expect, test, type Page } from '@playwright/test'
import { CARD_BY_ID, STARTER_DECKS, createMatch, type BoardPiece, type MatchState } from '../src/game'

/**
 * El poder del comandante: una vez por partida, se paga con Esencia y es la
 * única jugada que no sale de una carta.
 */
const enemy = (instanceId: string, x: number): BoardPiece => ({
  instanceId, cardId: 'golem-azur', owner: 'ai', position: { x, y: 2 }, currentHealth: CARD_BY_ID['golem-azur']!.health!,
  attackModifier: 0, enteredOnTurn: 0, movedThisTurn: false, attackedThisTurn: false, statuses: [],
})

const open = async (page: Page, board: readonly BoardPiece[], essence: number) => {
  const deck = STARTER_DECKS.find(({ id }) => id === 'furia-caldera')!
  const source = deck.cards.find(({ cardId }) => CARD_BY_ID[cardId]?.type === 'mana')!.cardId
  const base = createMatch(deck, STARTER_DECKS.find(({ faction }) => faction === 'arcane')!, 42)
  const match: MatchState = { ...base, turn: 5, activePlayer: 'player', terrain: [], board, players: { ...base.players, player: {
    ...base.players.player, mulliganTaken: true,
    resources: Array.from({ length: essence }, (_, n) => ({ instanceId: `r-${n}`, cardId: source, faction: 'fury' as const, exhausted: false })),
  } } }
  await page.addInitScript((saved) => {
    localStorage.setItem('cronicas-nexo-howto-visto', '1')
    localStorage.setItem('cronicas-nexo-preferences', JSON.stringify({
      state: { muted: true, reducedMotion: true, selectedDeckId: 'furia-caldera', confirmEndTurn: false }, version: 7,
    }))
    localStorage.setItem('cronicas-nexo-match', JSON.stringify({ state: { match: saved, history: [], matchLog: [], healthHistory: [], startedAtMs: Date.now(), elapsedSeconds: 0 }, version: 2 }))
  }, match)
  await page.goto('/battle')
  await expect(page.getByTestId('battle-board')).toBeVisible({ timeout: 25_000 })
  await page.getByRole('button', { name: /Saltar guía/i }).click({ timeout: 4000 }).catch(() => {})
  return page.getByRole('button', { name: /Poder único.*Erupción de la Caldera/i })
}

test('el poder del comandante se lanza una vez y se agota', async ({ page }) => {
  test.setTimeout(120_000)
  const poder = await open(page, [enemy('golem-1', 3), enemy('golem-2', 5)], 0)
  await expect(poder).toBeVisible()
  // Sin Esencia no se puede usar.
  await expect(poder).toBeDisabled()

  // Con Esencia, sí.
  await page.keyboard.press('Control+Shift+KeyD')
  const essence = page.getByRole('button', { name: '+1 Esencia' })
  await essence.waitFor({ state: 'visible' })
  for (let i = 0; i < 6; i += 1) await essence.click()
  await page.keyboard.press('Control+Shift+KeyD')
  await expect(poder).toBeEnabled()
  await poder.click()

  // Ya gastado: queda deshabilitado y lo dice.
  await expect(poder).toBeDisabled()
  await expect(poder).toContainText(/Ya lo has usado/i)
})

// Solo hay uno por partida: sin nadie a quien herir se perdía entero.
test('un poder que no haría nada avisa y se conserva', async ({ page }) => {
  test.setTimeout(120_000)
  const poder = await open(page, [], 6)
  await expect(poder).toBeEnabled()
  await poder.click()
  await expect(page.getByText('Erupción de la Caldera no haría nada ahora mismo. Guárdalo para otro momento.').first()).toBeVisible()
  await expect(poder).toBeEnabled()
  await expect(poder).not.toContainText(/Ya lo has usado/i)
})
