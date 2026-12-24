import { expect, test } from '@playwright/test'
import { STARTER_DECKS, createMatch, type MatchState } from '../src/game'

// G35: mientras cae el Nexo se cuenta quién lo ha derribado, y el resultado lo repite.
test('el final cuenta quién ha dado el último golpe y que ha sido por los pelos', async ({ page }) => {
  test.setTimeout(90_000)
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  const base = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 42)
  const match: MatchState = {
    ...base, turn: 7, phase: 'main', activePlayer: 'player', terrain: [], animations: [],
    board: [{ instanceId: 'verdugo', cardId: 'sabueso-brasa', owner: 'player', position: { x: 3, y: 0 }, currentHealth: 1, attackModifier: 0, movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 0, statuses: [] }],
    players: { player: { ...base.players.player, mulliganTaken: true, nexusHealth: 2 }, ai: { ...base.players.ai, mulliganTaken: true, nexusHealth: 1 } },
  }
  await page.setViewportSize({ width: 975, height: 810 })
  await page.addInitScript((state) => {
    localStorage.setItem('cronicas-nexo-howto-visto', '1')
    localStorage.setItem('cronicas-nexo-preferences', JSON.stringify({ state: { muted: true, graphicsQuality: 'low', scenario: 'caldera', presentationPace: 'fast' }, version: 7 }))
    localStorage.setItem('cronicas-nexo-match', JSON.stringify({ state: { match: state, history: [], matchLog: [], healthHistory: [], startedAtMs: Date.now(), elapsedSeconds: 0 }, version: 2 }))
  }, match)
  const store = page.waitForRequest((request) => /store\/match\.ts/.test(request.url())).then((request) => request.url())
  await page.goto('/battle')
  await expect(page.getByTestId('battle-board')).toBeVisible({ timeout: 40_000 })
  const url = await store
  await page.evaluate(async (module) => {
    const { useMatchStore } = await import(module) as { useMatchStore: { getState(): { dispatch(action: unknown): boolean } } }
    useMatchStore.getState().dispatch({ type: 'attack-nexus', playerId: 'player', attackerId: 'verdugo' })
  }, url)
  const scene = page.getByTestId('final-partida')
  await expect(scene).toBeVisible({ timeout: 20_000 })
  await expect(scene).toHaveAttribute('data-mark', 'claw')
  await expect(scene).toContainText('Por los pelos')
  await expect(scene).toContainText('Sabueso de Brasa')
  await expect(page.getByText('Sabueso de Brasa derriba el Nexo rival con el último golpe. Has ganado con 2 de Vida.')).toBeVisible({ timeout: 25_000 })
  await expect(scene).toHaveCount(0)
  expect(errors).toEqual([])
})
