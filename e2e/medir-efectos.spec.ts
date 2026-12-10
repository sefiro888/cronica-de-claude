import { appendFileSync } from 'node:fs'
import type { RootState } from '@react-three/fiber'
import { expect, test, type Page } from '@playwright/test'
import { CARD_BY_ID, STARTER_DECKS, createMatch, type BoardPiece, type FactionId, type GameAction, type MatchState } from '../src/game'
import type { useMatchStore as MatchStoreHook } from '../src/store/match'
import { fiberModuleUrl } from './helpers/cameraSnapshot'
import { matchStoreUrl } from './helpers/matchStoreUrl'

/**
 * Mejora 95 · medir por separado el coste de un hechizo, un poder de
 * comandante y la destrucción del Nexo, frente a un tramo en reposo.
 * Medición dirigida: `RUN_EFFECTS_PERF=1`. Deja una tabla en
 * `tools/captures/medir-efectos.md` y en la salida.
 */
const deck = (faction: FactionId) => STARTER_DECKS.find((candidate) => candidate.faction === faction)!
const piece = (id: string, cardId: string, owner: BoardPiece['owner'], x: number, y: number): BoardPiece => ({
  instanceId: id, cardId, owner, position: { x, y }, currentHealth: CARD_BY_ID[cardId]!.health!,
  attackModifier: 0, movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 0, statuses: [],
})

async function openBattle(page: Page, match: MatchState, own: FactionId) {
  await page.addInitScript(([match, ownDeck]) => {
    localStorage.setItem('cronicas-nexo-howto-visto', '1')
    localStorage.setItem('cronicas-nexo-preferences', JSON.stringify({ state: {
      selectedDeckId: ownDeck, muted: true, graphicsQuality: 'medium', presentationPace: 'cinematic',
    }, version: 7 }))
    localStorage.setItem('cronicas-nexo-match', JSON.stringify({ state: {
      match, history: [], matchLog: [], healthHistory: [], startedAtMs: Date.now(), elapsedSeconds: 0,
    }, version: 2 }))
  }, [match, deck(own).id] as const)
  const module = matchStoreUrl(page)
  await page.goto('/battle')
  await expect(page.getByTestId('battle-board')).toBeVisible({ timeout: 25000 })
  return await module
}

async function waitForRenderedBoard(page: Page, url: string) {
  await expect.poll(() => page.evaluate(async (url) => {
    const { _roots } = await import(/* @vite-ignore */ url) as { _roots: ReadonlyMap<HTMLCanvasElement, { store: { getState: () => RootState } }> }
    const canvas = document.querySelector<HTMLCanvasElement>('[data-testid="battle-board"] canvas')!
    const state = _roots.get(canvas)?.store.getState()
    return Boolean(state?.scene.getObjectByName('battle-view') && state.gl.info.memory.textures > 8)
  }, url), { timeout: 25000 }).toBe(true)
}

/** Espera a que no quede ninguna animación en cola, para no medir la anterior. */
const settle = async (page: Page, module: string) => {
  await expect.poll(() => page.evaluate(async (module) => {
    const { useMatchStore } = await import(/* @vite-ignore */ module) as { useMatchStore: typeof MatchStoreHook }
    return useMatchStore.getState().pendingAnimations.length
  }, module), { timeout: 30000 }).toBe(0)
  await page.waitForTimeout(2500)
}

/** Lanza la acción (o nada) y registra los fotogramas de los 4 s siguientes. */
const measure = async (page: Page, module: string, action?: GameAction) => {
  await settle(page, module)
  return measureNow(page, module, action)
}
const measureNow = (page: Page, module: string, action?: GameAction) => page.evaluate(async ({ module, action }) => {
  const { useMatchStore } = await import(/* @vite-ignore */ module) as { useMatchStore: typeof MatchStoreHook }
  const deltas: number[] = []
  let last = performance.now()
  let running = true
  const tick = (now: number) => { deltas.push(now - last); last = now; if (running) requestAnimationFrame(tick) }
  requestAnimationFrame((now) => { last = now; requestAnimationFrame(tick) })
  const ok = action ? useMatchStore.getState().dispatch(action) : true
  await new Promise((resolve) => setTimeout(resolve, 4000))
  running = false
  const sorted = [...deltas].sort((a, b) => a - b)
  const total = deltas.reduce((sum, value) => sum + value, 0)
  return {
    ok, message: useMatchStore.getState().message,
    frames: deltas.length, fps: deltas.length / (total / 1000),
    p95: sorted[Math.floor(sorted.length * 0.95)] ?? 0, worst: sorted.at(-1) ?? 0,
    long: deltas.filter((value) => value > 50).length,
  }
}, { module, action })

test('coste por separado de hechizo, poder y destrucción del Nexo', async ({ page }) => {
  test.skip(!process.env.RUN_EFFECTS_PERF, 'Medición dirigida de rendimiento')
  test.setTimeout(240_000)
  await page.setViewportSize({ width: 1366, height: 768 })
  const base = createMatch(deck('marea'), deck('tercios'), 819)
  const fiber = fiberModuleUrl(page)
  const module = await openBattle(page, {
    ...base, turn: 4, phase: 'main', activePlayer: 'player', terrain: [],
    players: {
      player: {
        ...base.players.player, mulliganTaken: true, // Con cartas de sobra: si el hechizo fuera la última, la mano vacía se
        // pliega, el tablero crece y se mediría el cambio de tamaño del lienzo.
        hand: [{ cardId: 'resaca-subita', instanceId: 'hechizo' }, ...base.players.player.hand.slice(0, 3)],
        resources: Array.from({ length: 6 }, (_, index) => ({ instanceId: `fuente-${index}`, cardId: 'fuente-marea', faction: 'marea', exhausted: false })),
      },
      ai: { ...base.players.ai, mulliganTaken: true, nexusHealth: 1 },
    },
    board: [
      piece('objetivo', 'devoradora-del-inframundo', 'ai', 3, 4),
      piece('aliado', 'sabueso-brasa', 'player', 5, 5),
      piece('verdugo', 'sabueso-brasa', 'player', 3, 0),
    ],
  }, 'marea')
  await waitForRenderedBoard(page, await fiber)
  await page.waitForTimeout(3000)
  const rows: { name: string; result: Awaited<ReturnType<typeof measureNow>> }[] = []
  rows.push({ name: 'Reposo', result: await measure(page, module) })
  rows.push({ name: 'Hechizo (Resaca súbita)', result: await measure(page, module, { type: 'play-card', playerId: 'player', cardInstanceId: 'hechizo', target: { kind: 'piece', pieceId: 'objetivo' } }) })
  rows.push({ name: 'Poder de comandante', result: await measure(page, module, { type: 'commander-power', playerId: 'player' }) })
  rows.push({ name: 'Destrucción del Nexo', result: await measure(page, module, { type: 'attack-nexus', playerId: 'player', attackerId: 'verdugo' }) })
  const table = [
    '| Tramo (4 s) | Acción | Fotogramas | FPS | p95 | Peor | > 50 ms |',
    '|---|---|---|---|---|---|---|',
    ...rows.map(({ name, result }) => `| ${name} | ${result.ok ? 'sí' : `no (${result.message})`} | ${result.frames} | ${result.fps.toFixed(1)} | ${result.p95.toFixed(1)} ms | ${result.worst.toFixed(1)} ms | ${result.long} |`),
  ].join('\n')
  console.log(table)
  appendFileSync('tools/captures/medir-efectos.md', `\n${new Date().toISOString()}\n\n${table}\n`)
  expect(rows[0]!.result.frames).toBeGreaterThan(0)
})
