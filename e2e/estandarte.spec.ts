import { expect, test } from '@playwright/test'

// G36: se diseña en el Álbum, se guarda y cabe entero en la ventana.
test('se diseña un estandarte y se conserva al volver', async ({ page }) => {
  await page.setViewportSize({ width: 975, height: 810 })
  await page.goto('/album')
  await page.getByRole('button', { name: 'Diseñar mi estandarte' }).click()
  const workshop = page.getByTestId('taller-estandarte')
  await workshop.getByRole('button', { name: 'En punta' }).click()
  await workshop.getByRole('button', { name: 'Ajedrezado' }).click()
  await expect(workshop.getByRole('button', { name: 'En punta' })).toHaveAttribute('aria-pressed', 'true')
  const hoist = workshop.getByRole('button', { name: 'Izar estandarte' })
  await expect(hoist).toBeInViewport({ ratio: 1 })
  await hoist.click()
  await expect(workshop).toHaveCount(0)
  await page.reload()
  await expect(page.getByRole('img', { name: 'Tu estandarte' })).toBeVisible()
  await page.getByRole('button', { name: 'Cambiar mi estandarte' }).click()
  await workshop.getByRole('button', { name: 'Usar el de mi pueblo' }).click()
  await expect(page.getByRole('button', { name: 'Diseñar mi estandarte' })).toBeVisible()
})
