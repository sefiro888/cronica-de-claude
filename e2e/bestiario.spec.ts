import { expect, test } from '@playwright/test'

test('el bestiario se recorre de menor a mayor y vuelve al Atlas', async ({ page }) => {
  await page.setViewportSize({ width: 975, height: 810 })
  // Aún no se anuncia en el Atlas: espera sus láminas de cuerpo entero.
  await page.goto('/atlas?bestiario=1')
  const plate = page.getByTestId('bestiario')
  await expect(plate).toBeVisible()
  await expect(plate.getByRole('heading', { name: 'Lanzabombas' })).toBeVisible()
  await page.keyboard.press('ArrowRight')
  await expect(plate.getByRole('heading', { name: 'León de Piel de Hierro' })).toBeVisible()
  await page.keyboard.press('End')
  await expect(plate.getByRole('heading', { name: 'Aspidoquelone' })).toBeVisible()
  await expect(plate.getByRole('button', { name: 'Más grande' })).toBeDisabled()
  // La isla llena la lámina y la persona se queda en una mota a su lado.
  const island = plate.getByRole('button', { name: 'Aspidoquelone', exact: true })
  await expect.poll(async () => (await island.boundingBox())?.width ?? 0).toBeGreaterThan(400)
  await page.keyboard.press('Escape')
  await expect(plate).toHaveCount(0)
  await expect(page).toHaveURL(/\/atlas$/)
})
