import { expect, test } from '@playwright/test'

const PARTS = ['Sonido', 'Gráficos', 'Reglas', 'Ritmo', 'Mando', 'Jugadores', 'Sin internet', 'Copia'] as const

/** Ajustes son ochenta opciones en siete pantallas: el índice tiene que llevar a cada parte y no perderse de vista. */
for (const [width, height] of [[1920, 1080], [1366, 768], [975, 810]] as const) {
  test(`el índice de Ajustes lleva a cada parte y no se pierde de vista a ${width}×${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.addInitScript(() => {
      sessionStorage.setItem('cronicas-nexo-umbral', '1')
      localStorage.setItem('cronicas-nexo-preferences', JSON.stringify({ state: { muted: true, reducedMotion: true }, version: 7 }))
    })
    await page.goto('/settings')
    const index = page.getByRole('navigation', { name: 'Índice de Ajustes' })
    await expect(index.getByRole('button')).toHaveText([...PARTS])
    for (const name of PARTS) {
      const link = index.getByRole('button', { name, exact: true })
      await link.click()
      await expect(link).toHaveAttribute('aria-current', 'true')
      // Nada lo tapa: ni la cabecera fija ni los adornos de fiesta.
      for (const other of [PARTS[0], PARTS.at(-1)!]) await expect(index.getByRole('button', { name: other, exact: true })).toBeInViewport({ ratio: 1 })
      const title = page.locator('section:focus h2')
      await expect(title).toBeInViewport()
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0)
  })
}
