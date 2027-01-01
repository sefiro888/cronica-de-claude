import { expect, test } from '@playwright/test'
import { createMatch, STARTER_DECKS } from '../src/game'

for (const [width, height] of [[1920, 1080], [1366, 768], [975, 810]] as const) {
  test(`la ayuda enseña las reglas nuevas y se puede leer completa a ${width} × ${height}`, async ({ page }) => {
    const base = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 128, { commanderTrial: true })
    const match = { ...base, turn: 5, phase: 'main', terrain: [], animations: [], board: [], players: {
      player: { ...base.players.player, mulliganTaken: true }, ai: { ...base.players.ai, mulliganTaken: true },
    } }
    await page.setViewportSize({ width, height })
    await page.addInitScript(saved => {
      localStorage.removeItem('cronicas-nexo-howto-visto')
      localStorage.setItem('cronicas-nexo-preferences', JSON.stringify({ state: {
        selectedDeckId: 'furia-caldera', muted: true, scenario: 'aether-citadel', graphicsQuality: 'medium', reducedMotion: true,
      }, version: 7 }))
      localStorage.setItem('cronicas-nexo-match', JSON.stringify({ state: { match: saved, history: [], matchLog: [],
        healthHistory: [], startedAtMs: Date.now(), elapsedSeconds: 0 }, version: 2 }))
    }, match)
    await page.goto('/battle')
    // Primero, tres dibujos y el botón a mano. Las reglas enteras, solo si se piden.
    const steps = page.getByRole('dialog', { name: 'Tu turno, en tres gestos' })
    await expect(steps).toBeVisible({ timeout: 25000 })
    for (const name of ['Pon una fuente', 'Saca una criatura', 'Ataca']) await expect(steps.getByRole('heading', { name, exact: true })).toBeInViewport({ ratio: 1 })
    await expect(steps.getByRole('button', { name: 'Entendido, a jugar' })).toBeInViewport({ ratio: 1 })
    await page.screenshot({ path: `e2e/__shots__/primeros-pasos-${width}x${height}.png` })
    await steps.getByRole('button', { name: 'Ver todas las reglas' }).click()
    await expect(steps).toBeHidden()

    const dialog = page.getByRole('dialog', { name: 'Cómo se juega' })
    await expect(dialog).toContainText('Máximo seis criaturas por bando, más el comandante aparte')
    await expect(dialog).toContainText('recibes cinco, como máximo dos veces por bando')
    await expect(dialog).toContainText('tener solo Esencia no garantiza una criatura')
    await expect(dialog.getByRole('heading', { name: 'Cartas y Esencia' })).toBeVisible()
    const box = await dialog.boundingBox()
    expect(box!.y).toBeGreaterThanOrEqual(0)
    expect(box!.y + box!.height).toBeLessThanOrEqual(height)
    await expect(dialog.getByRole('button', { name: 'Entendido, a jugar' })).toBeInViewport({ ratio: 1 })
    await page.screenshot({ path: `e2e/__shots__/tutorial-nuevo-${width}x${height}.png` })
    await dialog.getByRole('heading', { name: 'Estandarte y victoria' }).scrollIntoViewIfNeeded()
    await expect(dialog.getByRole('heading', { name: 'Estandarte y victoria' })).toBeVisible()
    await dialog.getByRole('button', { name: 'Entendido, a jugar' }).click()
    await expect(dialog).toBeHidden()
  })
}

for (const [width, height] of [[1366, 768], [975, 810]] as const) {
  test(`los tres primeros pasos caben enteros con la letra «Muy grande» a ${width} × ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.addInitScript(() => {
      localStorage.setItem('cronicas-nexo-preferences', JSON.stringify({ state: { muted: true, graphicsQuality: 'low', uiTextScale: 'xlarge' }, version: 7 }))
    })
    await page.goto('/battle?seed=903')
    // Antes de la guía va la presentación de los comandantes: si salieran a la vez, se tapaban.
    await expect(page.getByTestId('battle-intro')).toBeVisible({ timeout: 25000 })
    const steps = page.getByRole('dialog', { name: 'Tu turno, en tres gestos' })
    await expect(steps).toBeHidden()
    await page.keyboard.press('Escape')
    await expect(steps).toBeVisible({ timeout: 20000 })
    for (const name of ['Pon una fuente', 'Saca una criatura', 'Ataca']) await expect(steps.getByRole('heading', { name, exact: true })).toBeInViewport({ ratio: 1 })
    expect(await steps.getByRole('list').evaluate((list) => list.scrollHeight - list.clientHeight)).toBeLessThanOrEqual(1)
    await steps.getByRole('button', { name: 'Entendido, a jugar' }).click()
    await expect(steps).toBeHidden()
  })
}

test('Aprender abre la cuarta lección y reconoce la salida del comandante', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await page.setViewportSize({ width: 975, height: 810 })
  await page.addInitScript(() => {
    localStorage.setItem('cronicas-nexo-howto-visto', '1')
    localStorage.setItem('cronicas-nexo-preferences', JSON.stringify({ state: {
      muted: true, scenario: 'aether-citadel', reducedMotion: true, graphicsQuality: 'medium',
    }, version: 7 }))
  })
  await page.goto('/aprender')
  await expect(page.getByRole('heading', { name: 'Cuatro partidas cortas' })).toBeVisible()
  await page.getByRole('link', { name: /Comandante y Estandarte/ }).click()
  await expect(page.getByTestId('battle-board')).toBeVisible({ timeout: 25000 })
  await expect(page.getByTestId('battle-intro')).toBeHidden({ timeout: 20000 })
  const goals = page.getByRole('complementary', { name: 'Lección 4: Comandante y Estandarte' })
  await expect(goals).toBeVisible()
  await page.getByRole('button', { name: 'Sacar comandante', exact: true }).click()
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await expect(goals.locator('li').first()).toHaveAttribute('data-done', 'true')
  await expect(page.getByTestId('commander-trial')).toContainText('Criaturas: 1/6')
  await page.screenshot({ path: 'e2e/__shots__/tutorial-leccion-comandante-975x810.png' })
  expect(errors).toEqual([])
})
