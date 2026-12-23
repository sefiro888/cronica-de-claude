import { expect, test } from '@playwright/test'

test('las 28 escenas del revelado compilan y pintan', async ({ page }) => {
  await page.goto('/creditos')
  const result = await page.evaluate(async () => {
    // Las sirve Vite en desarrollo; la ruta va en una variable para que
    // TypeScript no intente resolverla.
    const base = '/src/components/reveal/'
    const { createRevealRenderer } = await import(/* @vite-ignore */ `${base}revealRenderer.ts`)
    const { REVEAL_SCENES } = await import(/* @vite-ignore */ `${base}revealScenes.ts`)
    const blank: string[] = []
    const factions = Object.keys(REVEAL_SCENES as Record<string, string>)
    for (const faction of factions) {
      const canvas = document.createElement('canvas')
      canvas.width = 160
      canvas.height = 90
      const renderer = createRevealRenderer(canvas, faction)
      renderer.draw({ card: { x: 50, y: 45, halfWidth: 26, halfHeight: 37 }, seconds: 3, power: 1.3 })
      const copy = document.createElement('canvas')
      copy.width = 160
      copy.height = 90
      const context = copy.getContext('2d')!
      context.drawImage(canvas, 0, 0)
      const pixels = context.getImageData(0, 0, 160, 90).data
      let light = 0
      for (let i = 0; i < pixels.length; i += 4) light += Math.max(pixels[i]!, pixels[i + 1]!, pixels[i + 2]!)
      if (light / (160 * 90) < 12) blank.push(faction)
      renderer.dispose()
    }
    return { total: factions.length, blank }
  })
  expect(result.total).toBe(28)
  expect(result.blank).toEqual([])
})
