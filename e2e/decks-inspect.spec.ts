import { expect, test } from '@playwright/test'

/**
 * En «Mazos», pulsar una carta abre su ficha en vez de meterla en el mazo:
 * para añadirla está el «+». Antes no había forma de leer una carta del
 * catálogo sin metértela antes en la lista.
 */
test('en Mazos, pulsar una carta muestra su información y solo el + la añade', async ({ page }) => {
  await page.addInitScript((cardId) => {
    localStorage.setItem('cronicas-nexo-coleccion', JSON.stringify({ state: { packs: 0, opened: 0, owned: { [cardId]: { count: 1, foils: 0 } } }, version: 1 }))
  }, 'avispon-del-horno-abierto')
  await page.goto('/decks')

  const catalogo = page.locator('[class*="poolCard"]').first()
  await expect(catalogo).toBeVisible({ timeout: 15_000 })
  const listaAntes = await page.locator("article[class*=\"entry\"]").count()

  // Clic en la carta: se abre la ficha, la lista del mazo no cambia.
  await catalogo.getByRole('button', { name: /^Ver la ficha de/ }).click()
  const ficha = page.getByRole('dialog')
  await expect(ficha).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(ficha).toBeHidden()
  expect(await page.locator("article[class*=\"entry\"]").count()).toBe(listaAntes)

  // El «+» sí la añade.
  await catalogo.getByRole('button', { name: /^Añadir/ }).click()
  await expect(page.locator("article[class*=\"entry\"]")).toHaveCount(listaAntes + 1)
})

test('en Jugar se puede cambiar de comandante sin cambiar de mazo', async ({ page }) => {
  await page.goto('/play')
  const grupo = page.getByRole('group', { name: /Comandante de/ }).first()
  await expect(grupo).toBeVisible({ timeout: 15_000 })
  const lideres = grupo.getByRole('button')
  await expect(lideres).toHaveCount(2)
  // El segundo líder no está elegido de salida; al pulsarlo pasa a estarlo.
  await expect(lideres.nth(1)).toHaveAttribute('aria-pressed', 'false')
  await lideres.nth(1).click()
  await expect(lideres.nth(1)).toHaveAttribute('aria-pressed', 'true')
  await expect(lideres.nth(0)).toHaveAttribute('aria-pressed', 'false')
})

/**
 * En multijugador se juega con el comandante elegido, así que hay que poder
 * verlo y cambiarlo sin salir a «Jugar». Y el botón «Unirse» se salía de su
 * tarjeta en pantallas estrechas: un input flexible no se encoge por debajo de
 * su ancho intrínseco sin `min-width: 0`.
 */
test('en Multijugador se elige comandante y el botón Unirse cabe en móvil', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('/multiplayer')

  const alMando = page.getByRole('region', { name: /Comandante de/ })
  await expect(alMando).toBeVisible({ timeout: 15_000 })
  const lideres = alMando.getByRole('button')
  await expect(lideres).toHaveCount(2)
  await lideres.nth(1).click()
  await expect(lideres.nth(1)).toHaveAttribute('aria-pressed', 'true')

  const boton = page.getByRole('button', { name: 'Unirse' })
  const caja = (await boton.boundingBox())!
  expect(caja.x + caja.width).toBeLessThanOrEqual(375)
})

test('un mazo híbrido se arma con un pueblo aliado y se juega con sus cartas', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.goto('/decks')
  const editor = page.locator('#editor-mazo')
  await editor.getByLabel('Pueblo aliado').selectOption({ label: 'Marea' })
  await expect(editor.getByRole('heading', { name: /Cartas de Marea/ })).toBeVisible()
  // Se hace sitio: dos fuentes y dos cartas de acción propias salen, y entran las del aliado.
  const counters = editor.locator('article')
  await counters.nth(0).getByRole('button', { name: /^Quitar/ }).click({ clickCount: 2 })
  const own = counters.filter({ hasText: 'Unidad' })
  await own.nth(0).getByRole('button', { name: /^Quitar/ }).click()
  await own.nth(1).getByRole('button', { name: /^Quitar/ }).click()
  const add = editor.getByRole('button', { name: /^Añadir .* al mazo$/ })
  await add.first().click()
  await expect(editor.getByText('1 de 10')).toBeVisible()
  await editor.getByRole('button', { name: 'Unidades' }).click()
  await add.first().click()
  await add.first().click()
  await expect(editor.getByText('2 de 12')).toBeVisible()
  await editor.getByRole('button', { name: 'Todas' }).first().click()
  await editor.locator('article[data-ally]').filter({ hasText: 'Fuente' }).first().getByRole('button', { name: /^Añadir/ }).click()
  await expect(editor.getByText('Mazo válido para jugar')).toBeVisible()
  await editor.getByRole('button', { name: 'Probar este mazo' }).click()
  await expect(page.getByTestId('battle-board')).toBeVisible({ timeout: 40_000 })
  const allies = await page.evaluate(() => {
    const { state } = JSON.parse(localStorage.getItem('cronicas-nexo-match') ?? '{"state":{}}') as { state: { match?: { players: { player: { deck: { cardId: string }[]; hand: { cardId: string }[] } } } } }
    return state.match ? [...state.match.players.player.deck, ...state.match.players.player.hand].length : 0
  })
  expect(allies).toBeGreaterThan(40)
})
