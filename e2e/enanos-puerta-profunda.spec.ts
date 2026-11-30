import { test, expect } from '@playwright/test'

for (const [width, height] of [[1920, 1080], [1366, 768]]) {
  test(`Puerta Profunda abre la batalla 3D y gira a ${width} × ${height}`, async ({ page }) => {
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
    await page.getByRole('button', { name: /Enanos de las Puertas/ }).click()
    await page.getByRole('button', { name: /Entrar al tablero/ }).click()
    const board = page.getByTestId('battle-board')
    const canvas = board.locator('canvas')
    await expect(canvas).toBeVisible({ timeout: 30_000 })
    await expect(page.getByText('Puerta Profunda', { exact: true }).first()).toBeVisible()
    const keep = page.getByRole('button', { name: /Conservar las diez/i })
    await keep.waitFor({ state: 'visible', timeout: 15_000 })
    await keep.click()
    await page.waitForTimeout(1500)
    await page.screenshot({ path: `e2e/__shots__/puerta-profunda-${width}x${height}.png` })
    const first = await canvas.screenshot()
    const bounds = await canvas.boundingBox()
    expect(bounds).not.toBeNull()
    const x = bounds!.x + bounds!.width * .52
    const y = bounds!.y + bounds!.height * .49
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + 220, y + 10, { steps: 15 })
    await page.mouse.up()
    await page.waitForTimeout(400)
    const rotated = await canvas.screenshot()
    expect(rotated.equals(first)).toBe(false)
    expect(errors).toEqual([])
  })
}
