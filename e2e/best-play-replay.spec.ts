import { expect, test } from '@playwright/test'
import { CARD_BY_ID, STARTER_DECKS, createMatch, type MatchState } from '../src/game'
import type { useMatchStore as MatchStoreHook } from '../src/store/match'
import { matchStoreUrl } from './helpers/matchStoreUrl'

// Mejora 235: al ganar, tu mejor jugada se repite sola a cámara lenta antes
// del resumen, y el resumen sale después igual que siempre.
test('la mejor jugada se repite sola antes del resumen', async ({ page }) => {
  test.setTimeout(90_000)
  const base = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 42)
  const match: MatchState = { ...base, turn: 6, phase: 'main', activePlayer: 'player', terrain: [], animations: [],
    board: [{ instanceId: 'verdugo', cardId: 'sabueso-brasa', owner: 'player', position: { x: 3, y: 0 }, currentHealth: CARD_BY_ID['sabueso-brasa']!.health!, attackModifier: 0, movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 0, statuses: [] }],
    players: { player: { ...base.players.player, mulliganTaken: true }, ai: { ...base.players.ai, mulliganTaken: true, nexusHealth: 1 } } }
  await page.addInitScript((m) => {
    localStorage.setItem('cronicas-nexo-howto-visto', '1')
    localStorage.setItem('cronicas-nexo-preferences', JSON.stringify({ state: { muted: true, graphicsQuality: 'low' }, version: 7 }))
    localStorage.setItem('cronicas-nexo-match', JSON.stringify({ state: { match: m, history: [], matchLog: [], healthHistory: [], startedAtMs: Date.now(), elapsedSeconds: 0 }, version: 2 }))
  }, match)
  const store = matchStoreUrl(page)
  await page.goto('/battle')
  await page.getByTestId('battle-board').waitFor()
  const module = await store
  expect(await page.evaluate(async (module) => {
    const { useMatchStore } = await import(/* @vite-ignore */ module) as { useMatchStore: typeof MatchStoreHook }
    return useMatchStore.getState().dispatch({ type: 'attack-nexus', playerId: 'player', attackerId: 'verdugo' })
  }, module)).toBe(true)
  await expect.poll(() => page.evaluate(async (module) => {
    const { useMatchStore, REPLAY_MARK } = await import(/* @vite-ignore */ module) as { useMatchStore: typeof MatchStoreHook; REPLAY_MARK: string }
    const { currentEvent, pendingAnimations } = useMatchStore.getState()
    return [currentEvent, ...pendingAnimations].some((event) => event?.id.includes(REPLAY_MARK))
  }, module), { timeout: 20_000, intervals: [100] }).toBe(true)
  await expect(page.getByRole('heading', { name: 'Victoria', exact: true })).toBeVisible({ timeout: 25_000 })
})
