import { expect, test } from '@playwright/test'

for (const [width, height] of [[975, 810], [1366, 768], [1920, 1080]] as const) {
  test(`treinta territorios iguales con rótulos separados a ${width} × ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    const errors: string[] = []
    page.on('pageerror', error => errors.push(error.message))
    await page.goto('/atlas')
    const map = page.getByRole('navigation', { name: 'Territorios del atlas' })
    await expect(map.getByRole('button')).toHaveCount(30)
    await map.locator('img').first().evaluate((image: HTMLImageElement) => image.decode())
    await page.evaluate(() => document.fonts.ready)
    const rects = await map.getByRole('button').evaluateAll(nodes => nodes.map(node => {
      const box = node.getBoundingClientRect()
      return { x: box.x, y: box.y, width: box.width, height: box.height, left: node.style.getPropertyValue('--map-x'), top: node.style.getPropertyValue('--map-y') }
    }))
    expect(new Set(rects.map(rect => `${rect.left},${rect.top}`)).size).toBe(30)
    expect(Math.max(...rects.map(rect => rect.width)) - Math.min(...rects.map(rect => rect.width))).toBeLessThan(1)
    expect(Math.max(...rects.map(rect => rect.height)) - Math.min(...rects.map(rect => rect.height))).toBeLessThan(1)
    for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) {
      const a = rects[i]!, b = rects[j]!
      const overlap = Math.min(a.x + a.width, b.x + b.width) > Math.max(a.x, b.x)
        && Math.min(a.y + a.height, b.y + b.height) > Math.max(a.y, b.y)
      expect(overlap).toBe(false)
    }
    await map.getByRole('button', { name: /Genios Corte de las Lámparas/ }).click()
    await expect(page.locator('#atlas-scene-title')).toHaveText('Corte de las Lámparas')
    await page.getByRole('button', { name: 'Ampliar', exact: true }).click()
    await map.getByRole('button', { name: /Licántropos Claro de la Luna/ }).click()
    await expect(page.locator('#atlas-scene-title')).toHaveText('Claro de la Luna')
    await page.getByRole('button', { name: 'Ver todo', exact: true }).click()
    await expect(map.getByRole('button')).toHaveCount(30)
    expect(errors).toEqual([])
  })
}
