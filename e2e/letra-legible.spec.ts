import { expect, test, type Page } from '@playwright/test'
import { STARTER_DECKS, commanderCardId, createMatch, type BoardPiece, type MatchState } from '../src/game'
import { unit } from '../src/game/cardTestKit'
import { boardLayoutForScenario } from '../src/battle/scenarioForFaction'

/**
 * Lo que aceptó el propietario el 1 de enero: ninguna letra de la interfaz por
 * debajo de 12 px y que «Tamaño de texto de la interfaz» agrande también el menú
 * y la batalla, sin dejar fuera de la vista nada que haya que pulsar.
 */
const SMALLEST_TEXT = 12
/** La comparten el comandante y su Nexo: con dos cifras distintas, el motor las iguala y ensucia la previsión. */
const LIFE = 30
const WINDOWS = [[1920, 1080], [1366, 768], [975, 810]] as const
const deck = (id: string) => STARTER_DECKS.find((entry) => entry.id === id)!

/** Mesa llena con previsiones largas y ataques claros: es cuando más apretado va el panel de la derecha. */
const crowded = (): MatchState => {
  const base = createMatch(deck('medida-olimpo'), deck('reidores-sombra'), 42, { commanderTrial: true, boardLayout: boardLayoutForScenario('acropolis-olimpo') })
  const leader = (owner: 'player' | 'ai', x: number, y: number): BoardPiece => ({
    instanceId: `commander-${owner}`, commander: true, cardId: commanderCardId(base.players[owner].commanderId), owner, position: { x, y },
    currentHealth: LIFE, attackModifier: 0, movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 1, statuses: [],
  })
  return { ...base, turn: 21, phase: 'main', activePlayer: 'player', animations: [], terrain: [], board: [
    leader('player', 1, 7), leader('ai', 0, 0), unit('titan', 'titan-encadenado', 'player', 2, 4), unit('sacerdotisa', 'sacerdotisa-de-eleusis', 'player', 1, 5),
    unit('oraculo', 'oraculo-de-delfos', 'player', 1, 6), unit('agora', 'agora', 'player', 3, 5),
    // De lado no hay contragolpe: son los dos ataques claros.
    unit('hoplita', 'hoplita-de-la-falange', 'player', 3, 3), unit('corredor', 'corredor-de-maraton', 'player', 0, 3),
    unit('presa-1', 'esqueleto-guerrero', 'ai', 2, 3, { currentHealth: 1 }), unit('presa-2', 'esqueleto-guerrero', 'ai', 1, 3, { currentHealth: 1 }),
  ], players: {
    // Con cuatro fuentes las gemas salen a su tamaño mayor: es cuando más alto pide la reserva.
    player: { ...base.players.player, mulliganTaken: true, nexusHealth: LIFE, resourcePlayedThisTurn: true,
      resources: Array.from({ length: 4 }, (_, index) => ({ instanceId: `fuente-${index}`, cardId: 'fuente-olimpo', faction: 'olimpo' as const, exhausted: index > 2 })) }, ai: { ...base.players.ai, mulliganTaken: true, nexusHealth: LIFE },
  } }
}

const prepare = (page: Page, uiTextScale: 'normal' | 'large' | 'xlarge', match?: MatchState) => page.addInitScript(({ uiTextScale, match }) => {
  sessionStorage.setItem('cronicas-nexo-umbral', '1')
  localStorage.setItem('cronicas-nexo-howto-visto', '1')
  localStorage.setItem('cronicas-nexo-preferences', JSON.stringify({ state: {
    uiTextScale, muted: true, reducedMotion: true, graphicsQuality: 'low', scenario: match ? 'acropolis-olimpo' : 'auto', confirmEndTurn: false,
    ...(match ? { selectedDeckId: 'medida-olimpo', opponentDeckId: 'reidores-sombra' } : {}),
  }, version: 7 }))
  if (match) localStorage.setItem('cronicas-nexo-match', JSON.stringify({ state: { match, history: [], matchLog: [], healthHistory: [], startedAtMs: Date.now(), elapsedSeconds: 0 }, version: 2 }))
}, { uiTextScale, match })

/** Textos de la interfaz más pequeños de la cuenta. Lo impreso en una carta crece con ella y no entra. */
const tinyTexts = (page: Page) => page.evaluate((smallest) => {
  const found = new Set<string>()
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  while (walker.nextNode()) {
    const text = walker.currentNode.textContent?.trim()
    const holder = walker.currentNode.parentElement
    if (!text || !holder || holder.closest('script, style, noscript, [data-card-id], [data-testid^="ficha-"]')) continue
    if (!holder.checkVisibility({ opacityProperty: true, visibilityProperty: true }) || holder.getBoundingClientRect().width < 3) continue
    const size = parseFloat(getComputedStyle(holder).fontSize)
    if (size < smallest) found.add(`${size} px · ${text.slice(0, 40)}`)
  }
  return [...found]
}, SMALLEST_TEXT)

const battle = async (page: Page) => {
  await page.goto('/battle')
  await expect(page.getByTestId('battle-board')).toBeVisible({ timeout: 40_000 })
  await expect(page.getByRole('button', { name: 'Finalizar turno', exact: true })).toBeEnabled({ timeout: 25_000 })
}

/** En la ventana y sin nada encima: que exista no basta si la mano o un panel lo tapan. */
const expectReachable = async (page: Page, name: string) => {
  const button = page.getByRole('button', { name, exact: true }).first()
  await expect(button).toBeInViewport({ ratio: 1 })
  await expect.poll(() => button.evaluate((element) => {
    const box = element.getBoundingClientRect()
    return [0.15, 0.85].every((part) => element.contains(document.elementFromPoint(box.left + box.width / 2, box.top + box.height * part)))
  })).toBe(true)
}

for (const [width, height] of WINDOWS) {
  test(`ninguna letra de la interfaz baja de 12 a ${width} × ${height}`, async ({ page }) => {
    test.setTimeout(120_000)
    await page.setViewportSize({ width, height })
    await prepare(page, 'normal', crowded())
    for (const route of ['/', '/play', '/decks', '/album', '/gallery', '/settings']) {
      await page.goto(route)
      await expect(page.locator('main')).toBeVisible()
      await page.waitForTimeout(600)
      expect(await tinyTexts(page), route).toEqual([])
    }
    await battle(page)
    expect(await tinyTexts(page), 'batalla').toEqual([])
  })

  test(`con la letra muy grande el menú y el fin de turno siguen a mano a ${width} × ${height}`, async ({ page }) => {
    test.setTimeout(90_000)
    await page.setViewportSize({ width, height })
    await prepare(page, 'xlarge', crowded())
    await page.goto('/')
    const links = page.getByRole('navigation').first().getByRole('link')
    await expect(links.first()).toBeVisible()
    for (const link of await links.all()) await expect(link).toBeInViewport({ ratio: 1 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    await battle(page)
    // Sin previsiones ni ataques claros el panel va holgado y la prueba no probaría nada.
    await expect(page.getByText('Al ceder', { exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: /ataques? claros?/ })).toBeInViewport({ ratio: 1 })
    for (const name of ['Finalizar turno', 'Planear']) await expectReachable(page, name)
    // La barra de la mano no crece con la letra: el aviso de la fuente quedaba por debajo de la ventana.
    await expect(page.getByLabel('Tu reserva de Esencia')).toBeInViewport({ ratio: 1 })
    if (process.env.SHOTS_DIR) await page.screenshot({ path: `${process.env.SHOTS_DIR}/letra-muy-grande-${width}.png` })
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
  })
}

test('el ajuste de letra agranda de verdad el menú y los botones de la batalla', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 })
  await prepare(page, 'normal', crowded())
  await battle(page)
  const sizes = () => page.evaluate(() => [...document.querySelectorAll('button')].filter((button) => button.getAttribute('aria-label') === 'Finalizar turno' || button.textContent === 'Planear')
    .map((button) => parseFloat(getComputedStyle(button).fontSize)))
  const normal = await sizes()
  await page.evaluate(() => { document.documentElement.dataset.textScale = 'large' })
  const large = await sizes()
  expect(normal).toHaveLength(2)
  for (const [index, size] of large.entries()) expect(size / normal[index]!).toBeCloseTo(1.125, 2)
})
