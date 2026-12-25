import { writeFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'
import { STARTER_DECKS, createMatch, type MatchState } from '../src/game'
import { boardLayoutForScenario } from '../src/battle/scenarioForFaction'
import { fiberModuleUrl } from './helpers/cameraSnapshot'
import { matchStoreUrl } from './helpers/matchStoreUrl'
import type { RootState } from '@react-three/fiber'
import type { Mesh } from 'three'
import type { useMatchStore as MatchStore } from '../src/store/match'

for (const [width, height, scenario] of [[1920, 1080, 'caldera'], [1366, 768, 'aether-citadel'],
  [1366, 768, 'fimbul'], [1366, 768, 'jade-court'], [1366, 768, 'foundry']] as const) {
  test(`derriba la ruina de ${scenario} y cruza por la casilla a ${width} × ${height}`, async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('console', (entry) => { if (entry.type() === 'error') errors.push(entry.text()) })
    const base = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 712)
    const state: MatchState = {
      ...base, turn: 4, activePlayer: 'player', phase: 'main', animations: [],
      terrain: [{ kind: 'rubble', position: { x: 5, y: 5 } }, { kind: 'cover', position: { x: 2, y: 4 } }],
      players: { ...base.players, player: { ...base.players.player, mulliganTaken: true } },
      board: [{ instanceId: 'lobo', cardId: 'lobo-salvaje', owner: 'player', position: { x: 4, y: 5 }, currentHealth: 2,
        attackModifier: 0, movedThisTurn: false, attackedThisTurn: false, enteredOnTurn: 1, statuses: [] }],
    }
    await page.setViewportSize({ width, height })
    await page.addInitScript(([match, scenario]) => {
      localStorage.setItem('cronicas-nexo-howto-visto', '1')
      localStorage.setItem('cronicas-nexo-preferences', JSON.stringify({ version: 7, state: {
        scenario, muted: true, graphicsQuality: 'medium', presentationPace: 'cinematic', animationSpeed: 1, reducedMotion: false,
      } }))
      localStorage.setItem('cronicas-nexo-match', JSON.stringify({ version: 2, state: {
        match, history: [], matchLog: [], healthHistory: [], startedAtMs: Date.now(), elapsedSeconds: 0,
      } }))
    }, [state, scenario] as const)
    const fiber = fiberModuleUrl(page)
    const store = matchStoreUrl(page)
    await page.goto('/battle')
    await expect(page.getByTestId('battle-board')).toBeVisible({ timeout: 25_000 })
    await page.getByRole('button', { name: /Saltar guía/i }).click({ timeout: 1500 }).catch(() => {})
    const module = await store
    const world = await fiber
    await expect.poll(() => page.evaluate(async (url) => {
      const { _roots } = await import(url) as { _roots: ReadonlyMap<HTMLCanvasElement, { store: { getState(): RootState } }> }
      const canvas = document.querySelector<HTMLCanvasElement>('[data-testid="battle-board"] canvas')!
      const obstacles = _roots.get(canvas)?.store.getState().scene.getObjectsByProperty('name', 'ruina-bloqueante') ?? []
      return obstacles.some((obstacle) => {
        let scanned = false
        obstacle.traverse((object) => {
          const mesh = object as Mesh
          if (mesh.isMesh && mesh.name.startsWith('trozo-')) scanned = true
        })
        return scanned
      })
    }, world), { timeout: 15_000 }).toBe(true)
    const model = () => page.evaluate(async (url) => {
      const { useMatchStore } = await import(url) as { useMatchStore: typeof MatchStore }
      const match = useMatchStore.getState().match!
      return { tile: match.terrain.find((tile) => tile.position.x === 5 && tile.position.y === 5),
        piece: match.board.find((piece) => piece.instanceId === 'lobo'), selected: useMatchStore.getState().selectedPieceId,
        playing: Boolean(useMatchStore.getState().currentEvent || useMatchStore.getState().pendingAnimations.length) }
    }, module)
    await page.keyboard.press('ArrowUp')
    await page.keyboard.press('Enter')
    await expect.poll(async () => (await model()).selected).toBe('lobo')
    const mouseTarget = width === 1920 ? await page.evaluate(async (world) => {
      const { _roots } = await import(world) as { _roots: ReadonlyMap<HTMLCanvasElement, { store: { getState(): RootState } }> }
      const canvas = document.querySelector<HTMLCanvasElement>('[data-testid="battle-board"] canvas')!
      const state = _roots.get(canvas)?.store.getState()
      if (!state) throw new Error('No se encontró el tablero.')
      const cell = state.scene.getObjectsByProperty('type', 'Mesh').find((object) =>
        object.userData.breakableObstacle && object.userData.cell?.x === 5 && object.userData.cell?.y === 5)
      if (!cell) throw new Error('La losa rompible no está marcada.')
      const point = cell.getWorldPosition(cell.position.clone()).project(state.camera)
      const bounds = canvas.getBoundingClientRect()
      return { x: bounds.left + (point.x + 1) * bounds.width / 2, y: bounds.top + (1 - point.y) * bounds.height / 2 }
    }, world) : undefined
    if (mouseTarget) await page.mouse.move(mouseTarget.x, mouseTarget.y)
    else await page.keyboard.press('ArrowRight')
    await expect(page.getByText('Romper obstáculo', { exact: true })).toBeVisible()
    await page.screenshot({ path: `tools/captures/obstaculos/objetivo-${width}.png` })
    await page.evaluate(async ({ world, module }) => {
      const { _roots } = await import(world) as { _roots: ReadonlyMap<HTMLCanvasElement, { store: { getState(): RootState } }> }
      const { useMatchStore } = await import(module) as { useMatchStore: typeof MatchStore }
      const canvas = document.querySelector<HTMLCanvasElement>('[data-testid="battle-board"] canvas')!
      const scene = _roots.get(canvas)?.store.getState()
      if (!scene) throw new Error('No se encontró el tablero para observar el impacto.')
      const audit = { event: false, model: false, progress: 0, shot: '' }
      Object.assign(window, { obstacleAudit: audit })
      // Con la GPU ocupada el siguiente requestAnimationFrame podía llegar
      // después de retirar el efecto. Leer el fotograma que se acaba de pintar.
      const previous = scene.scene.onAfterRender
      scene.scene.onAfterRender = function (...args) {
        previous.apply(this, args)
        if (scene.gl.getRenderTarget() !== null) return
        const event = useMatchStore.getState().currentEvent
        audit.event ||= event?.type === 'obstacle-break'
        const effect = scene.scene.getObjectByName('derrumbe-obstaculo')
        audit.model ||= Boolean(effect)
        if (effect && Number(effect.userData.ruptureProgress) >= .51) {
          audit.progress = Number(effect.userData.ruptureProgress)
          audit.shot = canvas.toDataURL('image/png').split(',')[1]!
          scene.scene.onAfterRender = previous
        }
      }
    }, { world, module })
    if (mouseTarget) await page.mouse.click(mouseTarget.x, mouseTarget.y)
    else await page.keyboard.press('Enter')
    const impact = () => page.evaluate(() => (window as unknown as { obstacleAudit: { event: boolean; model: boolean; progress: number; shot: string } }).obstacleAudit)
    await expect.poll(async () => {
      const { event, model, shot } = await impact()
      return { event, model, captured: Boolean(shot) }
    }, { timeout: 9_000 }).toEqual({ event: true, model: true, captured: true })
    const folder = 'tools/captures/obstaculos'
    const captured = await impact()
    expect(captured.progress, 'El derrumbe debe llegar al momento de impacto.').toBeGreaterThanOrEqual(.51)
    await writeFile(`${folder}/derrumbe-${width}.png`, Buffer.from(captured.shot, 'base64'))
    await expect.poll(async () => (await model()).playing).toBe(false)
    expect(await model()).toMatchObject({ tile: undefined, piece: { attackedThisTurn: true } })
    if (!mouseTarget) await page.keyboard.press('ArrowLeft')
    await page.keyboard.press('Enter')
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('Enter')
    await expect.poll(async () => (await model()).piece?.position).toEqual({ x: 5, y: 5 })
    expect(errors).toEqual([])
  })
}

for (const scenario of [
  'puerto-corsarios', 'puerta-profunda', 'bastion-orcos', 'desguace-goblin',
  'caverna-micelio', 'llanura-centauros', 'laberinto-minotauros', 'valle-colosos',
] as const) {
  test(`muestra el obstáculo propio de ${scenario}`, async ({ page }) => {
    const base = createMatch(STARTER_DECKS[0]!, STARTER_DECKS[1]!, 713)
    const position = { x: scenario === 'laberinto-minotauros' || scenario === 'valle-colosos' ? 2 : 1, y: 2 }
    const match: MatchState = { ...base, boardLayout: boardLayoutForScenario(scenario), turn: 4, activePlayer: 'player', phase: 'main', animations: [],
      terrain: [{ kind: 'rubble', position }],
      players: { ...base.players, player: { ...base.players.player, mulliganTaken: true } } }
    await page.setViewportSize({ width: 1366, height: 768 })
    await page.addInitScript(([match, scenario]) => {
      localStorage.setItem('cronicas-nexo-howto-visto', '1')
      localStorage.setItem('cronicas-nexo-preferences', JSON.stringify({ version: 7, state: {
        scenario, muted: true, graphicsQuality: 'medium', presentationPace: 'cinematic', animationSpeed: 1, reducedMotion: false,
      } }))
      localStorage.setItem('cronicas-nexo-match', JSON.stringify({ version: 2, state: {
        match, history: [], matchLog: [], healthHistory: [], startedAtMs: Date.now(), elapsedSeconds: 0,
      } }))
    }, [match, scenario] as const)
    const world = fiberModuleUrl(page)
    await page.goto('/battle')
    await expect(page.getByTestId('battle-board')).toBeVisible({ timeout: 25_000 })
    const url = await world
    await expect.poll(() => page.evaluate(async ({ url, scenario }) => {
      const { _roots } = await import(url) as { _roots: ReadonlyMap<HTMLCanvasElement, { store: { getState(): RootState } }> }
      const canvas = document.querySelector<HTMLCanvasElement>('[data-testid="battle-board"] canvas')!
      return Boolean(_roots.get(canvas)?.store.getState().scene.getObjectByName(`obstaculo-${scenario}-ruina`))
    }, { url, scenario }), { timeout: 25_000 }).toBe(true)
    await page.screenshot({ path: `tools/captures/obstaculos/${scenario}-1366.png` })
  })
}

for (const [scenario, layout] of [
  ['puerto-corsarios', 'corsair-harbor'],
  ['caldera', 'standard'],
] as const) {
test(`una partida nueva de ${scenario} genera y dibuja obstáculos`, async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.addInitScript((selectedScenario) => {
    localStorage.setItem('cronicas-nexo-howto-visto', '1')
    localStorage.setItem('cronicas-nexo-preferences', JSON.stringify({ version: 7, state: {
      scenario: selectedScenario, muted: true, graphicsQuality: 'medium',
      presentationPace: 'cinematic', animationSpeed: 1, reducedMotion: false,
    } }))
  }, scenario)
  const world = fiberModuleUrl(page)
  await page.goto('/battle')
  await expect(page.getByTestId('battle-board')).toBeVisible({ timeout: 25_000 })
  await expect.poll(() => page.evaluate(() => {
    const saved = JSON.parse(localStorage.getItem('cronicas-nexo-match') ?? '{}') as {
      state?: { match?: { boardLayout: string; terrain: { kind: string }[] } }
    }
    return {
      layout: saved.state?.match?.boardLayout,
      rubble: saved.state?.match?.terrain.filter((tile) => tile.kind === 'rubble').length,
      cover: saved.state?.match?.terrain.filter((tile) => tile.kind === 'cover').length,
    }
  })).toEqual({ layout, rubble: layout === 'standard' ? 4 : 2, cover: layout === 'standard' ? 4 : 2 })
  const url = await world
  await expect.poll(() => page.evaluate(async ({ moduleUrl, scenario }) => {
    const { _roots } = await import(moduleUrl) as { _roots: ReadonlyMap<HTMLCanvasElement, { store: { getState(): RootState } }> }
    const canvas = document.querySelector<HTMLCanvasElement>('[data-testid="battle-board"] canvas')!
    return Boolean(_roots.get(canvas)?.store.getState().scene.getObjectByName(`obstaculo-${scenario}-ruina`))
  }, { moduleUrl: url, scenario }), { timeout: 25_000 }).toBe(true)
})
}
