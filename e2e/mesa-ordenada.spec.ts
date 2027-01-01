import { expect, test, type Page } from '@playwright/test'
import { CARD_BY_ID, STARTER_DECKS, applyAction, createMatch, type MatchState } from '../src/game'
import { field, printedCost, unit } from '../src/game/cardTestKit'
import { onScreen } from '../src/battle/cameraFraming'
import { BOARD_WORLD_HALF } from '../src/battle/grid/gridCoordinates'
import { boardLayoutForScenario } from '../src/battle/scenarioForFaction'
import type * as MatchStore from '../src/store/match'
import { matchStoreUrl } from './helpers/matchStoreUrl'

/**
 * Lo que pidió ordenar el propietario el 1 de enero: que las cifras de las
 * criaturas no se pisen, que su mazo no tape casillas y que la última carta
 * deje ver el estallido de la Esencia antes de plegarse la mano.
 */
const WINDOWS = [[1920, 1080], [1366, 768], [975, 810]] as const

const base = (): MatchState => {
  const match = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 42, { boardLayout: boardLayoutForScenario('caldera') })
  return { ...match, phase: 'main', turn: 9, activePlayer: 'player', animations: [], terrain: [], players: {
    player: { ...match.players.player, mulliganTaken: true }, ai: { ...match.players.ai, mulliganTaken: true },
  } }
}

const open = async (page: Page, match: MatchState, [width, height]: readonly [number, number], reducedMotion = true) => {
  await page.setViewportSize({ width, height })
  await page.addInitScript(({ match, reducedMotion }) => {
    if (localStorage.getItem('mesa-lista')) return
    localStorage.setItem('mesa-lista', '1')
    localStorage.setItem('cronicas-nexo-howto-visto', '1')
    localStorage.setItem('cronicas-nexo-preferences', JSON.stringify({ state: { scenario: 'caldera', graphicsQuality: 'low', muted: true, reducedMotion }, version: 7 }))
    localStorage.setItem('cronicas-nexo-match', JSON.stringify({ state: { match, history: [], matchLog: [], healthHistory: [], startedAtMs: Date.now(), elapsedSeconds: 0 }, version: 2 }))
  }, { match, reducedMotion })
  await page.goto('/battle')
  await expect(page.getByTestId('battle-board')).toBeVisible()
}

/** Seis criaturas por bando pegadas unas a otras: la mesa más apretada que permiten las reglas. */
const crowded = (): MatchState => {
  const match = base()
  const ids = STARTER_DECKS.slice(0, 2).map((deck) => deck.cards.map(({ cardId }) => cardId).filter((id) => CARD_BY_ID[id]?.type === 'unit'))
  const board = ([3, 4, 5, 6] as const).flatMap((y, row) => [2, 3, 4].map((x, column) => {
    const mine = row > 1
    const list = ids[mine ? 0 : 1]!
    // Cifras de dos dígitos: las más anchas que se ven en una partida.
    return unit(`p${row}${column}`, list[((row % 2) * 3 + column) % list.length]!, mine ? 'player' : 'ai', x, y, { currentHealth: 10 + row, attackModifier: 10 })
  }))
  return { ...match, board }
}

for (const size of WINDOWS) {
  test(`las cifras de doce criaturas pegadas no se pisan a ${size.join(' × ')}`, async ({ page }) => {
    test.setTimeout(60_000)
    await open(page, crowded(), size)
    const chips = page.locator('[data-testid^="ficha-"]').locator('[aria-label^="Ataque "], [aria-label^="Vida "]')
    await expect(chips).toHaveCount(24)
    // Se ordenan en cuanto el tablero mide la ventana: se espera a que dejen de moverse.
    const read = () => chips.evaluateAll((nodes) => nodes.map((node) => {
      const { x, y, width, height } = node.getBoundingClientRect()
      return { x, y, width, height, card: node.closest('[data-testid^="ficha-"]')!.getAttribute('data-testid')! }
    }))
    let last = ''
    await expect.poll(async () => { const now = JSON.stringify(await read()); const same = now === last; last = now; return same }, { intervals: [400] }).toBe(true)
    const boxes = await read()
    for (const [index, a] of boxes.entries()) for (const b of boxes.slice(index + 1)) {
      const overlapX = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x)
      const overlapY = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y)
      // Dos píxeles de roce entre las puntas de la silueta no estorban a ningún número.
      expect(Math.min(overlapX, overlapY), `${a.card} con ${b.card}`).toBeLessThanOrEqual(2)
    }
  })

  test(`el mazo no tapa ninguna casilla a ${size.join(' × ')}`, async ({ page }) => {
    await open(page, base(), size)
    const pile = (await page.getByTestId('battle-deck-dock').boundingBox())!
    const field = await page.getByTestId('battle-board').evaluate((board) => {
      const safe = board.getBoundingClientRect()
      const inset = Number.parseFloat(getComputedStyle(board).getPropertyValue('--scene-bleed')) || 0
      return { left: safe.left - inset, top: safe.top, width: safe.width + inset * 2, height: safe.height, inset }
    })
    const at = onScreen(field.width, field.height, field.inset, [-BOARD_WORLD_HALF, 0.1, BOARD_WORLD_HALF])
    const corner = { x: field.left + at.x, y: field.top + at.y }
    expect(pile.x + pile.width <= corner.x + 1 || pile.y >= corner.y - 1, JSON.stringify({ pile, corner })).toBe(true)
  })
}

test('la última carta deja ver el estallido de la Esencia antes de plegar la mano', async ({ page }) => {
  test.setTimeout(60_000)
  const url = matchStoreUrl(page)
  const last = STARTER_DECKS[0]!.cards.map(({ cardId }) => cardId).find((id) => CARD_BY_ID[id]?.type === 'unit' && printedCost(id) === 2)!
  const match: MatchState = { ...field({ faction: STARTER_DECKS[0]!.faction, hand: [last] }), boardLayout: boardLayoutForScenario('caldera') }
  const spot = { x: 3, y: 7 }
  const play = { type: 'play-card', playerId: 'player', cardInstanceId: match.players.player.hand[0]!.instanceId, position: spot } as const
  expect(applyAction(match, play).ok).toBe(true)
  await open(page, match, [975, 810], false)
  const tray = page.locator('footer').first()
  await expect(tray).not.toHaveAttribute('data-tucked', 'true')
  await page.waitForTimeout(1500)
  await page.evaluate(async ({ url, play }) => {
    const { useMatchStore } = await import(url) as typeof MatchStore
    useMatchStore.getState().dispatch(play)
  }, { url: await url, play })
  await expect(page.getByTestId('estallido-esencia').first()).toBeVisible()
  await expect(tray).not.toHaveAttribute('data-tucked', 'true')
  await expect(tray).toHaveAttribute('data-tucked', 'true', { timeout: 8000 })
  // Si quedara uno colgado, volvería a estallar solo al abrir otra vez la mano.
  await expect(page.getByTestId('estallido-esencia')).toHaveCount(0)
})
