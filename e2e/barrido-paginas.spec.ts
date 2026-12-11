import { expect, test } from '@playwright/test'

/**
 * Barrido de limpieza (11 dic.): cada página carga sin errores de consola,
 * sin peticiones fallidas y sin imágenes rotas. La batalla tiene sus propias
 * pruebas y aquí queda fuera.
 */
const PAGES = ['/', '/play', '/gallery', '/illustrations', '/decks', '/album', '/tower', '/liga', '/atlas', '/settings', '/multiplayer']

for (const path of PAGES) {
  test(`la página ${path} carga limpia`, async ({ page }) => {
    const problems: string[] = []
    page.on('pageerror', (error) => problems.push(`error: ${error.message}`))
    page.on('console', (message) => { if (message.type() === 'error') problems.push(`consola: ${message.text()}`) })
    page.on('requestfailed', (request) => {
      const failure = request.failure()?.errorText ?? ''
      // Al cambiar de página el navegador cancela lo que aún no llegó: no es un fallo.
      if (!failure.includes('ERR_ABORTED')) problems.push(`petición: ${request.url()} ${failure}`)
    })
    page.on('response', (response) => { if (response.status() >= 400) problems.push(`respuesta ${response.status()}: ${response.url()}`) })

    await page.goto(path)
    await page.waitForLoadState('networkidle')
    // Las imágenes perezosas solo se piden al verse: se recorre la página.
    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += window.innerHeight) {
        window.scrollTo(0, y)
        await new Promise((resolve) => setTimeout(resolve, 60))
      }
    })
    await page.waitForLoadState('networkidle')
    const broken = await page.evaluate(() => [...document.images]
      .filter((image) => image.complete && image.currentSrc && image.naturalWidth === 0)
      .map((image) => image.currentSrc))
    expect([...problems, ...broken.map((src) => `imagen rota: ${src}`)]).toEqual([])
  })
}
