import { expect, test } from '@playwright/test'
import type * as LeagueStoreModule from '../src/store/league'

/**
 * Copa del Nexo (11 dic.): al terminar la liga aparece el cuadro de los 8
 * primeros y, al terminar la copa, el campeón. La liga se juega aquí por
 * código (el jugador gana todos sus partidos) para llegar rápido a la copa.
 */
test('la liga termina en copa y la copa en campeón', async ({ page }) => {
  // Juega 351 partidas seguidas en el navegador: con el equipo ocupado, dos minutos no llegan.
  test.setTimeout(300_000)
  await page.setViewportSize({ width: 1600, height: 900 })
  await page.addInitScript(() => {
    localStorage.setItem('cronicas-nexo-preferences', JSON.stringify({ state: { muted: true }, version: 7 }))
  })
  const storeUrl = page.waitForResponse((entry) => new URL(entry.url()).pathname.endsWith('/src/store/league.ts'), { timeout: 25000 }).then((r) => r.url())
  await page.goto('/liga')
  const url = await storeUrl
  // Liga entera: el jugador gana siempre, así se clasifica para la copa.
  await page.evaluate(async (url) => {
    const { useLeague, nextSimulation, applySimulation, playerMatchUp } = await import(/* @vite-ignore */ url) as typeof LeagueStoreModule
    useLeague.getState().start('furia-caldera', 4242)
    let season = useLeague.getState().season!
    while (season.phase === 'league') {
      if (nextSimulation(season)) { season = applySimulation(season); continue }
      useLeague.setState({ season })
      const mine = playerMatchUp(season)!
      useLeague.getState().recordPlayerResult({
        winner: season.playerTeam, turns: 12, simulated: false,
        homeLost: mine.home === season.playerTeam ? 0 : 35, awayLost: mine.home === season.playerTeam ? 35 : 0,
      })
      season = useLeague.getState().season!
    }
    useLeague.setState({ season })
  }, url)
  await expect(page.getByTestId('cuadro-copa')).toBeVisible({ timeout: 20000 })
  await expect(page.getByText('Cuartos de final · partida 1')).toBeVisible({ timeout: 20000 })
  if (process.env.SHOTS_DIR) await page.screenshot({ path: `${process.env.SHOTS_DIR}/liga-copa.png`, fullPage: true })

  // El jugador pierde su cruce y la copa sigue simulada hasta el campeón.
  for (let game = 0; game < 2; game += 1) {
    await page.evaluate(async (url) => {
      const { useLeague, playerMatchUp } = await import(/* @vite-ignore */ url) as typeof LeagueStoreModule
      const season = useLeague.getState().season!
      const mine = playerMatchUp(season)
      if (!mine) return
      const rival = mine.home === season.playerTeam ? mine.away : mine.home
      useLeague.getState().recordPlayerResult({ winner: rival, turns: 15, homeLost: 10, awayLost: 10, simulated: false })
    }, url)
  }
  await expect(page.getByTestId('campeon-liga')).toBeVisible({ timeout: 60000 })
  // Resumen de la temporada: ganó toda la liga y cayó en cuartos.
  const summary = page.getByTestId('resumen-temporada')
  await expect(summary).toContainText(new RegExp(`(\\d+) de \\1`))
  await expect(summary).toContainText('Llegaste a cuartos de final')
  if (process.env.SHOTS_DIR) await page.screenshot({ path: `${process.env.SHOTS_DIR}/liga-campeon.png`, fullPage: true })
})
