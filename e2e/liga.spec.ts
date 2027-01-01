import { expect, test } from '@playwright/test'
import type { MatchState } from '../src/game'
import type { useMatchStore as MatchStoreHook } from '../src/store/match'
import { matchStoreUrl } from './helpers/matchStoreUrl'

/**
 * Liga contra la IA (11 dic.): se empieza temporada, el resto de la jornada
 * se simula solo, se juega el partido propio y al ganarlo la Liga pasa a la
 * jornada 2 con el resultado anotado.
 */
test('jugar y ganar la jornada 1 de la Liga', async ({ page }) => {
  test.setTimeout(90_000)
  await page.setViewportSize({ width: 1600, height: 900 })
  await page.addInitScript(() => {
    localStorage.setItem('cronicas-nexo-howto-visto', '1')
    localStorage.setItem('cronicas-nexo-preferences', JSON.stringify({ state: { muted: true, graphicsQuality: 'medium' }, version: 7 }))
  })
  // El store de partidas ya se carga con la Liga: se escucha desde el principio.
  const module = matchStoreUrl(page)
  await page.goto('/liga')
  await expect(page.getByTestId('reglas-liga')).toContainText('Desempates')
  await page.getByTestId('empezar-liga').click()
  const play = page.getByTestId('jugar-liga')
  await expect(play).toBeEnabled({ timeout: 20000 })
  await expect(page.getByText('Jornada 1 de 29')).toBeVisible()
  // Ficha del rival y tu calendario de 29 partidos, con la jornada 1 marcada.
  await expect(page.getByTestId('ficha-rival')).toContainText('puntos')
  await expect(page.getByTestId('calendario-liga').locator('li')).toHaveCount(29)
  await expect(page.getByTestId('calendario-liga').locator('li[data-current]')).toContainText('J1')
  if (process.env.SHOTS_DIR) await page.screenshot({ path: `${process.env.SHOTS_DIR}/liga-jornada.png`, fullPage: true })

  await play.click()
  await expect(page.getByTestId('battle-board')).toBeVisible({ timeout: 25000 })
  const url = await module
  // Salir a mitad: la Liga ofrece continuar el mismo partido.
  await page.goto('/liga')
  await expect(page.getByTestId('liga-a-medias')).toContainText('turno')
  await expect(page.getByTestId('jugar-liga')).toHaveText('Continuar el partido')
  await page.getByTestId('jugar-liga').click()
  await expect(page.getByTestId('battle-board')).toBeVisible({ timeout: 25000 })
  await page.evaluate(async (url) => {
    const { useMatchStore } = await import(/* @vite-ignore */ url) as { useMatchStore: typeof MatchStoreHook }
    const store = useMatchStore.getState()
    const m = store.match! as MatchState
    store.replaceMatch({ ...m, phase: 'finished', winner: 'player', players: { ...m.players, ai: { ...m.players.ai, nexusHealth: 0 } } })
  }, url)
  const back = page.getByTestId('volver-liga')
  await expect(back).toBeVisible({ timeout: 15000 })
  await expect(page.getByTestId('nota-liga')).toContainText(/Liga: vas \d+\.º con 3 puntos/)
  await back.click()
  await expect(page).toHaveURL(/\/liga$/)
  await expect(page.getByText('Jornada 2 de 29')).toBeVisible({ timeout: 20000 })
  // El Heraldo sale desplegado con la jornada cerrada; doblado, se queda así al volver.
  const herald = page.getByTestId('heraldo')
  await expect(herald).toContainText('Victoria')
  await expect(page.getByTestId('heraldo-rival')).toContainText('«')
  if (process.env.SHOTS_DIR) for (const [width, height] of [[1920, 1080], [1366, 768], [975, 810]] as const) {
    await page.setViewportSize({ width, height })
    await herald.scrollIntoViewIfNeeded()
    await page.screenshot({ path: `${process.env.SHOTS_DIR}/heraldo-${width}.png`, fullPage: true })
  }
  await page.getByRole('button', { name: 'Doblar el periódico' }).click()
  await page.reload()
  await expect(page.getByTestId('heraldo-doblado')).toContainText('Jornada 1')
  const mine = page.getByTestId('clasificacion-liga').locator('tr[data-me]')
  await expect(mine.locator('td').nth(6)).toHaveText('3')
  await expect(page.getByTestId('calendario-liga').locator('li').first()).toHaveAttribute('data-result', 'win')
  // Abandonar pide confirmación dentro de la página; «Seguir jugando» la cancela.
  await page.getByRole('button', { name: 'Abandonar la temporada' }).click()
  await page.getByTestId('confirmar-abandono').getByRole('button', { name: 'Seguir jugando' }).click()
  await expect(page.getByText('Jornada 2 de 29')).toBeVisible()
  await page.getByRole('button', { name: 'Abandonar la temporada' }).click()
  await page.getByRole('button', { name: 'Sí, abandonar' }).click()
  await expect(page.getByTestId('empezar-liga')).toBeVisible()
  if (process.env.SHOTS_DIR) await page.screenshot({ path: `${process.env.SHOTS_DIR}/liga-jornada2.png`, fullPage: true })
})

test('la portada lleva a la Liga y la Liga cabe en el móvil', async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 900 })
  await page.addInitScript(() => {
    localStorage.setItem('cronicas-nexo-preferences', JSON.stringify({ state: { muted: true }, version: 7 }))
  })
  await page.goto('/')
  const callout = page.getByTestId('liga-portada')
  await callout.scrollIntoViewIfNeeded()
  await expect(callout).toContainText('Una copa')
  if (process.env.SHOTS_DIR) await callout.screenshot({ path: `${process.env.SHOTS_DIR}/liga-portada.png` })
  await callout.getByRole('link', { name: /Liga/ }).click()
  await expect(page).toHaveURL(/\/liga$/)
  await page.getByTestId('empezar-liga').click()
  await expect(page.getByTestId('jugar-liga')).toBeVisible()
  // Móvil: nada se sale por la derecha.
  await page.setViewportSize({ width: 375, height: 812 })
  await expect(page.getByTestId('clasificacion-liga')).toBeVisible()
  // La página recorta lo que sobra (overflow-x: clip), así que se mide el
  // borde derecho de lo que importa, no el ancho de desplazamiento.
  for (const id of ['clasificacion-liga', 'tu-partido']) {
    const box = (await page.getByTestId(id).boundingBox())!
    expect(box.x + box.width, id).toBeLessThanOrEqual(375)
  }
  if (process.env.SHOTS_DIR) await page.screenshot({ path: `${process.env.SHOTS_DIR}/liga-movil.png`, fullPage: true })
})
