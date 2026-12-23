import { expect, test } from '@playwright/test'

// Mejora 111: la historia de una mítica se abre tras jugarla tres partidas.
test('la Galería muestra la historia de una mítica según tus partidas', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('cronicas-nexo-estadisticas-cartas', JSON.stringify({
      state: { stats: { 'dragon-caldera': { played: 3, won: 2 }, 'archivo-viviente': { played: 1, won: 0 } } },
      version: 1,
    }))
    // Una carta por descubrir no enseña su ficha: estas dos ya están en el álbum.
    localStorage.setItem('cronicas-nexo-coleccion', JSON.stringify({
      state: { packs: 0, opened: 0, owned: { 'dragon-caldera': { count: 1, foils: 0 }, 'archivo-viviente': { count: 1, foils: 0 }, 'heraldo-de-la-ruina': { count: 1, foils: 0 } } },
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

test('Mazos cuenta la historia del comandante y nombra tipos en español', async ({ page }) => {
  await page.goto('/decks')
  const story = page.getByTestId('historia-comandante')
  await expect(story).toBeVisible({ timeout: 20000 })
  await story.locator('summary').click()
  await expect(story.locator('p')).toContainText(/\w{20,}|.{60,}/)
  await expect(page.getByText(/· (Common|Uncommon|Rare|Mythic)\b/)).toHaveCount(0)
  await expect(page.getByText('Unidad · Común').first()).toBeVisible()
})
