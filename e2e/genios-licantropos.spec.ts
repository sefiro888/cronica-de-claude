import { expect, test } from '@playwright/test'
import { STARTER_DECKS, createMatch } from '../src/game'

for (const faction of ['genios', 'licantropos'] as const) {
  for (const [width, height] of [[975, 810], [1366, 768], [1920, 1080]] as const) {
    test(`${faction}: escenario, cartas y controles a ${width} × ${height}`, async ({ page }) => {
      test.setTimeout(90000)
      const errors: string[] = []
      page.on('pageerror', error => errors.push(error.message))
      page.on('response', response => { if (response.status() >= 400 && response.url().includes('/assets/')) errors.push(`${response.status()} ${response.url()}`) })
      const deck = STARTER_DECKS.find(deck => deck.faction === faction)!
      const rival = STARTER_DECKS.find(deck => deck.faction === (faction === 'genios' ? 'licantropos' : 'genios'))!
      const base = createMatch(deck, rival, 431)
      const match = { ...base, players: { ...base.players, player: { ...base.players.player, mulliganTaken: true } } }
      await page.setViewportSize({ width, height })
      await page.addInitScript(({ match, deckId }) => {
        localStorage.setItem('cronicas-nexo-howto-visto', '1')
        localStorage.setItem('cronicas-nexo-preferences', JSON.stringify({ state: {
          selectedDeckId: deckId, scenario: 'auto', muted: true, graphicsQuality: 'medium', reducedMotion: true, confirmEndTurn: false,
        }, version: 7 }))
        localStorage.setItem('cronicas-nexo-match', JSON.stringify({ state: {
          match, history: [], matchLog: [], healthHistory: [], startedAtMs: Date.now(), elapsedSeconds: 0,
        }, version: 2 }))
      }, { match, deckId: deck.id })
      await page.goto('/battle')
      await expect(page.getByTestId('battle-board').locator('canvas')).toBeVisible({ timeout: 35000 })
      await page.getByRole('button', { name: /Saltar guía/i }).click({ timeout: 1500 }).catch(() => {})
      await expect(page.getByRole('button', { name: 'Finalizar turno', exact: true })).toBeInViewport()
      await page.waitForTimeout(6500)
      await page.screenshot({ path: `e2e/__shots__/partida-${faction}-${width}.png` })
      expect(errors).toEqual([])
    })
  }
}

test('el Atlas reúne los treinta pueblos en un mismo mapa ampliable', async ({ page }) => {
  await page.setViewportSize({ width: 975, height: 810 })
  await page.goto('/atlas')
  const map = page.getByRole('navigation', { name: 'Territorios del atlas' })
  await expect(map.getByRole('button')).toHaveCount(30)
  await expect(map.locator('img').first()).toHaveAttribute('src', /atlas-organico-30.webp/)
  await expect.poll(() => map.locator('img').first().evaluate((image: HTMLImageElement) => image.naturalWidth)).toBe(1536)
  await map.getByRole('button', { name: /Genios Corte de las Lámparas/ }).click()
  await expect(page.locator('#atlas-scene-title')).toHaveText('Corte de las Lámparas')
  await page.getByRole('button', { name: 'Ampliar', exact: true }).click()
  await map.getByRole('button', { name: /Licántropos Claro de la Luna/ }).click()
  await expect(page.locator('#atlas-scene-title')).toHaveText('Claro de la Luna')
  await expect(map.getByRole('button')).toHaveCount(30)
  await page.getByRole('button', { name: 'Ver todo', exact: true }).click()
  await map.scrollIntoViewIfNeeded()
  await page.screenshot({ path: 'e2e/__shots__/atlas-30-975.png', fullPage: true })
})

for (const [faction, name, leader] of [
  ['genios', 'La Guardiana', 'genios-la-guardiana-de-la-lampara'],
  ['genios', 'El Visir', 'genios-el-visir-del-trato'],
  ['licantropos', 'La Vieja Alfa', 'licantropos-la-vieja-alfa'],
  ['licantropos', 'El Cazador Mordido', 'licantropos-el-cazador-mordido'],
] as const) {
  test(`se puede elegir a ${name}, empezar y sacar su comandante`, async ({ page }) => {
    test.setTimeout(90000)
    const errors: string[] = []
    page.on('pageerror', error => errors.push(error.message))
    await page.setViewportSize({ width: 975, height: 810 })
    await page.addInitScript(() => {
      localStorage.setItem('cronicas-nexo-howto-visto', '1')
      localStorage.setItem('cronicas-nexo-preferences', JSON.stringify({ state: {
        scenario: 'auto', muted: true, graphicsQuality: 'medium', reducedMotion: true, confirmEndTurn: false,
      }, version: 7 }))
    })
    await page.goto('/play')
    await page.locator(`button[data-deck="${faction === 'genios' ? 'corte-de-las-lamparas' : 'manada-de-la-luna'}"]`).click()
    await page.getByRole('button', { name, exact: true }).click()
    await page.getByRole('button', { name: /Entrar al tablero/ }).click()
    await page.getByRole('button', { name: /Conservar las diez/ }).click({ timeout: 30000 })
    await expect(page.getByTestId('commander-trial')).toContainText('Criaturas: 0/6')
    await page.getByRole('button', { name: 'Sacar comandante', exact: true }).click()
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await expect.poll(() => page.evaluate(() => {
      const saved = JSON.parse(localStorage.getItem('cronicas-nexo-match')!)
      return saved.state.match.board.some((piece: { commander?: boolean }) => piece.commander)
    })).toBe(true)
    const commander = await page.evaluate(() => JSON.parse(localStorage.getItem('cronicas-nexo-match')!).state.match.players.player.commanderId)
    expect(commander).toBe(leader)
    await expect(page.getByTestId('commander-trial')).toContainText('En campo · Nexo vacío inmune')
    expect(errors).toEqual([])
  })
}
