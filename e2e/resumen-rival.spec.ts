import { expect, test } from '@playwright/test'
import type { RootState } from '@react-three/fiber'
import { CARD_BY_ID, STARTER_DECKS, createMatch, type BoardPiece, type MatchState, type PlayerId } from '../src/game'
import { fiberModuleUrl } from './helpers/cameraSnapshot'

const piece = (instanceId: string, cardId: string, owner: PlayerId, x: number, y: number): BoardPiece => ({
  instanceId, cardId, owner, position: { x, y }, currentHealth: CARD_BY_ID[cardId]!.health ?? 1,
  attackModifier: 0, movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 0, statuses: [],
})

// V75: al volver tu turno, flechas fantasma muestran lo que movió y atacó el rival.
test('el turno rival deja flechas fantasma al volver el tuyo', async ({ page }) => {
  const base = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 42)
  const match: MatchState = {
    ...base, turn: 6, phase: 'main', terrain: [], activePlayer: 'player',
    board: [piece('mia', 'ariete-volcanico', 'player', 3, 5), piece('rival', 'clerigo-luz', 'ai', 3, 3)],
    players: { player: { ...base.players.player, mulliganTaken: true }, ai: { ...base.players.ai, mulliganTaken: true } },
  }
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.addInitScript((saved) => {
    localStorage.setItem('cronicas-nexo-howto-visto', '1')
    localStorage.setItem('cronicas-nexo-preferences', JSON.stringify({ state: { scenario: 'aether-citadel', graphicsQuality: 'medium', muted: true, presentationPace: 'fast', confirmEndTurn: false }, version: 7 }))
    localStorage.setItem('cronicas-nexo-match', JSON.stringify({ state: { match: saved, history: [], matchLog: [], healthHistory: [], startedAtMs: Date.now(), elapsedSeconds: 0 }, version: 2 }))
  }, match)
  const fiber = fiberModuleUrl(page)
  await page.goto('/battle')
  await expect(page.getByTestId('battle-board')).toBeVisible({ timeout: 25000 })
  const fiberUrl = await fiber
  await page.waitForTimeout(2000)
  await page.getByRole('button', { name: /Finalizar turno/i }).click()
  await expect.poll(async () => page.evaluate(async (fiberUrl) => {
    const { _roots } = await import(/* @vite-ignore */ fiberUrl) as { _roots: ReadonlyMap<HTMLCanvasElement, { store: { getState: () => RootState } }> }
    const canvas = document.querySelector<HTMLCanvasElement>('[data-testid="battle-board"] canvas')!
    return Boolean(_roots.get(canvas)!.store.getState().scene.getObjectByName('linea-apuntado'))
  }, fiberUrl), { timeout: 45000, intervals: [250] }).toBe(true)
})
