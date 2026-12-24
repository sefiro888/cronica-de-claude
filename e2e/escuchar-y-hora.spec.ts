import { expect, test } from '@playwright/test'

const theme = () => import(/* @vite-ignore */ '/src/services/audio.ts' as string).then((audio: { currentMusicTheme: () => string | null }) => audio.currentMusicTheme())

// G41: el sonido de un lugar sigue de fondo por los menús hasta que se apaga.
test('se escucha un lugar del Atlas mientras se mira otra sección', async ({ page }) => {
  await page.setViewportSize({ width: 975, height: 810 })
  await page.goto('/atlas')
  await page.getByTestId('escuchar-lugar').click()
  const bar = page.getByTestId('escuchando')
  await expect(bar).toContainText('Fragua de la Caldera')
  await expect.poll(() => page.evaluate(theme)).toBe('caldera')
  await page.getByRole('link', { name: 'Mazos' }).first().click()
  await expect(page).toHaveURL(/decks/)
  await expect(bar).toBeInViewport({ ratio: 1 })
  await bar.getByRole('button', { name: 'Lugar siguiente' }).click()
  await expect(bar).not.toContainText('Fragua de la Caldera')
  await bar.getByRole('button', { name: 'Dejar de escuchar' }).click()
  await expect(bar).toHaveCount(0)
  await expect.poll(() => page.evaluate(theme)).toBe('menu')
})

// G43: el puntero es el del pueblo del mazo elegido y se puede quitar.
test('el puntero cambia con el pueblo y se apaga en Ajustes', async ({ page }) => {
  await page.goto('/settings')
  const pointer = () => page.evaluate(() => getComputedStyle(document.body).cursor)
  await expect.poll(pointer).toContain('data:image/svg+xml')
  await page.getByRole('button', { name: /Puntero de tu pueblo/ }).click()
  await expect.poll(pointer).toBe('auto')
})
