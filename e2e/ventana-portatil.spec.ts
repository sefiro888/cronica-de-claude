import { expect, test } from '@playwright/test'

/**
 * La ventana real del propietario: un portátil con la escala de Windows al
 * 150 % deja unos 975 × 810 px. La batalla pedía 1180 y «Finalizar turno»
 * quedaba fuera de la pantalla.
 */
test('la batalla cabe entera en la ventana de un portátil', async ({ page }) => {
  await page.setViewportSize({ width: 975, height: 810 })
  await page.addInitScript(() => localStorage.setItem('cronicas-nexo-howto-visto', '1'))
  await page.goto('/battle?seed=903')
  await page.getByTestId('battle-intro').waitFor({ timeout: 25000 })
  await page.keyboard.press('Escape')

  const keep = page.getByRole('button', { name: /Conservar las/i })
  await expect(keep).toBeInViewport({ ratio: 1 })
  await expect(page.getByTestId('desafio-mulligan')).toBeVisible()
  await keep.click()

  await expect(page.getByTestId('narrador')).toBeVisible({ timeout: 15000 })
  await expect(page.getByRole('button', { name: 'Finalizar turno', exact: true })).toBeInViewport({ ratio: 1 })
  for (const name of [/Salir|Abandonar/i, /foto/i]) await expect(page.getByRole('button', { name }).first()).toBeInViewport({ ratio: 1 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(975)
})
