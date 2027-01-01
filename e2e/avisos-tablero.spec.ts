import { expect, test, type Page } from '@playwright/test'
import { STARTER_DECKS, type FactionId, type MatchState } from '../src/game'
import type { useMatchStore as MatchStoreHook } from '../src/store/match'
import type { RootState } from '@react-three/fiber'
import { fiberModuleUrl } from './helpers/cameraSnapshot'
import { commanderCardId } from '../src/game/battleCards'
import { field, unit } from '../src/game/cardTestKit'
import { boardLayoutForScenario } from '../src/battle/scenarioForFaction'
import { matchStoreUrl } from './helpers/matchStoreUrl'

/**
 * Lectura del tablero: aviso de remate sobre el Nexo rival, aviso de peligro
 * sobre el propio, recuento de unidades y botón de turno que late cuando ya
 * no quedan jugadas. Parte de la lección 1, una partida corta y conocida.
 */
const patch = (page: Page, module: string, change: string) => page.evaluate(async ({ module, change }) => {
  const { useMatchStore } = await import(/* @vite-ignore */ module) as { useMatchStore: typeof MatchStoreHook }
  const store = useMatchStore.getState()
  const apply = new Function('match', `return (${change})(match)`) as (match: MatchState) => MatchState
  store.replaceMatch(apply(store.match!))
}, { module, change })

for (const [width, height] of [[1920, 1080], [1366, 768]] as const) {
  test(`avisos del Nexo y botón de turno a ${width} × ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.addInitScript(() => {
      localStorage.setItem('cronicas-nexo-howto-visto', '1')
      localStorage.setItem('cronicas-nexo-preferences', JSON.stringify({ state: { muted: true, graphicsQuality: 'medium' }, version: 7 }))
    })
    const module = matchStoreUrl(page)
    await page.goto('/battle?leccion=primeros-pasos')
    await expect(page.getByTestId('battle-board')).toBeVisible({ timeout: 25000 })
    const url = await module
    await expect(page.getByText('· ⚔1').first()).toBeVisible()

    await patch(page, url, `(m) => ({ ...m, players: { ...m.players, ai: { ...m.players.ai, nexusHealth: 2 } } })`)
    await expect(page.getByText('¡Puedes rematarlo!')).toBeVisible()

    await patch(page, url, `(m) => ({ ...m,
      board: [...m.board.filter((u) => u.owner === 'player').map((u) => ({ ...u, attackedThisTurn: true, movedThisTurn: true })),
        { instanceId: 'amenaza', cardId: 'heraldo-de-la-ruina', owner: 'ai', position: { x: 5, y: 7 }, currentHealth: 3, attackModifier: 0, movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 0, statuses: [] }],
      players: { ...m.players, ai: { ...m.players.ai, nexusHealth: 20 }, player: { ...m.players.player, nexusHealth: 3, hand: [] } } })`)
    await expect(page.getByText('¡En peligro!')).toBeVisible()
    await expect(page.getByText('¡Puedes rematarlo!')).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Finalizar turno' })).toHaveAttribute('data-idle', 'true')
    if (process.env.SHOTS_DIR) await page.screenshot({ animations: 'disabled', path: `${process.env.SHOTS_DIR}/avisos-${width}.png` })
  })
}

test('la unidad que remata luce un trofeo', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.addInitScript(() => {
    localStorage.setItem('cronicas-nexo-howto-visto', '1')
    localStorage.setItem('cronicas-nexo-preferences', JSON.stringify({ state: { muted: true, graphicsQuality: 'medium', presentationPace: 'fast' }, version: 7 }))
  })
  const module = matchStoreUrl(page)
  const fiber = fiberModuleUrl(page)
  await page.goto('/battle?leccion=el-choque')
  await expect(page.getByTestId('battle-board')).toBeVisible({ timeout: 25000 })
  const url = await module
  // Se ataca con la escena ya pintada para que el trofeo se vea en su ficha.
  const fiberUrl = await fiber
  await expect.poll(() => page.evaluate(async (fiberUrl) => {
    const { _roots } = await import(/* @vite-ignore */ fiberUrl) as { _roots: ReadonlyMap<HTMLCanvasElement, { store: { getState: () => RootState } }> }
    const canvas = document.querySelector<HTMLCanvasElement>('[data-testid="battle-board"] canvas')!
    const state = _roots.get(canvas)?.store.getState()
    return Boolean(state?.scene.getObjectByName('battle-view') && state.gl.info.memory.textures > 8)
  }, fiberUrl), { timeout: 25000 }).toBe(true)
  const ok = await page.evaluate(async (module) => {
    const { useMatchStore } = await import(/* @vite-ignore */ module) as { useMatchStore: typeof MatchStoreHook }
    return useMatchStore.getState().dispatch({ type: 'attack-piece', playerId: 'player', attackerId: 'leccion-heraldo', defenderId: 'leccion-rival-1' })
  }, url)
  expect(ok).toBe(true)
  await expect(page.locator('[title="Ha rematado a una unidad en esta ronda"]')).toHaveCount(1, { timeout: 20000 })
})

test('dos bajas seguidas muestran «¡Doble baja!»', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.addInitScript(() => {
    localStorage.setItem('cronicas-nexo-howto-visto', '1')
    localStorage.setItem('cronicas-nexo-preferences', JSON.stringify({ state: { muted: true, graphicsQuality: 'medium', presentationPace: 'fast' }, version: 7 }))
  })
  const module = matchStoreUrl(page)
  await page.goto('/battle?leccion=el-choque')
  await expect(page.getByTestId('battle-board')).toBeVisible({ timeout: 25000 })
  const url = await module
  const ok = await page.evaluate(async (module) => {
    const { useMatchStore } = await import(/* @vite-ignore */ module) as { useMatchStore: typeof MatchStoreHook }
    const { dispatch } = useMatchStore.getState()
    return [
      dispatch({ type: 'attack-piece', playerId: 'player', attackerId: 'leccion-heraldo', defenderId: 'leccion-rival-1' }),
      dispatch({ type: 'attack-piece', playerId: 'player', attackerId: 'leccion-ariete', defenderId: 'leccion-rival-2' }),
    ]
  }, url)
  expect(ok).toEqual([true, true])
  await expect(page.getByRole('status').filter({ hasText: '¡Doble baja!' })).toBeVisible({ timeout: 20000 })
})

test('jugar una carta muestra la Esencia gastada', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.addInitScript(() => {
    localStorage.setItem('cronicas-nexo-howto-visto', '1')
    localStorage.setItem('cronicas-nexo-preferences', JSON.stringify({ state: { muted: true, graphicsQuality: 'medium' }, version: 7 }))
  })
  const module = matchStoreUrl(page)
  await page.goto('/battle?leccion=el-choque')
  await expect(page.getByTestId('battle-board')).toBeVisible({ timeout: 25000 })
  const url = await module
  const played = await page.evaluate(async (module) => {
    const { useMatchStore } = await import(/* @vite-ignore */ module) as { useMatchStore: typeof MatchStoreHook }
    const state = useMatchStore.getState()
    const card = state.match!.players.player.hand.find((entry) => entry.cardId === 'berserker-ignivoro')!
    for (let x = 0; x < 8; x += 1) {
      if (state.dispatch({ type: 'play-card', playerId: 'player', cardInstanceId: card.instanceId, position: { x, y: 7 } })) return true
    }
    return false
  }, url)
  expect(played).toBe(true)
  await expect(page.getByLabel(/Esencia disponible/).getByText('−2', { exact: true })).toBeVisible({ timeout: 5000 })
})

const deckIdOf = (faction: FactionId) => STARTER_DECKS.find((deck) => deck.faction === faction)!.id

// Petición del propietario (1 de enero): con su comandante fuera, el daño al
// Nexo rival se gastaba sin que nadie lo dijera. La regla sigue; ahora se avisa.
for (const [width, height] of [[1920, 1080], [975, 810]] as const) {
  test(`el daño a un Nexo vacío se avisa antes de jugarla y al perderse, a ${width} × ${height}`, async ({ page }) => {
    const id = 'chispazo-por-la-puerta-de-atras'
    const base = field({ faction: 'goblins', hand: [id] })
    const match: MatchState = { ...base, commanderTrial: true, boardLayout: boardLayoutForScenario('caldera'), board: [
      { ...unit('commander-ai', 'oso-forestal', 'ai', 5, 1), cardId: commanderCardId(base.players.ai.commanderId), commander: true, currentHealth: base.players.ai.nexusHealth },
    ] }
    await page.setViewportSize({ width, height })
    // Con los mazos de la propia partida: si no cuadran, el juego empieza otra.
    const decks = { selectedDeckId: deckIdOf('goblins'), opponentDeckId: deckIdOf('order') }
    await page.addInitScript(({ match, decks }) => {
      localStorage.setItem('cronicas-nexo-howto-visto', '1')
      localStorage.setItem('cronicas-nexo-preferences', JSON.stringify({ state: { ...decks, scenario: 'caldera', muted: true, graphicsQuality: 'low', presentationPace: 'fast' }, version: 7 }))
      localStorage.setItem('cronicas-nexo-match', JSON.stringify({ state: { match, history: [], matchLog: [], healthHistory: [], startedAtMs: Date.now(), elapsedSeconds: 0 }, version: 2 }))
    }, { match, decks })
    await page.goto('/battle')
    await expect(page.getByTestId('battle-board')).toBeVisible({ timeout: 25000 })
    const card = page.locator('[data-hand-instance]').first()
    await expect(card.getByText('Nexo vacío: 0')).toBeVisible()
    await card.locator('[data-card-id]').click()
    const warning = page.getByTestId('aviso-nexo-vacio')
    await expect(warning).toContainText('los 2 de daño al Nexo se perderían')
    const cast = page.getByRole('button', { name: 'Resolver carta' })
    // El aviso y el botón caben juntos en el panel: nadie tiene que bajar para leerlo.
    const [text, button] = [(await warning.boundingBox())!, (await cast.boundingBox())!]
    expect(text.y + text.height).toBeLessThanOrEqual(button.y + 1)
    expect(button.y + button.height).toBeLessThan(height)
    await cast.click()
    await expect(page.getByRole('status').filter({ hasText: 'Nexo vacío' }).filter({ hasText: 'se pierden 2 de daño' })).toBeVisible({ timeout: 15000 })
  })
}
