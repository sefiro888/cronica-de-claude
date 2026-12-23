import { expect, test } from '@playwright/test'

for (const [width, height] of [[1920, 1080], [1366, 768]] as const) {
  test(`prepara el escenario elegido antes de abrir batalla a ${width} × ${height}`, async ({ page }) => {
    const loaded = new Set<string>()
    page.on('response', response => { if (response.ok()) loaded.add(response.url()) })
    await page.setViewportSize({ width, height })
    await page.goto('/play')
    await page.getByLabel('Escenario', { exact: true }).selectOption('puerto-corsarios')
    await expect.poll(() => [...loaded].some(path => path.includes('puerto-corsarios-vista-v2.webp'))
      && [...loaded].some(path => path.includes('suelo-corsarios-v1.webp'))
      // Mejora 91: también los dos modelos de sus obstáculos.
      && ['ruina', 'cobertura'].every(kind => [...loaded].some(path => path.includes(`puerto-corsarios-${kind}.glb`))), { timeout: 20000 }).toBe(true)
    await page.getByRole('button', { name: /Entrar al tablero/i }).click()
    await expect(page.getByTestId('battle-board')).toBeVisible({ timeout: 30000 })
  })
}
