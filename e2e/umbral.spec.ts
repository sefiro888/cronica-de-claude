import { expect, test, type Page } from '@playwright/test'

const irABatalla = (page: Page) => page.evaluate(() => {
  history.pushState({}, '', '/battle?seed=903')
  window.dispatchEvent(new PopStateEvent('popstate'))
})

test('del menú a la batalla: la puerta se abre, la mano vuelve al mazo y se baraja', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.addInitScript(() => {
    localStorage.setItem('cronicas-nexo-howto-visto', '1')
    sessionStorage.setItem('cronicas-nexo-presentacion', '1')
  })
  await page.goto('/play')
  await page.getByRole('heading', { level: 1 }).waitFor()
  await irABatalla(page)

  const gate = page.getByTestId('umbral')
  await expect(gate).toBeVisible({ timeout: 25000 })
  // El cara a cara no gasta su tiempo detrás de la puerta.
  await expect(page.getByTestId('battle-intro')).toHaveCount(0)
  await expect(page.getByTestId('battle-intro')).toBeVisible({ timeout: 25000 })
  await expect(gate).toHaveCount(0, { timeout: 5000 })
  await page.keyboard.press('Escape')

  const cards = page.locator('[data-mulligan-card]')
  await expect(cards).toHaveCount(10)
  for (const index of [0, 3]) await cards.nth(index).click()
  await page.getByRole('button', { name: 'Cambiar 2 cartas' }).click()
  await expect(page.getByTestId('cartas-al-mazo')).toHaveCount(1)
  await expect(page.getByTestId('battle-deck-dock').locator('[data-shuffling]')).toHaveCount(1, { timeout: 5000 })
  await expect(page.getByTestId('battle-deck-dock').locator('[data-shuffling]')).toHaveCount(0, { timeout: 5000 })
  await expect(page.getByTestId('cartas-al-mazo')).toHaveCount(0)
  // El aviso central ya lo cuenta: el recuadro de errores no lo repite.
  await expect(page.getByRole('button', { name: /Cambias 2 cartas/ })).toHaveCount(0)
  expect(errors).toEqual([])
})

test('con movimiento reducido no hay puerta ni vuelos, y un mazo retirado no deja la pantalla en blanco', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('cronicas-nexo-howto-visto', '1')
    localStorage.setItem('cronicas-nexo-preferences', JSON.stringify({ state: { selectedDeckId: 'mazo-que-ya-no-existe', reducedMotion: true, muted: true }, version: 7 }))
  })
  await page.goto('/play')
  await page.getByRole('heading', { level: 1 }).waitFor()
  await irABatalla(page)
  await expect(page.locator('[data-mulligan-card]').first()).toBeVisible({ timeout: 25000 })
  await expect(page.getByTestId('umbral')).toHaveCount(0)
  await page.locator('[data-mulligan-card]').first().click()
  await page.getByRole('button', { name: 'Cambiar 1 carta' }).click()
  await expect(page.getByTestId('cartas-al-mazo')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Finalizar turno', exact: true })).toBeVisible()
})
