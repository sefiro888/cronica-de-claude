import { test, expect } from '@playwright/test'

for (const [width, height] of [[1920, 1080], [1366, 768]]) {
  test(`Cruces del Micelio abre el tablero 3D y gira a ${width} × ${height}`, async ({ page }) => {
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
    await page.getByRole('button', { name: /Pueblo de los Hongos/ }).click()
    await page.getByRole('button', { name: /Entrar al tablero/ }).click()
    // El nombre del lugar solo está mientras se prepara la mesa: mirarlo después del lienzo fallaba si este tardaba.
    await expect(page.getByText('Cruces del Micelio', { exact: true }).first()).toBeVisible({ timeout: 30_000 })
    const canvas = page.getByTestId('battle-board').locator('canvas')
    await expect(canvas).toBeVisible({ timeout: 30_000 })
    const keep = page.getByRole('button', { name: /Conservar las diez/i })
    await keep.waitFor({ state: 'visible', timeout: 15_000 })
    await keep.click()
    await expect(page.getByRole('button', { name: /Finalizar turno/i })).toBeVisible({ timeout: 30_000 })
    await page.waitForTimeout(4000)
    await expect(page.getByTestId('battle-intro')).toBeHidden()
    await page.waitForTimeout(1100)
    await page.screenshot({ path: `e2e/__shots__/cruces-micelio-${width}x${height}.png` })
    const first = await canvas.screenshot()
    const bounds = await canvas.boundingBox()
    expect(bounds).not.toBeNull()
    const x = bounds!.x + bounds!.width * .5
    const y = bounds!.y + bounds!.height * .5
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + 210, y + 15, { steps: 14 })
    await page.mouse.up()
    await page.waitForTimeout(400)
    const rotated = await canvas.screenshot()
    await page.screenshot({ path: `e2e/__shots__/cruces-micelio-${width}x${height}-girado.png` })
    expect(rotated.equals(first)).toBe(false)
    expect(errors).toEqual([])
  })
}
