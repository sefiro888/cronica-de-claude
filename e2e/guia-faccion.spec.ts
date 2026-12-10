import { expect, test } from '@playwright/test'

// Mejora 76: desde Jugar se abre la guía de cualquier facción, con su panel
// de metas y su propio comandante.
test('la guía de Colosos se abre desde Jugar con sus metas', async ({ page }) => {
  test.setTimeout(90_000)
  await page.addInitScript(() => {
    localStorage.setItem('cronicas-nexo-howto-visto', '1')
    localStorage.setItem('cronicas-nexo-preferences', JSON.stringify({ state: { muted: true, graphicsQuality: 'low' }, version: 7 }))
  })
  await page.goto('/play')
  await page.getByLabel('Facción de la guía').selectOption('colosos')
  await page.getByRole('link', { name: 'Jugar la guía →' }).click()
  const panel = page.getByRole('complementary', { name: /Guía de/ })
  await expect(panel).toBeVisible({ timeout: 25_000 })
  await expect(panel).toContainText('Guía de facción')
  await expect(panel).toContainText('Usa el poder de')
  await expect(page.getByTestId('battle-board')).toBeVisible()
})
