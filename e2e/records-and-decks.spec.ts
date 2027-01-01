import { expect, test } from '@playwright/test'

const FAST_PREFS = {
  masterVolume: 0, musicVolume: 0, effectsVolume: 0, muted: true,
  reducedMotion: true, aiDelayMs: 200, selectedDeckId: 'furia-caldera',
  graphicsQuality: 'low', scenario: 'aether-citadel', animationSpeed: 2,
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript((prefs) => {
    localStorage.setItem('cronicas-nexo-preferences', JSON.stringify({ state: prefs, version: 3 }))
    // La guía "Cómo jugar" solo debe interceptar cuando el propio test la ejercita.
    localStorage.setItem('cronicas-nexo-howto-visto', '1')
  }, FAST_PREFS)
})

test('abandonar una partida cuenta como derrota en el historial', async ({ page }) => {
  test.setTimeout(60_000)
  await page.goto('/battle?seed=4242')
  await page.getByRole('button', { name: 'Conservar las diez' }).click()
  await page.getByRole('button', { name: '← Abandonar batalla' }).click()
  await expect(page.getByRole('heading', { name: '¿Abandonar esta crónica?' })).toBeVisible()
  await page.getByRole('button', { name: 'Abandonar', exact: true }).click()
  await expect(page).toHaveURL(/\/play$/)

  await page.goto('/decks')
  await expect(page.getByRole('heading', { name: 'Historial de escaramuzas' })).toBeVisible()
  await expect(page.locator('li').filter({ hasText: 'Derrota' }).first()).toBeVisible()
})

test('repetir una partida desde el historial navega con la misma semilla', async ({ page }) => {
  test.setTimeout(60_000)
  await page.goto('/battle?seed=7777')
  await page.getByRole('button', { name: 'Conservar las diez' }).click()
  await page.getByRole('button', { name: '← Abandonar batalla' }).click()
  await page.getByRole('button', { name: 'Abandonar', exact: true }).click()
  await expect(page).toHaveURL(/\/play$/)

  await page.goto('/decks')
  await page.getByRole('button', { name: '↻ Repetir' }).first().click()
  // Y con el mismo líder enfrente: sin él, repetir ya no sería la misma partida.
  await expect(page).toHaveURL(/\/battle\?seed=7777&rival=[\w-]+$/)
  await expect(page.getByRole('heading', { name: 'Tu mano inicial' })).toBeVisible({ timeout: 20000 })
})

test('compartir el código de un mazo y volver a importarlo restaura los cambios', async ({ page }) => {
  await page.goto('/decks')
  const firstCounter = page.locator('[class*="_counter_"]').first()
  const firstAdd = firstCounter.getByRole('button', { name: /^Añadir/ })
  await firstAdd.click()
  await firstAdd.click()
  const countBefore = await firstCounter.locator('span').innerText()

  await page.getByRole('button', { name: 'Compartir código' }).click()
  const code = await page.locator('code').innerText()
  expect(code.length).toBeGreaterThan(10)

  await page.getByRole('button', { name: 'Restaurar' }).click()
  await expect(firstCounter.locator('span')).not.toHaveText(countBefore)

  await page.getByRole('button', { name: 'Importar código' }).click()
  await page.getByPlaceholder('Pega aquí el código de un mazo de esta misma facción…').fill(code)
  await page.getByRole('button', { name: 'Aplicar' }).click()
  await expect(firstCounter.locator('span')).toHaveText(countBefore)
})

test('importar el código de otra facción se rechaza con el nombre del mazo dueño', async ({ page }) => {
  await page.goto('/decks')
  await page.getByRole('button', { name: 'Compartir código' }).click()
  const furyCode = await page.locator('code').innerText()

  await page.getByRole('button', { name: 'Secretos del Arcano' }).click()
  await page.getByRole('button', { name: 'Importar código' }).click()
  await page.getByPlaceholder('Pega aquí el código de un mazo de esta misma facción…').fill(furyCode)
  await page.getByRole('button', { name: 'Aplicar' }).click()
  await expect(page.getByText(/Ese código es de «Furia de la Caldera»/)).toBeVisible()
})

test('el glosario se abre desde la batalla y se cierra con Escape', async ({ page }) => {
  test.setTimeout(60_000)
  await page.goto('/battle?seed=101')
  await page.getByRole('button', { name: 'Conservar las diez' }).click()
  await page.getByRole('button', { name: 'Glosario de términos' }).click()
  await expect(page.getByRole('heading', { name: 'Glosario de términos' })).toBeVisible()
  const glossary = page.getByRole('dialog', { name: 'Glosario de términos' })
  // «Visible» no bastaba: las combinaciones se quedaban con todo el alto y de la lista asomaban 20 px.
  expect((await glossary.locator('dl').locator('..').boundingBox())!.height).toBeGreaterThan(300)
  await expect(glossary.getByText('Abrasada', { exact: true })).toBeInViewport()

  // Buscar no puede mover la partida: cada letra es también un atajo de la mesa.
  const turn = await page.getByTestId('battle-turn').textContent().catch(() => null)
  await page.keyboard.type('efhicvgp escudo 1')
  await expect(glossary.getByText('Nada con «efhicvgp escudo 1».', { exact: false })).toBeVisible()
  await glossary.getByLabel('Buscar en el glosario').fill('empellon')
  await expect(glossary.locator('dt')).toHaveText([/Empellón/])
  await expect(glossary).toBeVisible()
  if (turn !== null) await expect(page.getByTestId('battle-turn')).toHaveText(turn)

  await page.keyboard.press('Escape')
  await expect(page.getByRole('heading', { name: 'Glosario de términos' })).toBeHidden()
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('una victoria en el primer turno celebra los logros recién desbloqueados', async ({ page }) => {
  test.setTimeout(60_000)
  await page.goto('/battle?seed=555')
  await page.getByRole('button', { name: 'Conservar las diez' }).click()
  await page.keyboard.press('Control+Shift+D')
  const nexusHit = page.getByRole('button', { name: '-5 al Nexo rival' })
  // Nexo a 35 de vida, -5 por clic: hacen falta 7 clics para llegar a 0.
  for (let i = 0; i < 7; i += 1) {
    await nexusHit.click()
  }
  await expect(page.getByRole('heading', { name: 'Victoria' })).toBeVisible()
  const news = page.getByTestId('progreso-partida')
  await expect(news.getByText('Primera sangre')).toBeVisible()
  await expect(news.getByText('Victoria relámpago')).toBeVisible()
})

test('«Volver al inicio» no deja la partida terminada a medias para la siguiente', async ({ page }) => {
  test.setTimeout(60_000)
  await page.goto('/battle?seed=555')
  await page.getByRole('button', { name: 'Conservar las diez' }).click()
  await page.keyboard.press('Control+Shift+D')
  const nexusHit = page.getByRole('button', { name: '-5 al Nexo rival' })
  // Nexo a 35 de vida, -5 por clic: hacen falta 7 clics para llegar a 0.
  for (let i = 0; i < 7; i += 1) {
    await nexusHit.click()
  }
  await expect(page.getByRole('heading', { name: 'Victoria' })).toBeVisible()
  // Sin el reset, volver a entrar con la misma facción reanudaba esta misma
  // partida ya ganada (mismo rival, turno y tablero) en vez de empezar otra.
  await page.getByRole('button', { name: 'Volver al inicio' }).click()
  await expect(page).toHaveURL(/\/$/)
  await page.goto('/battle?seed=555')
  // Antes de la mano pasa el cara a cara de los dos comandantes.
  await expect(page.getByRole('heading', { name: 'Tu mano inicial' })).toBeVisible({ timeout: 20000 })
  await page.getByRole('button', { name: 'Conservar las diez' }).click()
  await expect(page.getByText('Turno 1 · Principal')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Victoria' })).toBeHidden()
})

test('el panel del rival muestra su vida, esencia, mano, mazo y descarte', async ({ page }) => {
  test.setTimeout(60_000)
  await page.goto('/battle?seed=555')
  await page.getByRole('button', { name: 'Conservar las diez' }).click()
  await page.locator('[class*="_enemySummary_"]').click()
  await expect(page.getByRole('dialog', { name: 'Datos del rival' })).toBeVisible()
  const panel = page.getByRole('dialog', { name: 'Datos del rival' })
  await expect(panel.getByText('Vida del Nexo')).toBeVisible()
  await expect(panel.getByText('Mano')).toBeVisible()
  await expect(panel.getByText('Mazo')).toBeVisible()
  await expect(panel.getByText('Descarte')).toBeVisible()
  await expect(panel.getByText(/Esencia:/)).toBeVisible()
  // La Esencia de más de quien va segundo se dice: sin eso parecía que el rival sacaba cartas sin pagarlas.
  await expect(panel.getByText(/\+1 por jugar segundo/)).toBeVisible()
  await expect(panel.getByText(/quedan 4 turnos así/)).toBeVisible()
  await panel.getByRole('button', { name: 'Cerrar' }).click()
  await expect(page.getByRole('dialog', { name: 'Datos del rival' })).toBeHidden()
})

test('el panel propio en móvil está oculto por defecto y se abre con ⛨', async ({ page }) => {
  test.setTimeout(60_000)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/battle?seed=555')
  await page.getByRole('button', { name: 'Conservar las diez' }).click()
  // Oculto por defecto: la vida y la esencia ya se ven en el tablero y la píldora inferior.
  await expect(page.getByText('Vida del Nexo')).toBeHidden()
  // El aria-label cambia entre "Ver tus datos…" y "Ocultar tus datos" según el
  // estado, así que se localiza por clase (estable) y no por nombre accesible.
  const toggle = page.locator('[class*="_ownPanelToggle_"]')
  await toggle.click()
  await expect(page.getByText('Vida del Nexo')).toBeVisible()
  await expect(page.getByText('Reto de hoy')).toBeVisible()
  await toggle.click()
  await expect(page.getByText('Vida del Nexo')).toBeHidden()
})
