import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('cronicas-nexo-preferences', JSON.stringify({
    state: { muted: true, reducedMotion: true }, version: 3,
  })))
})

test('la partida de ejemplo se recorre y el cuestionario corrige', async ({ page }) => {
  await page.goto('/aprender')
  await page.getByLabel('Facción').selectOption('jade')
  const reel = page.getByRole('region', { name: 'Partida de ejemplo' })
  await expect(reel.getByRole('heading', { name: 'La mesa' })).toBeVisible()
  await reel.getByRole('button', { name: 'Viñeta siguiente' }).click()
  await expect(reel.getByRole('heading', { name: /^Turno \d+ · / })).toBeVisible()
  await expect(reel.getByText(/^2 \/ \d+/)).toBeVisible()

  await page.getByRole('button', { name: 'Empezar', exact: true }).click()
  for (let question = 1; question <= 10; question += 1) {
    await expect(page.getByText(`Pregunta ${question} de 10`)).toBeVisible()
    await page.getByRole('group', { name: 'Respuestas' }).getByRole('button').first().click()
    await page.getByRole('button', { name: question === 10 ? 'Ver el resultado' : 'Siguiente', exact: true }).click()
  }
  await expect(page.getByText(/^\d+ de 10$/)).toBeVisible()
})

test('una carta se explica sola en el inspector', async ({ page }) => {
  await page.goto('/gallery')
  await page.locator('[data-card-id]').first().click()
  await page.getByRole('button', { name: /Cómo funciona/ }).click()
  const demo = page.getByRole('dialog').getByRole('region', { name: /^Cómo funciona/ })
  await expect(demo.getByRole('heading', { name: 'Antes' })).toBeVisible()
  await demo.getByRole('button', { name: 'Viñeta siguiente' }).click()
  await expect(demo.getByRole('heading', { name: /Al jugarla|Al resolverse/ })).toBeVisible()
})
