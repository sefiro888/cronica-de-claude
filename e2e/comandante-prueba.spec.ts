import { expect, test, type Page } from '@playwright/test'
import { createMatch, STARTER_DECKS, commanderCardId, type MatchState } from '../src/game'

const baseMatch = (): MatchState => {
  const state = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 128, { commanderTrial: true })
  return { ...state, turn: 5, phase: 'main', terrain: [], animations: [], board: [], players: {
    player: { ...state.players.player, mulliganTaken: true, nexusHealth: 20 },
    ai: { ...state.players.ai, mulliganTaken: true },
  } }
}

const prepare = async (page: Page, match: MatchState) => {
  await page.addInitScript(saved => {
    localStorage.setItem('cronicas-nexo-howto-visto', '1')
    localStorage.setItem('cronicas-nexo-preferences', JSON.stringify({ state: {
      selectedDeckId: 'furia-caldera', muted: true, scenario: 'aether-citadel', graphicsQuality: 'medium',
      reducedMotion: true, confirmEndTurn: false,
    }, version: 7 }))
    localStorage.setItem('cronicas-nexo-match', JSON.stringify({ state: { match: saved, history: [], matchLog: [],
      healthHistory: [], startedAtMs: Date.now(), elapsedSeconds: 0 }, version: 2 }))
  }, match)
  await page.goto('/battle')
  await expect(page.getByTestId('battle-board')).toBeVisible({ timeout: 25000 })
  await expect(page.getByTestId('battle-intro')).toBeHidden({ timeout: 20000 })
}

const savedMatch = (page: Page) => page.evaluate(() => (JSON.parse(localStorage.getItem('cronicas-nexo-match')!) as { state: { match: MatchState } }).state.match)

for (const [width, height] of [[1920, 1080], [1366, 768], [975, 810]] as const) {
  test(`sale el comandante y queda vacío el Nexo a ${width} × ${height}`, async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', error => errors.push(error.message))
    await page.setViewportSize({ width, height })
    await prepare(page, baseMatch())
    await expect(page.getByTestId('commander-trial')).toContainText('Criaturas: 0/6')
    await page.getByRole('button', { name: 'Sacar comandante', exact: true }).click()
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await expect.poll(async () => (await savedMatch(page)).board.some(piece => piece.commander)).toBe(true)
    await expect(page.getByRole('button', { name: 'Volver al Nexo', exact: true })).toBeDisabled()
    await expect(page.getByTestId('commander-trial')).toContainText('En campo · Nexo vacío inmune')
    await expect(page.getByTestId('frente-commander-player')).toBeVisible()
    await expect(page.getByText('TU NEXO · VACÍO · INMUNE', { exact: true })).toBeVisible()
    const state = await savedMatch(page)
    expect(state.board[0]).toMatchObject({ commander: true, currentHealth: 20, position: { x: 3, y: 7 }, movedThisTurn: true })
    expect(state.players.player.nexusHealth).toBe(20)
    await page.screenshot({ path: `e2e/__shots__/comandante-${width}x${height}.png` })
    expect(errors).toEqual([])
  })
}

test('regresa sin curar y no puede volver a salir el mismo turno', async ({ page }) => {
  const state = baseMatch()
  const match: MatchState = { ...state, board: [{ instanceId: 'commander-player', commander: true,
    cardId: commanderCardId(state.players.player.commanderId), owner: 'player', position: { x: 3, y: 7 },
    currentHealth: 20, attackModifier: 0, movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 1, statuses: [] }] }
  await page.setViewportSize({ width: 975, height: 810 })
  await prepare(page, match)
  await page.getByRole('button', { name: 'Volver al Nexo', exact: true }).click()
  await expect.poll(async () => (await savedMatch(page)).board.length).toBe(0)
  await expect(page.getByRole('button', { name: 'Sacar comandante', exact: true })).toBeDisabled()
  expect((await savedMatch(page)).players.player.nexusHealth).toBe(20)
})

test('se selecciona, avanza una casilla y el contraataque baja su Vida compartida', async ({ page }) => {
  const state = baseMatch()
  const match: MatchState = { ...state, board: [{ instanceId: 'commander-player', commander: true,
    cardId: commanderCardId(state.players.player.commanderId), owner: 'player', position: { x: 3, y: 4 },
    currentHealth: 20, attackModifier: 0, movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 1, statuses: [] },
    { instanceId: 'rival', cardId: 'rodelero', owner: 'ai', position: { x: 3, y: 2 }, currentHealth: 2,
      attackModifier: 0, movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 1, statuses: [] }] }
  await page.setViewportSize({ width: 975, height: 810 })
  await prepare(page, match)
  await page.getByRole('button', { name: 'Seleccionar comandante', exact: true }).click()
  await page.keyboard.press('ArrowUp')
  await page.keyboard.press('ArrowUp')
  await page.keyboard.press('Enter')
  await expect.poll(async () => (await savedMatch(page)).board.find(piece => piece.commander)?.position.y).toBe(3)
  await expect(page.getByRole('button', { name: 'Finalizar turno', exact: true })).toBeEnabled()
  await page.getByRole('button', { name: 'Seleccionar comandante', exact: true }).click()
  await page.keyboard.press('ArrowUp')
  await page.keyboard.press('Enter')
  await expect.poll(async () => (await savedMatch(page)).board.some(piece => piece.instanceId === 'rival')).toBe(false)
  const next = await savedMatch(page)
  expect(next.players.player.nexusHealth).toBeLessThan(20)
  expect(next.board.find(piece => piece.commander)?.currentHealth).toBe(next.players.player.nexusHealth)
})
