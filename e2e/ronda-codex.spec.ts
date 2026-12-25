import { expect, test } from '@playwright/test'
import { COMMANDERS, STARTER_DECKS } from '../src/game'
import type { MatchState } from '../src/game'
import type { chooseNextAiAction as Choose } from '../src/game/ai'
import type { useMatchStore as Store } from '../src/store/match'
import { matchStoreUrl } from './helpers/matchStoreUrl'

test.skip(process.env.RUN_RONDA !== '1', 'Ronda manual de una o varias facciones')

/** `RONDA_FACCION=enanos,colosos`: una partida de cada una a cada ancho. `RONDA_LIDER=2`: con su segundo comandante a 1920. */
const FACTIONS = (process.env.RONDA_FACCION ?? 'fury').split(',')
/** Con `RONDA_RIVAL=vecino` cada una se mide con la siguiente de la lista: así salen todos los cruces sin elegirlos a mano. */
const rivalOf = (index: number) => process.env.RONDA_RIVAL === 'vecino'
  ? STARTER_DECKS.find(({ faction }) => faction === FACTIONS[(index + 1) % FACTIONS.length])!.id
  : process.env.RONDA_RIVAL ?? 'horda-ceniza-prueba'

/**
 * F92 · una partida entera contra la IA en la pantalla de verdad: el rival
 * juega con su propio turno, sus esperas y sus animaciones; el lado propio lo
 * lleva la misma IA pulsando jugadas legales. Si algo se atasca a mitad (una
 * elección sin respuesta, una cola que no se vacía), aquí no se llega al final.
 */
for (const [index, faction] of FACTIONS.entries()) for (const width of [975, 1920]) test(`ronda continua de ${faction} a ${width}`, async ({ page }) => {
  test.setTimeout(900_000)
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()) })
  await page.setViewportSize({ width, height: width === 975 ? 810 : 1080 })
  const deck = STARTER_DECKS.find((entry) => entry.faction === faction)!
  const leaders = COMMANDERS.filter((commander) => commander.faction === faction)
  const leaderId = process.env.RONDA_LIDER === '2' && width === 1920 ? leaders.find(({ id }) => id !== deck.commanderId)!.id : deck.commanderId
  await page.addInitScript(({ deckId, scenario, opponentDeckId, leaderId: commander }) => {
    localStorage.setItem('cronicas-nexo-howto-visto', '1')
    localStorage.setItem('cronicas-nexo-preferences', JSON.stringify({ state: {
      selectedDeckId: deckId, opponentDeckId, scenario, commanderByDeck: { [deckId]: commander }, graphicsQuality: 'low', muted: true, reducedMotion: true,
      animationSpeed: 2, presentationPace: 'fast', aiDelayMs: 50, confirmEndTurn: false,
    }, version: 9 }))
  }, { deckId: deck.id, scenario: process.env.RONDA_ESCENARIO ?? 'auto', opponentDeckId: rivalOf(index), leaderId })
  const storeRequest = matchStoreUrl(page)
  // Cruce y semilla elegidos por cortos: con otros, la misma prueba dura el doble.
  await page.goto(`/battle?seed=${process.env.RONDA_SEMILLA ?? '18'}`)
  const storeUrl = await storeRequest
  await expect(page.getByTestId('battle-board')).toBeVisible({ timeout: 45_000 })
  await page.getByRole('button', { name: 'Conservar las diez' }).click()
  await page.screenshot({ path: `tools/captures/ronda-${deck.faction}-${width}.png`, animations: 'disabled' })

  const read = () => page.evaluate(async (url) => {
    const { useMatchStore } = await import(url) as { useMatchStore: typeof Store }
    return useMatchStore.getState().match
  }, storeUrl) as Promise<MatchState>

  const opening = await read()
  expect(opening.players.player.commanderId).toBe(leaderId)

  const seen = new Set<number>()
  let actions = 0
  let quiet = Date.now()
  let last = ''
  for (;;) {
    const step = await page.evaluate(async (url) => {
      const aiPath = '/src/game/ai.ts'
      const { useMatchStore } = await import(url) as { useMatchStore: typeof Store }
      const { chooseNextAiAction } = await import(aiPath) as { chooseNextAiAction: typeof Choose }
      const store = useMatchStore.getState()
      const match = store.match!
      const turnOf = match.pendingDecisions?.[0]?.owner ?? match.pendingSpark?.owner ?? match.activePlayer
      const mark = `${match.turn}·${turnOf}·${match.nextId}·${match.board.length}·${match.players.player.hand.length}·${match.players.ai.hand.length}·${match.players.ai.nexusHealth}·${match.players.player.nexusHealth}`
      if (match.winner) return { over: true, turn: match.turn, mark, played: false }
      // Al rival no se le toca: su turno lo lleva la propia pantalla.
      if (turnOf !== 'player') return { over: false, turn: match.turn, mark, played: false }
      store.skipAnimations()
      const action = chooseNextAiAction(useMatchStore.getState().match!, new Set(), 'normal', 'player')
      if (!useMatchStore.getState().dispatch(action)) throw new Error(`${JSON.stringify(action)}: ${useMatchStore.getState().message}`)
      return { over: false, turn: match.turn, mark, played: true }
    }, storeUrl)
    seen.add(step.turn)
    if (step.over) break
    if (step.played) {
      actions += 1
      if (actions % 25 === 0) console.log(`RONDA ${deck.faction} ${width} turno=${step.turn} acciones=${actions}`)
      if (actions === 25) await page.screenshot({ path: `tools/captures/ronda-${deck.faction}-${width}-en-juego.png`, animations: 'disabled' })
    }
    if (step.mark !== last) { last = step.mark; quiet = Date.now() }
    expect(Date.now() - quiet, `La partida se ha quedado parada en ${step.mark}`).toBeLessThan(45_000)
    if (!step.played) await page.waitForTimeout(120)
  }

  const final = await read()
  console.log(`RESULTADO ${deck.faction} ${width} (${leaderId} contra ${opening.players.ai.commanderId}) ganador=${final.winner} turno=${final.turn} acciones=${actions} nexos=${final.players.player.nexusHealth}/${final.players.ai.nexusHealth}`)
  expect(final.winner).toBeTruthy()
  expect(actions).toBeGreaterThan(15)
  expect(seen.size).toBeGreaterThan(6)
  const again = page.getByRole('button', { name: 'Repetir', exact: true })
  await expect(again).toBeVisible({ timeout: 60_000 })
  await expect(page.getByRole('heading', { name: final.winner === 'player' ? 'Victoria' : 'Derrota', exact: true })).toBeVisible()
  await page.screenshot({ path: `tools/captures/ronda-${deck.faction}-${width}-resultado.png`, animations: 'disabled' })
  await again.click()
  // La interfaz vuelve a ofrecer la mano inicial: confirma el reinicio visible, no solo el estado interno.
  await expect(page.getByRole('heading', { name: 'Tu mano inicial' })).toBeVisible({ timeout: 20_000 })
  expect(errors).toEqual([])
})
