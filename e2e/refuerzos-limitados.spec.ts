import { expect, test } from '@playwright/test'
import { STARTER_DECKS, createMatch, type MatchState } from '../src/game'
import type { useMatchStore as MatchStoreHook } from '../src/store/match'
import { matchStoreUrl } from './helpers/matchStoreUrl'

for (const [width, height] of [[1920, 1080], [1366, 768], [975, 810]] as const) {
  test(`dos filas protegidas y reposición solo al cierre a ${width} × ${height}`, async ({ page }) => {
    const base = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 128)
    const match: MatchState = { ...base, turn: 5, phase: 'main', terrain: [], animations: [],
      board: [{ instanceId: 'veterano', cardId: 'sabueso-brasa', owner: 'player', position: { x: 3, y: 1 },
        currentHealth: 1, attackModifier: 0, movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 1, statuses: [] }],
      players: { player: { ...base.players.player, mulliganTaken: true,
        hand: [{ cardId: 'sabueso-brasa', instanceId: 'refuerzo' }],
        deck: Array.from({ length: 10 }, (_, n) => ({ cardId: 'sabueso-brasa', instanceId: `mazo-${n}` })),
        resources: [{ instanceId: 'fuente', cardId: 'fuente-furia', faction: 'fury', exhausted: false }],
      }, ai: { ...base.players.ai, mulliganTaken: true } } }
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
    const storeRequest = matchStoreUrl(page)
    await page.goto('/battle')
    const storeUrl = await storeRequest
    await expect(page.getByTestId('battle-board')).toBeVisible({ timeout: 25000 })
    const result = await page.evaluate(async url => {
      const module = await import(/* @vite-ignore */ url) as { useMatchStore: typeof MatchStoreHook }
      const store = module.useMatchStore
      store.getState().skipAnimations()
      const blocked = [0, 1].map(y => store.getState().dispatch({ type: 'play-card', playerId: 'player', cardInstanceId: 'refuerzo', position: { x: 2, y } }))
      const placed = store.getState().dispatch({ type: 'play-card', playerId: 'player', cardInstanceId: 'refuerzo', position: { x: 2, y: 2 } })
      const empty = store.getState().match!.players.player.hand.length
      store.getState().skipAnimations()
      const ended = store.getState().dispatch({ type: 'end-turn', playerId: 'player' })
      const after = store.getState().match!
      return { blocked, placed, empty, ended, hand: after.players.player.hand.length, used: after.players.player.handRefillsUsed }
    }, storeUrl)
    expect(result).toEqual({ blocked: [false, false], placed: true, empty: 0, ended: true, hand: 5, used: 1 })
  })
}
