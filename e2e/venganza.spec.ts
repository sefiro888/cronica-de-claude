import { expect, test } from '@playwright/test'
import type { RootState } from '@react-three/fiber'
import { CARD_BY_ID, STARTER_DECKS, createMatch, type BoardPiece, type MatchState, type PlayerId } from '../src/game'
import { fiberModuleUrl } from './helpers/cameraSnapshot'
import { matchStoreUrl } from './helpers/matchStoreUrl'

const piece = (instanceId: string, cardId: string, owner: PlayerId, x: number, y: number, currentHealth?: number): BoardPiece => ({
  instanceId, cardId, owner, position: { x, y }, currentHealth: currentHealth ?? CARD_BY_ID[cardId]!.health ?? 1,
  attackModifier: 0, movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 0, statuses: [],
})

// V36: al caer una unidad, su aliada vecina se gira hacia quien la mató.
test('la aliada vecina se gira hacia el asesino', async ({ page }) => {
  const base = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 42)
  const match: MatchState = {
    ...base, turn: 6, phase: 'main', terrain: [], activePlayer: 'player',
    board: [
      piece('asesino', 'heraldo-de-la-ruina', 'player', 2, 3),
      piece('caida', 'clerigo-luz', 'ai', 2, 2, 1),
      piece('vecina', 'clerigo-luz', 'ai', 3, 2),
    ],
    players: { player: { ...base.players.player, mulliganTaken: true }, ai: { ...base.players.ai, mulliganTaken: true } },
  }
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.addInitScript((saved) => {
    localStorage.setItem('cronicas-nexo-howto-visto', '1')
    localStorage.setItem('cronicas-nexo-preferences', JSON.stringify({ state: { scenario: 'aether-citadel', graphicsQuality: 'medium', muted: true, presentationPace: 'fast' }, version: 7 }))
    localStorage.setItem('cronicas-nexo-match', JSON.stringify({ state: { match: saved, history: [], matchLog: [], healthHistory: [], startedAtMs: Date.now(), elapsedSeconds: 0 }, version: 2 }))
  }, match)
  const module = matchStoreUrl(page)
  const fiber = fiberModuleUrl(page)
  await page.goto('/battle')
  await expect(page.getByTestId('battle-board')).toBeVisible({ timeout: 25000 })
  const url = await module
  const fiberUrl = await fiber
  await page.waitForTimeout(3000)
  const ok = await page.evaluate(async (module) => {
    const { useMatchStore } = await import(/* @vite-ignore */ module) as { useMatchStore: { getState: () => { dispatch: (action: unknown) => boolean } } }
    return useMatchStore.getState().dispatch({ type: 'attack-piece', playerId: 'player', attackerId: 'asesino', defenderId: 'caida' })
  }, url)
  expect(ok).toBe(true)
  // El giro se lee en el grupo de embestida de la vecina: busca su mayor yaw.
  const maxYaw = await page.evaluate(async (fiberUrl) => {
    const { _roots } = await import(/* @vite-ignore */ fiberUrl) as { _roots: ReadonlyMap<HTMLCanvasElement, { store: { getState: () => RootState } }> }
    const canvas = document.querySelector<HTMLCanvasElement>('[data-testid="battle-board"] canvas')!
    const scene = _roots.get(canvas)!.store.getState().scene
    let best = 0
    const started = performance.now()
    while (performance.now() - started < 12000) {
      scene.traverse((node) => {
        if (node.userData.pieceId === 'vecina') {
          const strike = node.getObjectByName('embestida')
          if (strike) best = Math.max(best, Math.abs(strike.rotation.y))
        }
      })
      await new Promise((resolve) => requestAnimationFrame(resolve))
    }
    return best
  }, fiberUrl)
  expect(maxYaw).toBeGreaterThan(0.3)
})
