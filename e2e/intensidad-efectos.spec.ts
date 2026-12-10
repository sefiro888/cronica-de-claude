import { expect, test } from '@playwright/test'

// V96: intensidad de efectos aparte de la calidad gráfica.
test('la intensidad de efectos se elige en Ajustes y la batalla carga con ella', async ({ page }) => {
  test.setTimeout(60_000)
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.addInitScript(() => localStorage.setItem('cronicas-nexo-howto-visto', '1'))
  await page.goto('/settings')
  const select = page.getByLabel('Intensidad de efectos')
  await expect(select).toHaveValue('1')
  await select.selectOption({ label: 'Baja' })
  await expect(page.getByText('Mínimos, para no distraer')).toBeVisible()
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('cronicas-nexo-preferences') ?? '{}').state?.effectsIntensity)
  expect(saved).toBe(0.3)
  await page.evaluate(() => { history.pushState({}, '', '/battle'); dispatchEvent(new PopStateEvent('popstate')) })
  await expect(page.getByTestId('battle-board')).toBeVisible({ timeout: 25_000 })
  await page.waitForTimeout(3000)
  expect(errors).toEqual([])
})
