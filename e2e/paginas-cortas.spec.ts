import { expect, test, type Page } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('cronicas-nexo-preferences', JSON.stringify({ state: { muted: true, reducedMotion: true }, version: 7 }))
    localStorage.setItem('cronicas-nexo-howto-visto', '1')
  })
})

const screens = (page: Page) => page.evaluate(() => document.documentElement.scrollHeight / innerHeight)

// Petición del propietario (1 de enero): medían entre 8 y 11 pantallas.
for (const [width, height] of [[975, 810], [1366, 768], [1920, 1080]] as const) {
  test(`Inicio, Álbum y Galería caben en pocas pantallas a ${width} × ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    for (const route of ['/', '/album', '/gallery']) {
      await page.goto(route)
      await expect(page.locator('h1').first()).toBeVisible()
      await expect.poll(() => screens(page), { message: route }).toBeGreaterThan(1.5)
      expect(await screens(page), route).toBeLessThan(5)
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), route).toBe(0)
    }
    // En la Galería, las cartas asoman sin bajar.
    await expect(page.locator('section[aria-label="Cartas"] > *').first()).toBeInViewport({ ratio: 0.3 })
  })
}

test('los apartados del Álbum se abren de uno en uno y un enlace lleva al suyo', async ({ page }) => {
  await page.setViewportSize({ width: 975, height: 810 })
  await page.goto('/album')
  const more = page.getByRole('region', { name: 'Más de tu álbum' })
  await expect(more.getByRole('button', { expanded: false })).toHaveCount(6)
  await more.getByRole('button', { name: /^Sala de las Leyendas/ }).click()
  await expect(page.getByRole('region', { name: 'Sala de las Leyendas' }).first()).toBeInViewport({ ratio: 0.8 })
  await more.getByRole('button', { name: /^Pasaporte/ }).click()
  await expect(more.getByRole('button', { expanded: true })).toHaveCount(1)
  await expect(page.locator('#leyendas')).toHaveCount(0)
  await more.getByRole('button', { name: /^Pasaporte/ }).click()
  await expect(page.locator('#pasaporte')).toHaveCount(0)

  // «Ver mis premios», desde Inicio, sigue llevando al perfil. Solo sale a quien ya ha jugado.
  await page.evaluate(() => {
    const record = { id: 'una', finishedAt: Date.now() - 3600e3, deckId: 'furia-caldera', deckName: 'Furia de la Caldera', commanderName: 'Kaela', opponentDeckName: 'Secretos del Arcano', turns: 12, seconds: 300, damageDealt: 22, seed: 1, mode: 'ai', won: true }
    localStorage.setItem('cronicas-nexo-records', JSON.stringify({ state: { records: [record] }, version: 1 }))
  })
  await page.goto('/')
  await page.getByRole('link', { name: 'Ver mis premios' }).click()
  await expect(page.locator('#perfil')).toBeInViewport()
  await expect(more.getByRole('button', { name: /^Tu perfil/ })).toHaveAttribute('aria-expanded', 'true')
})

test('la Galería va por páginas y se sube con un botón', async ({ page }) => {
  await page.setViewportSize({ width: 975, height: 810 })
  await page.goto('/gallery')
  const cards = page.locator('section[aria-label="Cartas"] > *')
  const pages = page.getByRole('navigation', { name: 'Páginas de la galería' })
  await expect(cards).toHaveCount(24)
  await pages.getByRole('button', { name: 'Siguiente' }).click()
  await expect(pages.getByRole('button', { name: 'Página 2', exact: true })).toHaveAttribute('aria-current', 'page')
  await expect(cards.first()).toBeInViewport({ ratio: 0.9 })

  await page.getByRole('button', { name: 'Filtros' }).click()
  await page.getByLabel('Filtrar por rareza').selectOption('mythic')
  await expect(page.getByRole('button', { name: 'Filtros (1)' })).toBeVisible()
  await expect(pages.getByRole('button', { name: 'Página 1', exact: true })).toHaveAttribute('aria-current', 'page')

  const up = page.getByRole('button', { name: 'Arriba', exact: true })
  await expect(up).toHaveCount(0)
  await pages.scrollIntoViewIfNeeded()
  await up.click()
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0)
  await expect(up).toHaveCount(0)
})
