import { expect, test } from '@playwright/test'

// G48: dos personas en el mismo ordenador, cada una con lo suyo.
test('se añade un jugador, empieza de cero y al volver cada uno encuentra lo suyo', async ({ page, context }) => {
  test.setTimeout(90_000)
  await page.setViewportSize({ width: 975, height: 810 })
  await page.goto('/settings')
  await page.evaluate(() => {
    const record = { id: '1', finishedAt: Date.now() - 864e5, deckId: 'furia-caldera', deckName: 'Furia', commanderName: 'Kaela', opponentDeckName: 'x', won: true, turns: 9, seconds: 300, damageDealt: 20, seed: 1 }
    localStorage.setItem('cronicas-nexo-records', JSON.stringify({ state: { records: [record] }, version: 1 }))
  })
  await page.reload()
  const section = page.getByTestId('jugadores')
  await section.getByRole('textbox', { name: /Nombre de/ }).fill('Duelista Uno')
  await page.keyboard.press('Enter')
  await section.getByRole('button', { name: 'Añadir jugador' }).click()
  await section.getByLabel('Su nombre').fill('Marta')
  await section.getByRole('button', { name: 'Crear y jugar' }).click()
  await expect(page.getByTestId('jugando-como')).toContainText('Marta', { timeout: 20_000 })
  expect(await page.evaluate(() => localStorage.getItem('cronicas-nexo-records'))).toBeNull()

  // En una visita nueva se pregunta quién juega, y la pestaña que ya estaba abierta se entera.
  const visit = await context.newPage()
  await visit.goto('/')
  const gate = visit.getByTestId('quien-juega')
  await gate.getByRole('button', { name: /^Duelista Uno/ }).click()
  await expect(visit.getByTestId('jugando-como')).toContainText('Duelista Uno', { timeout: 20_000 })
  await expect(gate).toHaveCount(0)
  expect(await visit.evaluate(() => JSON.parse(localStorage.getItem('cronicas-nexo-records')!).state.records.length)).toBe(1)
  await expect(page.getByTestId('jugando-como')).toContainText('Duelista Uno', { timeout: 20_000 })
})

// G50: al volver, lo nuevo; al pulsar «Entendido», no vuelve a salir.
test('Inicio cuenta lo nuevo a quien ya ha jugado, una sola vez', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByTestId('carta-del-dia')).toBeVisible()
  await expect(page.getByTestId('lo-nuevo')).toHaveCount(0)
  await page.evaluate(() => {
    const record = { id: '1', finishedAt: Date.now() - 3 * 864e5, deckId: 'furia-caldera', deckName: 'Furia', commanderName: 'Kaela', opponentDeckName: 'x', won: false, turns: 9, seconds: 300, damageDealt: 20, seed: 1 }
    localStorage.setItem('cronicas-nexo-records', JSON.stringify({ state: { records: [record] }, version: 1 }))
    // Sin nada leído salen todas las notas: así la prueba no depende de cuántas frases tenga la última.
    localStorage.setItem('cronicas-nexo-novedades', JSON.stringify({ state: { seen: [], shown: [] }, version: 1 }))
  })
  await page.reload()
  const news = page.getByTestId('lo-nuevo')
  await expect(news).toContainText('Jugaste hace 3 días')
  await news.getByRole('button', { name: /novedades más/ }).click()
  await expect(page.getByTestId('release-notes')).toHaveAttribute('open', '')
  await news.getByRole('button', { name: 'Entendido' }).click()
  await expect(news).toHaveCount(0)
  await page.reload()
  await expect(page.getByTestId('carta-del-dia')).toBeVisible()
  await expect(news).toHaveCount(0)
})
