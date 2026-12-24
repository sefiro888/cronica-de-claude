import { test, expect } from '@playwright/test'

const scenes = [
  { faction: /Centauros de las Llanuras/, scene: 'Sendas de la Gran Llanura', shot: 'centauros' },
  { faction: /Reyes Minotauro/, scene: 'Laberinto de los Reyes', shot: 'minotauros' },
  { faction: /Horda de Ceniza/, scene: 'Bastión del Colmillo', shot: 'orcos' },
  { faction: /La Era de los Colosos/, scene: 'Valle del Ámbar', shot: 'colosos' },
] as const

for (const { faction, scene, shot } of scenes) {
  for (const [width, height] of [[1920, 1080], [1366, 768]] as const) {
    test(`${scene} es jugable y gira a ${width} × ${height}`, async ({ page }) => {
      test.setTimeout(90_000)
      const errors: string[] = []
      page.on('pageerror', (error) => errors.push(error.message))
      await page.setViewportSize({ width, height })
      await page.addInitScript(() => {
        localStorage.setItem('cronicas-nexo-howto-visto', '1')
        localStorage.setItem('cronicas-nexo-preferences', JSON.stringify({ state: {
          scenario: 'auto', graphicsQuality: 'medium', reducedMotion: true, muted: true,
        }, version: 7 }))
      })
      await page.goto('/play')
      await page.getByRole('button', { name: faction }).click()
      await page.getByRole('button', { name: /Entrar al tablero/ }).click()
      const canvas = page.getByTestId('battle-board').locator('canvas')
      await expect(canvas).toBeVisible({ timeout: 30_000 })
      // Sale con la mano inicial, que espera a que acabe la presentación.
      await expect(page.getByText(scene, { exact: true }).first()).toBeVisible({ timeout: 25_000 })
      const keep = page.getByRole('button', { name: /Conservar las diez/i })
      await keep.waitFor({ state: 'visible', timeout: 15_000 })
      await keep.click()
      await expect(page.getByRole('button', { name: /Finalizar turno/i })).toBeVisible({ timeout: 30_000 })
      await expect(page.getByTestId('battle-intro')).toBeHidden({ timeout: 20_000 })
      await page.waitForTimeout(800)
      await page.screenshot({ path: `e2e/__shots__/${shot}-${width}x${height}.png` })
      const bounds = await canvas.boundingBox()
      expect(bounds).not.toBeNull()
      const x = bounds!.x + bounds!.width * .5
      const y = bounds!.y + bounds!.height * .5
      const first = await canvas.screenshot()
      await page.mouse.move(x, y)
      await page.mouse.down()
      await page.mouse.move(x + 200, y + 12, { steps: 12 })
      await page.mouse.up()
      await page.waitForTimeout(350)
      expect((await canvas.screenshot()).equals(first)).toBe(false)
      expect(errors).toEqual([])
    })
  }
}
