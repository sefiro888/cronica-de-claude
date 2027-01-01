import { expect, test } from '@playwright/test'
import { STARTER_DECKS, createMatch, type MatchState } from '../src/game'
import { TERRAIN_STYLE } from '../src/battle/terrain/obstacleModels'
import { boardLayoutForScenario } from '../src/battle/scenarioForFaction'
import type { ScenarioId } from '../src/store/preferences'
import { matchStoreUrl } from './helpers/matchStoreUrl'

// Mejora 102: además de Caldera a dos resoluciones, todos los escenarios a
// 1366 × 768, la más justa (el mazo no puede quedar bajo los paneles).
const SCENARIOS = Object.keys(TERRAIN_STYLE)
const cases = [
  ...([[1920, 1080], [1366, 768]] as const).map(([width, height]) => ({ width, height, scenario: 'caldera' })),
  ...SCENARIOS.filter((scenario) => scenario !== 'caldera').map((scenario) => ({ width: 1366, height: 768, scenario })),
]
for (const { width, height, scenario } of cases) {
  test(`mazo visible junto al tablero en ${scenario} a ${width} × ${height}`, async ({ page }) => {
    // Con el trazado de su escenario: si no cuadra, el juego empieza otra partida.
    const base = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 42, { boardLayout: boardLayoutForScenario(scenario as ScenarioId) })
    const match: MatchState = { ...base, phase: 'main', turn: 5, activePlayer: 'player', animations: [],
      players: {
        player: { ...base.players.player, mulliganTaken: true },
        ai: { ...base.players.ai, mulliganTaken: true },
      },
    }
    await page.setViewportSize({ width, height })
    await page.addInitScript(({ savedMatch, scenario }) => {
      localStorage.setItem('cronicas-nexo-howto-visto', '1')
      localStorage.setItem('cronicas-nexo-preferences', JSON.stringify({ state: {
        scenario, graphicsQuality: 'low', muted: true, reducedMotion: true,
      }, version: 7 }))
      localStorage.setItem('cronicas-nexo-match', JSON.stringify({ state: {
        match: savedMatch, history: [], matchLog: [], healthHistory: [], startedAtMs: Date.now(), elapsedSeconds: 0,
      }, version: 2 }))
    }, { savedMatch: match, scenario })
    await page.goto('/battle')
    const dock = page.getByTestId('battle-deck-dock')
    await expect(dock).toBeVisible()
    await expect(dock).toHaveAttribute('aria-label', new RegExp(`Tu mazo boca abajo: ${match.players.player.deck.length} cartas`))
    await expect(page.getByRole('dialog', { name: /Preparación de tu mano/i })).toHaveCount(0)
    const box = (await dock.boundingBox())!
    expect(box.x).toBeGreaterThan(190)
    expect(box.x + box.width).toBeLessThan(width - 190)
    expect(box.y + box.height).toBeLessThan(height - 170)
    // Para revisar a ojo se espera al decorado, que llega después del tablero (mejora 91).
    if (process.env.RUN_SHOTS) {
      await page.waitForTimeout(12_000)
      await page.screenshot({ path: `tools/captures/deck-dock-${scenario}-${width}.png` })
    }
  })
}

test('el reverso y la peana cambian con Jade y su escenario', async ({ page }) => {
  const jade = STARTER_DECKS.find((deck) => deck.faction === 'jade')!
  const base = createMatch(jade, STARTER_DECKS[0]!, 44)
  const match: MatchState = { ...base, turn: 5, animations: [], players: {
    player: { ...base.players.player, mulliganTaken: true },
    ai: { ...base.players.ai, mulliganTaken: true },
  } }
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.addInitScript(({ savedMatch, deckId }) => {
    localStorage.setItem('cronicas-nexo-howto-visto', '1')
    localStorage.setItem('cronicas-nexo-preferences', JSON.stringify({ state: {
      scenario: 'jade-court', selectedDeckId: deckId, opponentDeckId: 'random', graphicsQuality: 'low', muted: true, reducedMotion: true,
    }, version: 7 }))
    localStorage.setItem('cronicas-nexo-match', JSON.stringify({ state: {
      match: savedMatch, history: [], matchLog: [], healthHistory: [], startedAtMs: Date.now(), elapsedSeconds: 0,
    }, version: 2 }))
  }, { savedMatch: match, deckId: jade.id })
  await page.goto('/battle')
  const dock = page.getByTestId('battle-deck-dock')
  await expect(dock).toBeVisible()
  await expect(dock.locator('img').first()).toHaveAttribute('src', /fuente-jade/)
  await expect.poll(() => dock.locator('img').first().evaluate((image) => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
  if (process.env.RUN_SHOTS) await page.screenshot({ path: 'tools/captures/deck-dock-jade-1366.png' })
})

test('al robar, la carta sale del mazo y llega a su hueco de la mano', async ({ page }) => {
  const base = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 43)
  const match: MatchState = { ...base, phase: 'draw', turn: 5, activePlayer: 'player', animations: [],
    players: {
      player: { ...base.players.player, mulliganTaken: true },
      ai: { ...base.players.ai, mulliganTaken: true },
    },
  }
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.addInitScript((savedMatch) => {
    localStorage.setItem('cronicas-nexo-howto-visto', '1')
    localStorage.setItem('cronicas-nexo-preferences', JSON.stringify({ state: {
      scenario: 'caldera', graphicsQuality: 'low', muted: true, reducedMotion: false,
    }, version: 7 }))
    localStorage.setItem('cronicas-nexo-match', JSON.stringify({ state: {
      match: savedMatch, history: [], matchLog: [], healthHistory: [], startedAtMs: Date.now(), elapsedSeconds: 0,
    }, version: 2 }))
  }, match)
  const store = matchStoreUrl(page)
  await page.goto('/battle')
  const dock = page.getByTestId('battle-deck-dock')
  await expect(dock).toBeVisible()
  const result = await page.evaluate(async (modulePath) => {
    const { useMatchStore } = await import(modulePath)
    return new Promise<{ ok: boolean; flight: boolean; arriving: boolean }>((resolve) => {
      let flight = false
      let arriving = false
      const observer = new MutationObserver(() => {
        flight ||= Boolean(document.querySelector('[data-testid="deck-drawn-card"]'))
        arriving ||= Boolean(document.querySelector('[data-arriving]'))
        if (flight && arriving) { observer.disconnect(); resolve({ ok, flight, arriving }) }
      })
      observer.observe(document.body, { childList: true, subtree: true, attributes: true })
      const ok = useMatchStore.getState().dispatch({ type: 'draw', playerId: 'player' })
      window.setTimeout(() => { observer.disconnect(); resolve({ ok, flight, arriving }) }, 1500)
    })
  }, await store)
  expect(result).toEqual({ ok: true, flight: true, arriving: true })
  await expect(dock).toHaveAttribute('aria-label', /39 cartas/)
  await expect(page.getByTestId('deck-drawn-card')).toHaveCount(0)
  await expect(page.locator('[data-arriving]')).toHaveCount(0)
})

// V9 (159): el robo normal llega dentro del cierre de turno del rival, no
// con la acción `draw`; también ha de volar del mazo a la mano.
test('el robo del inicio de turno también vuela del mazo a la mano', async ({ page }) => {
  const base = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 44)
  const match: MatchState = { ...base, phase: 'main', turn: 5, activePlayer: 'ai', animations: [],
    players: {
      player: { ...base.players.player, mulliganTaken: true },
      ai: { ...base.players.ai, mulliganTaken: true, hand: [] },
    },
  }
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.addInitScript((savedMatch) => {
    localStorage.setItem('cronicas-nexo-howto-visto', '1')
    localStorage.setItem('cronicas-nexo-preferences', JSON.stringify({ state: {
      scenario: 'caldera', graphicsQuality: 'low', muted: true, reducedMotion: false,
    }, version: 7 }))
    localStorage.setItem('cronicas-nexo-match', JSON.stringify({ state: {
      match: savedMatch, history: [], matchLog: [], healthHistory: [], startedAtMs: Date.now(), elapsedSeconds: 0,
    }, version: 2 }))
  }, match)
  const store = matchStoreUrl(page)
  await page.goto('/battle')
  await expect(page.getByTestId('battle-deck-dock')).toBeVisible()
  const handBefore = match.players.player.hand.length
  const seen = await page.evaluate(() => new Promise<{ flight: boolean; arriving: boolean }>((resolve) => {
    let flight = false
    let arriving = false
    const observer = new MutationObserver(() => {
      flight ||= Boolean(document.querySelector('[data-testid="deck-drawn-card"]'))
      arriving ||= Boolean(document.querySelector('[data-arriving]'))
      if (flight && arriving) { observer.disconnect(); resolve({ flight, arriving }) }
    })
    observer.observe(document.body, { childList: true, subtree: true, attributes: true })
    window.setTimeout(() => { observer.disconnect(); resolve({ flight, arriving }) }, 15_000)
  }))
  expect(seen).toEqual({ flight: true, arriving: true })
  const handAfter = await page.evaluate(async (modulePath) => {
    const { useMatchStore } = await import(modulePath)
    return useMatchStore.getState().match.players.player.hand.length as number
  }, await store)
  expect(handAfter).toBe(handBefore + 1)
})
