import { expect, test } from '@playwright/test'
import type { RootState } from '@react-three/fiber'
import { CARD_BY_ID, STARTER_DECKS, createMatch, type BoardPiece, type MatchState, type PlayerId } from '../src/game'
import { gridToWorldX, gridToWorldZ } from '../src/battle/grid/gridCoordinates'
import { fiberModuleUrl } from './helpers/cameraSnapshot'
import { matchStoreUrl } from './helpers/matchStoreUrl'
const piece = (instanceId: string, cardId: string, owner: PlayerId, x: number, y: number): BoardPiece => ({
  instanceId, cardId, owner, position: { x, y }, currentHealth: CARD_BY_ID[cardId]!.health ?? 1,
  attackModifier: 0, movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 0, statuses: [],
})
// Parte de choque al apuntar y relato del duelo al resolverse.
test('el choque se explica al apuntar y al resolverse', async ({ page }) => {
  const base = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 42)
  const match: MatchState = { ...base, turn: 6, phase: 'main', terrain: [], activePlayer: 'player',
    board: [piece('mia', 'ariete-volcanico', 'player', 2, 4), piece('rival', 'clerigo-luz', 'ai', 2, 3), piece('otro', 'clerigo-luz', 'ai', 5, 2)],
    players: { player: { ...base.players.player, mulliganTaken: true,
      resources: Array.from({ length: 6 }, (_, index) => ({ instanceId: `r${index}`, cardId: 'fuente-furia', faction: 'fury' as const, exhausted: false })) },
      ai: { ...base.players.ai, mulliganTaken: true } } }
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.addInitScript((saved) => {
    localStorage.setItem('cronicas-nexo-howto-visto', '1')
    localStorage.setItem('cronicas-nexo-preferences', JSON.stringify({ state: { scenario: 'aether-citadel', graphicsQuality: 'medium', muted: true }, version: 7 }))
    localStorage.setItem('cronicas-nexo-match', JSON.stringify({ state: { match: saved, history: [], matchLog: [], healthHistory: [], startedAtMs: Date.now(), elapsedSeconds: 0 }, version: 2 }))
  }, match)
  const module = matchStoreUrl(page); const fiber = fiberModuleUrl(page)
  await page.goto('/battle')
  await expect(page.getByTestId('battle-board')).toBeVisible({ timeout: 25000 })
  const url = await module; const fiberUrl = await fiber
  await page.waitForTimeout(4000)
  await page.evaluate(async (module) => {
    const { useMatchStore } = await import(/* @vite-ignore */ module) as { useMatchStore: { getState: () => { selectPiece: (id?: string) => void } } }
    useMatchStore.getState().selectPiece('mia')
  }, url)
  const at = await page.evaluate(async ({ fiberUrl, x, z }) => {
    const { _roots } = await import(/* @vite-ignore */ fiberUrl) as { _roots: ReadonlyMap<HTMLCanvasElement, { store: { getState: () => RootState } }> }
    const canvas = document.querySelector<HTMLCanvasElement>('[data-testid="battle-board"] canvas')!
    const state = _roots.get(canvas)!.store.getState()
    const v = state.camera.position.clone().set(x, 0.5, z).project(state.camera)
    const rect = canvas.getBoundingClientRect()
    return { x: rect.left + (v.x + 1) / 2 * rect.width, y: rect.top + (1 - v.y) / 2 * rect.height }
  }, { fiberUrl, x: gridToWorldX(2), z: gridToWorldZ(3) })
  await page.mouse.move(at.x - 20, at.y + 10); await page.mouse.move(at.x, at.y, { steps: 4 })
  await page.waitForTimeout(700)
  const forecast = page.getByTestId('clash-forecast')
  await expect(forecast).toBeVisible()
  await expect(forecast).toContainText('Ariete Volcánico')
  await expect(forecast).toContainText('Destruida')
  await expect(forecast).toContainText('Contragolpe')
  await expect(forecast).toContainText('Perforar')
  await page.mouse.click(at.x, at.y)
  await expect(forecast).toBeHidden()
  await expect(page.getByTestId('duel-story')).toContainText(/Ataque 4 contra Vida 3|Clérigo de Luz cae/, { timeout: 5000 })
  await expect(page.getByTestId('duel-story')).toContainText('Clérigo de Luz cae', { timeout: 8000 })
  // El parte cabe entre las dos cartas: no tapa su Vida ni sus placas.
  const overlap = await page.evaluate(() => {
    const report = document.querySelector('[data-testid="combat-report"]')!.getBoundingClientRect()
    return [...document.querySelectorAll('[data-role="attacker"], [data-role="defender"]')].map((fighter) => {
      const box = fighter.getBoundingClientRect()
      return Math.max(0, Math.min(report.right, box.right) - Math.max(report.left, box.left))
    })
  })
  expect(overlap.length).toBe(2)
  expect(Math.max(...overlap)).toBe(0)
  if (process.env.E2E_SHOT) await page.screenshot({ path: process.env.E2E_SHOT })
})
