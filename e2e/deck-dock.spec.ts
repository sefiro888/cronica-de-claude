import { expect, test } from '@playwright/test'
import { STARTER_DECKS, createMatch, type MatchState } from '../src/game'

for (const [width, height] of [[1920, 1080], [1366, 768]] as const) {
  test(`mazo visible junto al tablero a ${width} × ${height}`, async ({ page }) => {
    const base = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 42)
    const match: MatchState = { ...base, phase: 'main', turn: 5, activePlayer: 'player', animations: [],
      players: {
        player: { ...base.players.player, mulliganTaken: true },
        ai: { ...base.players.ai, mulliganTaken: true },
      },
    }
    await page.setViewportSize({ width, height })
    await page.addInitScript((savedMatch) => {
      localStorage.setItem('cronicas-nexo-howto-visto', '1')
      localStorage.setItem('cronicas-nexo-preferences', JSON.stringify({ state: {
        scenario: 'caldera', graphicsQuality: 'low', muted: true, reducedMotion: true,
      }, version: 7 }))
      localStorage.setItem('cronicas-nexo-match', JSON.stringify({ state: {
        match: savedMatch, history: [], matchLog: [], healthHistory: [], startedAtMs: Date.now(), elapsedSeconds: 0,
      }, version: 2 }))
    }, match)
    await page.goto('/battle')
    const dock = page.getByTestId('battle-deck-dock')
    await expect(dock).toBeVisible()
    await expect(dock).toHaveAttribute('aria-label', new RegExp(`Tu mazo boca abajo: ${match.players.player.deck.length} cartas`))
    const box = (await dock.boundingBox())!
    expect(box.x).toBeGreaterThan(190)
    expect(box.x + box.width).toBeLessThan(width - 190)
    expect(box.y + box.height).toBeLessThan(height - 170)
    if (process.env.RUN_SHOTS) await page.screenshot({ path: `tools/captures/deck-dock-${width}.png` })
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
  await page.goto('/battle')
  const dock = page.getByTestId('battle-deck-dock')
  await expect(dock).toBeVisible()
  const result = await page.evaluate(async () => {
    const modulePath = '/src/store/match.ts'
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
  })
  expect(result).toEqual({ ok: true, flight: true, arriving: true })
  await expect(dock).toHaveAttribute('aria-label', /39 cartas/)
  await expect(page.getByTestId('deck-drawn-card')).toHaveCount(0)
  await expect(page.locator('[data-arriving]')).toHaveCount(0)
})
