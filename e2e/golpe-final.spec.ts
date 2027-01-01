import { expect, test, type Page } from '@playwright/test'
import { STARTER_DECKS, commanderCardId, createMatch, type BoardPiece, type MatchState } from '../src/game'
import type { useMatchStore as MatchStoreHook } from '../src/store/match'
import { matchStoreUrl } from './helpers/matchStoreUrl'

type MatchModule = { useMatchStore: typeof MatchStoreHook; REPLAY_MARK: string }
type Watched = Window & { __ends: { victories: string[]; scenes: number; replays: number; ceremonies: number } }

const piece = (instanceId: string, cardId: string, owner: 'player' | 'ai', x: number, y: number, currentHealth: number, more: Partial<BoardPiece> = {}): BoardPiece =>
  ({ instanceId, cardId, owner, position: { x, y }, currentHealth, attackModifier: 0, movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 0, statuses: [], ...more })

/** Una partida a un golpe de ganarse: el sabueso tiene delante al comandante rival con 1 de Vida. */
const lastBlow = (): MatchState => {
  const base = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 42, { commanderTrial: true })
  return { ...base, turn: 21, phase: 'main', activePlayer: 'player', terrain: [], animations: [],
    board: [piece('verdugo', 'sabueso-brasa', 'player', 3, 1, 2), piece('commander-ai', commanderCardId(base.players.ai.commanderId), 'ai', 3, 0, 1, { commander: true })],
    players: { player: { ...base.players.player, mulliganTaken: true }, ai: { ...base.players.ai, mulliganTaken: true, nexusHealth: 1 } } }
}

const strike = async (page: Page, preferences: Record<string, unknown>) => {
  await page.addInitScript(({ match, preferences }) => {
    localStorage.setItem('cronicas-nexo-howto-visto', '1')
    localStorage.setItem('cronicas-nexo-preferences', JSON.stringify({ state: { muted: true, graphicsQuality: 'low', presentationPace: 'fast', ...preferences }, version: 7 }))
    if (!sessionStorage.getItem('sembrada')) localStorage.setItem('cronicas-nexo-match', JSON.stringify({ state: { match, history: [], matchLog: [], healthHistory: [{ turn: 1, player: 35, ai: 35 }, { turn: 21, player: 30, ai: 1 }], startedAtMs: Date.now() - 600_000, elapsedSeconds: 0 }, version: 2 }))
    sessionStorage.setItem('sembrada', '1')
  }, { match: lastBlow(), preferences })
  const store = matchStoreUrl(page)
  await page.goto('/battle')
  await page.getByTestId('battle-board').waitFor()
  const module = await store
  // Se apunta todo lo que se ve desde el golpe, cuadro a cuadro: mirarlo cada medio segundo se saltaba repeticiones.
  expect(await page.evaluate(async (module) => {
    const { useMatchStore, REPLAY_MARK } = await import(/* @vite-ignore */ module) as MatchModule
    const ends = { victories: [] as string[], scenes: 0, replays: 0, ceremonies: 0 }
    Object.assign(window, { __ends: ends })
    const shown = { scene: false, replay: false, ceremony: false }
    const watch = () => {
      const { currentEvent, pendingAnimations } = useMatchStore.getState()
      if (currentEvent?.type === 'victory' && !ends.victories.includes(currentEvent.id)) ends.victories.push(currentEvent.id)
      const now = {
        scene: Boolean(document.querySelector('[data-testid="final-partida"]')),
        replay: [currentEvent, ...pendingAnimations].some((event) => event?.id.includes(REPLAY_MARK)),
        ceremony: Boolean(document.querySelector('[data-testid="ascenso"]')),
      }
      if (now.scene && !shown.scene) ends.scenes += 1
      if (now.replay && !shown.replay) ends.replays += 1
      if (now.ceremony && !shown.ceremony) ends.ceremonies += 1
      Object.assign(shown, now)
      requestAnimationFrame(watch)
    }
    watch()
    return useMatchStore.getState().dispatch({ type: 'attack-piece', playerId: 'player', attackerId: 'verdugo', defenderId: 'commander-ai' })
  }, module)).toBe(true)
}
const ends = (page: Page) => page.evaluate(() => { const { victories, ...rest } = (window as unknown as Watched).__ends; return { ...rest, victories: victories.length } })

// Captura del propietario (1 de enero): «se ha repetido varias veces y es confuso, no debe haber repetición del final».
// El comandante caído seguía recibiendo golpes y cada uno hundía otra vez el Nexo; después se repetía sola la mejor jugada.
test('el golpe final se ve una sola vez y solo se repite si se pide', async ({ page }) => {
  test.setTimeout(90_000)
  await strike(page, {})
  const account = page.getByTestId('relato-partida')
  await expect(account).toBeVisible({ timeout: 30_000 })
  expect(await ends(page)).toMatchObject({ victories: 1, scenes: 1, replays: 0 })

  await expect.poll(async () => (await ends(page)).ceremonies, { timeout: 10_000 }).toBe(1)
  await expect(page.getByTestId('ascenso')).toHaveCount(0, { timeout: 10_000 })
  await page.getByRole('button', { name: 'Ver otra vez el golpe final' }).click()
  await expect(account).toBeHidden()
  await expect(account).toBeVisible({ timeout: 30_000 })
  await page.waitForTimeout(600)
  // Pedida una vez, vista una vez; y al volver no se celebra de nuevo el ascenso.
  expect(await ends(page)).toMatchObject({ replays: 1, ceremonies: 1, scenes: 1 })
})

test('la pantalla final cuenta cada cosa una vez, en placas parejas y sin sacar los botones', async ({ page }) => {
  test.setTimeout(90_000)
  await strike(page, { reducedMotion: true })
  const account = page.getByTestId('relato-partida')
  await expect(account).toBeVisible({ timeout: 30_000 })
  const news = page.getByTestId('progreso-partida')
  await expect(news).toContainText('Primera sangre')
  for (const size of [{ width: 975, height: 810 }, { width: 1366, height: 768 }, { width: 1920, height: 1080 }]) {
    await page.setViewportSize(size)
    const seen = await account.evaluate((element) => {
      const text = element.textContent ?? ''
      const names = [...element.querySelectorAll('[data-testid="progreso-partida"] strong, [data-testid="cuenta-partida"] li > span')].map((node) => [...node.childNodes].at(-1)?.textContent ?? '')
      const plates = [...element.querySelectorAll('[data-testid="progreso-partida"] li')].map((node) => Math.round(node.getBoundingClientRect().width))
      return {
        repeated: names.filter((name) => name !== 'Victoria' && text.split(name).length !== 2),
        // La que queda suelta ocupa la fila entera; las demás, media.
        widths: new Set(plates.length % 2 ? plates.slice(0, -1) : plates).size,
        overflow: element.scrollWidth - element.clientWidth,
        count: names.length,
      }
    })
    expect(seen.count, `${size.width}: premios y novedades`).toBeGreaterThan(5)
    expect(seen, `${size.width}`).toMatchObject({ repeated: [], widths: 1, overflow: 0 })
    for (const name of ['Repetir', 'Volver al inicio']) await expect(page.getByRole('button', { name, exact: true })).toBeInViewport()
    await expect(page.getByTestId('sobres-ganados')).toBeInViewport()
  }
})
