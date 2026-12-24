import { expect, test, type Page } from '@playwright/test'

// G49: un mando de mentira. El juego lo lee igual que uno de verdad.
const plugIn = (page: Page, id = 'Xbox 360 Controller (XInput STANDARD GAMEPAD)') => page.addInitScript((name) => {
  const pad = { id: name, index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })) }
  Object.assign(window, { mando: pad })
  Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => [pad, null, null, null] })
}, id)

const BUTTON = { a: 0, b: 1, x: 2, y: 3, lb: 4, rb: 5, lt: 6, rt: 7, back: 8, start: 9, up: 12, down: 13, left: 14, right: 15 } as const
const tap = async (page: Page, button: keyof typeof BUTTON, times = 1) => {
  for (let count = 0; count < times; count += 1) {
    await page.evaluate(async (index) => {
      const frames = (amount: number) => new Promise<void>((done) => { const step = (left: number) => (left ? requestAnimationFrame(() => step(left - 1)) : done()); step(amount) })
      const target = (window as unknown as { mando: { buttons: { pressed: boolean; value: number }[] } }).mando.buttons[index]!
      target.pressed = true
      await frames(3)
      target.pressed = false
      await frames(3)
    }, BUTTON[button])
  }
}
const focusedText = (page: Page) => page.evaluate(() => document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.textContent ?? '')

test('con el mando se recorren los menús y se cambia un ajuste', async ({ page }) => {
  await page.setViewportSize({ width: 975, height: 810 })
  await plugIn(page)
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await tap(page, 'down')
  await expect(page.getByTestId('chuleta-mando')).toContainText('Cambiar de sección')
  await expect.poll(() => focusedText(page)).toMatch(/Iniciar partida/)
  await tap(page, 'rb')
  await expect(page).toHaveURL(/\/play$/)
  await tap(page, 'b')
  await expect(page).toHaveURL(/\/$/)

  await page.goto('/settings')
  await page.locator('#nightSound').focus()
  await tap(page, 'right')
  await expect(page.locator('#nightSound')).not.toHaveValue('off')
})

test('con el mando se juega un turno entero', async ({ page }) => {
  test.setTimeout(120_000)
  await page.setViewportSize({ width: 975, height: 810 })
  await plugIn(page, 'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)')
  await page.addInitScript(() => {
    localStorage.setItem('cronicas-nexo-howto-visto', '1')
    localStorage.setItem('cronicas-nexo-preferences', JSON.stringify({ state: { muted: true, graphicsQuality: 'low', reducedMotion: true, presentationPace: 'fast', confirmEndTurn: false, narrator: false }, version: 9 }))
  })
  await page.goto('/battle?seed=1311657807')
  const hand = page.getByRole('dialog').filter({ hasText: 'Conservar las diez' })
  await expect(hand).toBeVisible({ timeout: 40_000 })
  // Se busca el botón a base de cruceta, como haría cualquiera.
  for (let step = 0; step < 14 && !/Conservar las diez/.test(await focusedText(page)); step += 1) await tap(page, step % 5 === 4 ? 'right' : 'down')
  expect(await focusedText(page)).toMatch(/Conservar las diez/)
  await tap(page, 'a')
  await expect(hand).toHaveCount(0)
  await expect(page.getByTestId('battle-turn').locator('strong')).toHaveText('Tu turno', { timeout: 20_000 })

  // La mano con los gatillos, el tablero con la cruceta.
  await tap(page, 'rb')
  await expect.poll(() => page.evaluate(() => Boolean(document.activeElement?.closest('[data-testid="hand-scroll-rail"]')))).toBe(true)
  const cards = page.getByTestId('hand-scroll-rail').locator('article')
  const before = await cards.count()
  const source = cards.filter({ hasText: /Fuente de/ }).first()
  await source.focus()
  await tap(page, 'a')
  await expect(cards).toHaveCount(before - 1)
  await tap(page, 'up')
  await expect(page.locator('[aria-live]').filter({ hasText: /casilla vacía|tuya|rival/ }).first()).toBeAttached()

  // Pausa y vuelta, y se cede el turno.
  await tap(page, 'back')
  await expect(page.getByRole('dialog', { name: 'Partida en pausa' })).toBeVisible()
  await tap(page, 'b')
  await expect(page.getByRole('dialog', { name: 'Partida en pausa' })).toHaveCount(0)
  await tap(page, 'start')
  await expect(page.getByTestId('battle-turn').locator('strong')).not.toHaveText('Tu turno', { timeout: 10_000 })
})
