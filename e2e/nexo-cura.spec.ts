import { expect, test } from '@playwright/test'
import type { RootState } from '@react-three/fiber'
import { STARTER_DECKS, createMatch, type MatchState } from '../src/game'
import { fiberModuleUrl } from './helpers/cameraSnapshot'

// V50: al curarse el Nexo suben motas verdes por el pedestal.
test('el Nexo que se cura suelta motas verdes', async ({ page }) => {
  const base = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 42)
  const match: MatchState = {
    ...base, turn: 6, phase: 'main', terrain: [], board: [],
    players: {
      player: {
        ...base.players.player, nexusHealth: 8, mulliganTaken: true,
        hand: [{ instanceId: 'heal', cardId: 'bendicion-de-la-luna' }],
        resources: Array.from({ length: 3 }, (_, index) => ({
          instanceId: `r${index}`, cardId: 'fuente-marea', faction: 'marea' as const, exhausted: false,
        })),
      },
      ai: { ...base.players.ai, nexusHealth: 20 },
    },
  }
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.addInitScript((saved) => {
    localStorage.setItem('cronicas-nexo-howto-visto', '1')
    localStorage.setItem('cronicas-nexo-preferences', JSON.stringify({ state: {
      selectedDeckId: 'furia-caldera', scenario: 'aether-citadel', graphicsQuality: 'medium', muted: true,
    }, version: 7 }))
    localStorage.setItem('cronicas-nexo-match', JSON.stringify({ state: {
      match: saved, history: [], matchLog: [], healthHistory: [], startedAtMs: Date.now(), elapsedSeconds: 0,
    }, version: 2 }))
  }, match)
  const fiber = fiberModuleUrl(page)
  await page.goto('/battle')
  await expect(page.getByText('TU NEXO · 8', { exact: true })).toBeVisible({ timeout: 25_000 })
  const fiberUrl = await fiber
  const mending = () => page.evaluate(async (fiberUrl) => {
    const { _roots } = await import(/* @vite-ignore */ fiberUrl) as { _roots: ReadonlyMap<HTMLCanvasElement, { store: { getState: () => RootState } }> }
    const canvas = document.querySelector<HTMLCanvasElement>('[data-testid="battle-board"] canvas')!
    let visible = false
    _roots.get(canvas)?.store.getState().scene.traverse((node) => { if (node.name === 'nexus-mend' && node.visible) visible = true })
    return visible
  }, fiberUrl)
  expect(await mending()).toBe(false)
  await page.getByRole('button', { name: /Saltar guía/i }).click({ timeout: 2000 }).catch(() => {})
  await page.getByRole('button', { name: /Bendición de la Luna/ }).first().click()
  await page.getByRole('button', { name: 'Resolver carta' }).click()
  await expect.poll(mending, { timeout: 15_000, intervals: [50] }).toBe(true)
  if (process.env.RUN_SHOTS) await page.screenshot({ path: 'e2e/__shots__/nexo-cura.png' })
})
