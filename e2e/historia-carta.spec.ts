import { expect, test } from '@playwright/test'

// Mejora 111: la historia de una mítica se abre tras jugarla tres partidas.
test('la Galería muestra la historia de una mítica según tus partidas', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('cronicas-nexo-estadisticas-cartas', JSON.stringify({
      state: { stats: { 'dragon-caldera': { played: 3, won: 2 }, 'archivo-viviente': { played: 1, won: 0 } } },
      version: 1,
    }))
  })
  await page.goto('/gallery?carta=dragon-caldera')
  const story = page.getByTestId('historia-carta')
  await expect(story).toHaveAttribute('data-status', 'unlocked', { timeout: 20000 })
  await expect(story).toContainText('La montaña lo llevaba dentro')

  await page.goto('/gallery?carta=archivo-viviente')
  await expect(page.getByTestId('historia-carta')).toContainText('Juégala 2 partidas más', { timeout: 20000 })

  // Una carta que no es mítica no tiene recuadro de historia.
  await page.goto('/gallery?carta=heraldo-de-la-ruina')
  await expect(page.getByRole('dialog')).toBeVisible({ timeout: 20000 })
  await expect(page.getByTestId('historia-carta')).toHaveCount(0)
})
