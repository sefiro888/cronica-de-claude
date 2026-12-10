import { expect, test } from '@playwright/test'
import { STARTER_DECKS, createMatch, type MatchState } from '../src/game'

// Mejora 147: con «Mostrar rendimiento», cada visita al tablero deja un
// resumen de FPS solo en este navegador, visible en Ajustes.
test('la telemetría local guarda el resumen de una batalla y lo enseña en Ajustes', async ({ page }) => {
  test.setTimeout(90_000)
  // Partida ya empezada: con el cambio de mano inicial abierto el lienzo
  // está en pausa y no hay fotogramas que medir.
  const base = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 31)
  const match: MatchState = { ...base, players: { player: { ...base.players.player, mulliganTaken: true }, ai: { ...base.players.ai, mulliganTaken: true } } }
  await page.addInitScript((saved) => {
    if (sessionStorage.getItem('telemetria-preparada')) return
    sessionStorage.setItem('telemetria-preparada', '1')
    localStorage.setItem('cronicas-nexo-howto-visto', '1')
    localStorage.setItem('cronicas-nexo-preferences', JSON.stringify({ state: { showPerfTelemetry: true, graphicsQuality: 'low', muted: true }, version: 7 }))
    localStorage.setItem('cronicas-nexo-match', JSON.stringify({ state: { match: saved, history: [], matchLog: [], healthHistory: [], startedAtMs: Date.now(), elapsedSeconds: 0 }, version: 2 }))
  }, match)
  await page.goto('/battle')
  await expect(page.getByTestId('battle-board')).toBeVisible({ timeout: 25_000 })
  await expect(page.locator('#battle-perf-telemetry')).toContainText('FPS', { timeout: 15_000 })
  await page.waitForTimeout(13_000)
  await page.evaluate(() => { history.pushState({}, '', '/settings'); dispatchEvent(new PopStateEvent('popstate')) })
  await expect(page.getByTestId('perf-log')).toContainText('1 batalla medida', { timeout: 10_000 })
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('cronicas-nexo-telemetria') ?? '{}'))
  expect(saved.state.sessions).toHaveLength(1)
  expect(saved.state.sessions[0]).toMatchObject({ quality: 'low' })
  expect(saved.state.sessions[0].averageFps).toBeGreaterThan(0)
  await page.getByTestId('perf-log').getByRole('button', { name: 'Borrar' }).click()
  await expect(page.getByTestId('perf-log')).toContainText('Aún no hay medidas')
})
