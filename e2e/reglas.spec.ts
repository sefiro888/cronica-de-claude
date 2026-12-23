import { expect, test } from '@playwright/test'

test('las reglas opcionales se eligen en Ajustes, se anuncian en Jugar y llegan a la partida', async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem('cronicas-nexo-preferences')) localStorage.setItem('cronicas-nexo-preferences', JSON.stringify({
      state: { muted: true, reducedMotion: true, openingCinematic: false, graphicsQuality: 'low' }, version: 9,
    }))
  })
  const rules = () => page.evaluate(() => JSON.parse(localStorage.getItem('cronicas-nexo-match') ?? '{}').state?.match?.rules)
  await page.goto('/battle?seed=42')
  await expect(page.getByTestId('battle-turn')).toBeVisible({ timeout: 45_000 })
  expect(await rules()).toBeUndefined()

  await page.goto('/play')
  await expect(page.getByTestId('reglas-activas')).toContainText('reglas de siempre')
  await page.getByRole('link', { name: 'Elegir reglas' }).click()
  for (const name of ['Dominio del centro', 'Clima de la batalla']) await page.getByRole('button', { name }).click()

  await page.goto('/play')
  await expect(page.getByTestId('reglas-activas')).toContainText('Clima de la batalla · Dominio del centro')
  await page.goto('/battle?seed=42')
  await expect(page.getByRole('button', { name: /^Centro: 0 – 0/ })).toBeVisible({ timeout: 45_000 })
  await expect(page.getByRole('button', { name: /^Clima: / })).toBeVisible()
  expect(await rules()).toEqual(['ambient', 'center'])
})
