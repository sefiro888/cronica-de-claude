import { expect, test } from '@playwright/test'
import { FACTIONS } from '../src/game/factions'

/**
 * Fichas de facción de Ilustraciones (11 dic.): cada una lleva el retrato de
 * su comandante, el emblema y el recuento; al elegir una se abre su intro.
 */
test('todas las fichas de facción llevan arte y abren su facción', async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 900 })
  await page.goto('/illustrations')
  const tiles = page.getByTestId('ficha-faccion')
  await expect(tiles).toHaveCount(FACTIONS.length)
  for (const tile of await tiles.all()) {
    // Retrato del comandante (el emblema puede ser otra imagen).
    await expect(tile.locator('img[loading="lazy"]')).toHaveCount(1)
    await expect(tile).toContainText('ilustraciones')
  }
  // Las imágenes cargan de verdad (no se quedan rotas).
  const first = tiles.first().locator('img[loading="lazy"]')
  await expect.poll(() => first.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true)
  await tiles.filter({ hasText: 'Marea' }).click()
  await expect(page).toHaveURL(/faccion=marea/)
})
